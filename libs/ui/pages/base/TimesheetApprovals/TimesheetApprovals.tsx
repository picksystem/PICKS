import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box,
  Typography,
  PageHeader,
  Column,
  Button,
  IconButton,
  Tooltip,
} from '../../../components';
import { Checkbox, Stack, alpha } from '@mui/material';

import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelIcon from '@mui/icons-material/Cancel';
import ClearIcon from '@mui/icons-material/Clear';
import VisibilityIcon from '@mui/icons-material/Visibility';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import { GenericPanel, type TableConfig } from '@serviceops/genericpanel';
import { ConfigFormDialog } from '@serviceops/configdialogs';
import { useAuth, useNotification, useAppNavigation, useFieldError } from '@serviceops/hooks';
import { useApproveTimesheetMutation, useRejectTimesheetMutation } from '@serviceops/services';
import { constants } from '@serviceops/utils';
import {
  RichTextEditor,
  parseRichText,
  serializeRichText,
} from '../Configuration/shared/RichTextEditor';
import { useStyles } from './styles';
import {
  APPROVALS_ACCENT,
  approvalTabs,
  useTimesheetApprovalQueue,
  type ActionDecision,
  type ApprovalType,
  type TimesheetDetail,
} from './timesheetApprovals.config';
import TimesheetViewDialog from './TimesheetViewDialog';

/* Row type for the history panel (decided requests) */
interface HistoryRow {
  id: string;
  employee: string;
  project: string;
  date: string;
  status: string;
  reason: string;
  decisionBy: string;
}

const VALID_KEYS: ApprovalType[] = approvalTabs.map((t) => t.key);

/* Stable id for a generic panel row (rows are Record<string, unknown>). */
const rowKey = (r: Record<string, unknown>) => String(r.id ?? '');

const TimesheetApprovals = () => {
  const { classes } = useStyles();
  const notify = useNotification();
  const { user } = useAuth();
  const { navigateToPath } = useAppNavigation();
  const { BasePath } = constants;
  const [searchParams] = useSearchParams();

  /* The ?type= query param picks which approval type this page shows —
     each dashboard "My Approvals" row deep-links its own type. */
  const requested = searchParams.get('type') as ApprovalType | null;
  const activeTab =
    approvalTabs.find((t) => t.key === requested && VALID_KEYS.includes(requested)) ??
    approvalTabs[0];

  /* Back to the timesheet page — the "My Approvals" dashboard section these
     approval pages deep-link out of. Every type shares this one header. */
  const handleBack = useCallback(() => {
    navigateToPath(BasePath.TIMESHEET);
  }, [navigateToPath, BasePath.TIMESHEET]);

  /* ── Panel configs for the shared GenericPanel component ── */
  type PanelRow = Record<string, unknown>;

  /* Manager decisions (local demo state until a backend module lands):
     rowId -> decision. Decided rows leave the pending queue and reappear
     in the history table with a "Decided By" stamp. "Info Required" and
     "Change Approver" keep the row in the pending queue (status only). */
  const [decisions, setDecisions] = useState<Record<string, ActionDecision>>({});

  /* Row selection for the pending table's checkbox column (drives bulk
     actions in the toolbar). */
  const [selected, setSelected] = useState<Set<string>>(new Set());

  /* The eye icon (Timesheet Approval rows) opens the read-only timesheet
     view dialog for that row. */
  const [viewing, setViewing] = useState<{ rowId: string; detail: TimesheetDetail } | null>(null);

  /* Reject dialog (same pattern as the Cancel Time-Off dialog): opens when
     Reject / Reject All is clicked and captures a required reason before
     the rows are actually rejected. */
  const reqError = useFieldError();
  const [rejectTargets, setRejectTargets] = useState<string[] | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectTouched, setRejectTouched] = useState(false);

  /* Clear any row selection when the manager switches approval type, so a
     checkbox selection from one table never leaks into another. */
  useEffect(() => {
    setSelected(new Set());
  }, [activeTab.key]);

  const decidedBy = user
    ? `${user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim()} (${
        user.employeeId || user.id
      })`
    : '—';

  /* The Timesheet Approval queue is sourced from the approvals API so its
     rows carry real sheet ids the decision endpoints can act on. The other
     approval types keep their static rows from the config. The API is the
     single source of truth for the timesheet queue — the page falls back to
     the config's demo rows only when the fetch itself errors. */
  const isTimesheetTab = activeTab.key === 'timesheet';
  const {
    pendingRows: apiPendingRows,
    historyRows: apiHistoryRows,
    isError: queueError,
  } = useTimesheetApprovalQueue();

  /* Live queue: the timesheet tab has a working API (no fetch error). While
     live, decisions post to the backend; otherwise local demo state rules. */
  const apiQueueActive = isTimesheetTab && !queueError;

  /* Backend mutations for the live queue. A batch posts one decision per
     sheet; each success flips the row's local status so it leaves the pending
     queue (the 'Timesheet' tag refetch drops it from the API data too), a
     failure notifies and leaves the row in place for another attempt. */
  const [approveTimesheet] = useApproveTimesheetMutation();
  const [rejectTimesheet] = useRejectTimesheetMutation();

  /* While a decision batch is in flight the toolbar buttons go quiet so a
     double-click can't fire a second batch at the same sheets. */
  const [deciding, setDeciding] = useState(false);

  const apiErrorOf = (e: unknown): string => {
    const err = e as { data?: { message?: string }; error?: string; message?: string };
    return (
      err?.data?.message || err?.error || err?.message || 'The request failed. Please try again.'
    );
  };

  const applyDecision = useCallback((id: string, decision: 'Approve' | 'Reject') => {
    setDecisions((prev) => ({ ...prev, [id]: decision }));
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const approveQueue = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      setDeciding(true);
      const results = await Promise.allSettled(ids.map((id) => approveTimesheet({ id }).unwrap()));
      const okCount = results.filter((r) => r.status === 'fulfilled').length;
      const failures = results.filter((r) => r.status === 'rejected');
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') applyDecision(ids[i], 'Approve');
      });
      if (failures.length > 0) notify.error(apiErrorOf(failures[0].reason));
      if (okCount > 0) {
        notify.success(okCount > 1 ? `${okCount} timesheets approved` : 'Timesheet approved');
      }
      setDeciding(false);
      setSelected(new Set());
    },
    [approveTimesheet, notify, applyDecision],
  );

  const rejectQueue = useCallback(
    async (ids: string[], reason: string) => {
      if (ids.length === 0) return;
      setDeciding(true);
      const results = await Promise.allSettled(
        ids.map((id) => rejectTimesheet({ id, reason }).unwrap()),
      );
      const okCount = results.filter((r) => r.status === 'fulfilled').length;
      const failures = results.filter((r) => r.status === 'rejected');
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') applyDecision(ids[i], 'Reject');
      });
      if (failures.length > 0) notify.error(apiErrorOf(failures[0].reason));
      if (okCount > 0) {
        notify.info(okCount > 1 ? `${okCount} timesheets rejected` : 'Timesheet rejected');
      }
      setDeciding(false);
      setSelected(new Set());
    },
    [rejectTimesheet, notify, applyDecision],
  );

  /* ── Reject dialog: validate the reason on submit, then reject the
     remembered row ids (one row, the checked rows, or the whole queue). On
     the live queue the reason is posted to the reject endpoint. ── */
  const validateRejectRequired = () => {
    const errs: Record<string, string> = {};
    if (!rejectReason.trim()) errs.rejectReason = 'required';
    return errs;
  };

  const openRejectDialog = useCallback((ids: string[]) => {
    setRejectReason('');
    setRejectTouched(false);
    setRejectTargets(ids);
  }, []);

  const closeRejectDialog = () => {
    setRejectTargets(null);
    setRejectReason('');
    setRejectTouched(false);
  };

  const confirmReject = async () => {
    setRejectTouched(true);
    const errs = validateRejectRequired();
    if (Object.keys(errs).length > 0) return;
    if (!rejectTargets) return;
    const targets = rejectTargets;
    const reason = rejectReason.trim();
    closeRejectDialog();
    if (apiQueueActive) {
      await rejectQueue(targets, reason);
      return;
    }
    /* Static approval types: local demo state only. */
    setDecisions((prev) => {
      const next = { ...prev };
      targets.forEach((id) => {
        if (id && id !== 'undefined') next[id] = 'Reject';
      });
      return next;
    });
    setSelected(new Set());
    if (targets.length > 1) notify.info(`All ${activeTab.label} requests rejected`);
    else notify.info('Timesheet request rejected');
  };

  /* Only a final decision (Approve/Reject) removes a row from the pending
     queue; Info Required / Change Approver keep it (status only). Live
     timesheet rows start as the API's pending queue; decided ones sink to
     the history panel (the refetched query drops them from the queue). */
  const pendingData = useMemo<PanelRow[]>(() => {
    if (apiQueueActive) {
      /* Local decisions mirror the API state until the refetch lands. */
      return apiPendingRows
        .filter((r) => !decisions[r.id] || !['Approve', 'Reject'].includes(decisions[r.id]))
        .map((r) => ({ ...r })) as unknown as PanelRow[];
    }
    return activeTab.rows.filter((r) => {
      const d = decisions[rowKey(r)];
      return !d || d === 'Info Required' || d === 'Change Approver';
    });
  }, [apiQueueActive, apiPendingRows, activeTab, decisions]);

  const historyData = useMemo<PanelRow[]>(() => {
    if (apiQueueActive) {
      /* Live history: the API's decided sheets + anything just decided. */
      const localDecided = apiPendingRows
        .filter((r) => decisions[r.id] === 'Approve' || decisions[r.id] === 'Reject')
        .map((r) => ({
          ...r,
          status: decisions[r.id] === 'Approve' ? 'Approved' : 'Rejected',
          decisionBy: decidedBy,
        }));
      return [
        ...(apiHistoryRows as unknown as PanelRow[]),
        ...(localDecided as unknown as PanelRow[]),
      ];
    }
    return [
      ...activeTab.historyRows,
      ...activeTab.rows
        .filter((r) => decisions[rowKey(r)] === 'Approve' || decisions[rowKey(r)] === 'Reject')
        .map((r) => ({
          ...r,
          status: decisions[rowKey(r)] === 'Approve' ? 'Approved' : 'Rejected',
          decisionBy: decidedBy,
        })),
    ];
  }, [apiQueueActive, apiPendingRows, apiHistoryRows, activeTab, decisions, decidedBy]);

  /* Decide a single row (the icon quick actions on the static types). On the
     live timesheet queue approvals go through the backend; rejections still
     pass through the reason dialog first. */
  const decide = useCallback(
    (rowId: string, action: ActionDecision) => {
      if (apiQueueActive && action === 'Approve') {
        approveQueue([rowId]);
        return;
      }
      if (apiQueueActive && action === 'Reject') {
        openRejectDialog([rowId]);
        return;
      }
      setDecisions((prev) => ({ ...prev, [rowId]: action }));
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(rowId);
        return next;
      });
      const name = activeTab.label.replace(' Approval', '');
      if (action === 'Approve') notify.success(`${name} request approved`);
      else if (action === 'Reject') notify.info(`${name} request rejected`);
      else notify.info(`${name}: ${action.toLowerCase()} flagged`);
    },
    [apiQueueActive, activeTab, notify, approveQueue, openRejectDialog],
  );

  /* Batch decide: act on the checked rows (or the whole queue when none are
     checked). On the live queue approvals post straight to the backend and
     rejections funnel through the reason dialog; the static types keep the
     original local-only behaviour. */
  const decideAll = useCallback(
    (action: 'Approve' | 'Reject') => {
      const targets = selected.size > 0 ? [...selected] : pendingData.map(rowKey);
      if (apiQueueActive && action === 'Approve') {
        approveQueue(targets);
        return;
      }
      if (apiQueueActive && action === 'Reject') {
        openRejectDialog(targets);
        return;
      }
      setDecisions((prev) => {
        const next = { ...prev };
        targets.forEach((id) => {
          if (id && id !== 'undefined') next[id] = action;
        });
        return next;
      });
      setSelected(new Set());
      if (action === 'Approve') notify.success(`All ${activeTab.label} requests approved`);
      else notify.info(`All ${activeTab.label} requests rejected`);
    },
    [apiQueueActive, activeTab, notify, selected, pendingData, approveQueue, openRejectDialog],
  );

  /* ── Checkbox selection for the pending queue (drives bulk actions) ── */
  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    setSelected((prev) =>
      prev.size === pendingData.length && pendingData.length > 0
        ? new Set<string>()
        : new Set(pendingData.map(rowKey)),
    );
  }, [pendingData]);

  /* ── Pending-queue toolbar actions ──
     No checkbox checked: Approve / Reject only prompt to select a row.
     One checked: Approve / Reject act on that row.
     Two or more checked: Approve All / Reject All act on the checked rows,
     with a Clear button to drop the selection. Reject opens a dialog that
     asks for a reason before the rejection is applied. */
  const renderPendingActions = () => {
    const count = selected.size;
    const multi = count > 1;
    const singleId = count === 1 ? [...selected][0] : null;
    const approve = () => {
      if (count === 0) {
        notify.warning('Please select at least one row to approve');
        return;
      }
      if (deciding) return;
      if (singleId) decide(singleId, 'Approve');
      else decideAll('Approve');
    };
    const reject = () => {
      if (count === 0) {
        notify.warning('Please select at least one row to reject');
        return;
      }
      if (deciding) return;
      if (singleId) openRejectDialog([singleId]);
      else openRejectDialog([...selected]);
    };
    return (
      <Stack direction='row' spacing={1} alignItems='center'>
        <Button
          size='small'
          variant='contained'
          startIcon={<CheckCircleOutlineIcon />}
          disabled={deciding}
          sx={{
            textTransform: 'none',
            bgcolor: '#008a00',
            '&:hover': { bgcolor: '#008a00' },
          }}
          label={multi ? 'Approve All' : 'Approve'}
          onClick={approve}
        />
        <Button
          size='small'
          variant='contained'
          startIcon={<CancelIcon />}
          disabled={deciding}
          sx={{
            textTransform: 'none',
            bgcolor: '#d32f2f',
            '&:hover': { bgcolor: '#d32f2f' },
          }}
          label={multi ? 'Reject All' : 'Reject'}
          onClick={reject}
        />
        {count > 0 && (
          <Button
            size='small'
            variant='outlined'
            startIcon={<ClearIcon />}
            onClick={() => setSelected(new Set())}
            sx={{
              textTransform: 'none',
              borderColor: '#2d5ebb',
              color: '#2d5ebb',
              '&:hover': { borderColor: '#2d5ebb', bgcolor: alpha('#2d5ebb', 0.08) },
            }}
          >
            Clear
          </Button>
        )}
      </Stack>
    );
  };

  const pendingColumns: Column<PanelRow>[] = useMemo(() => {
    const toColumn = (c: {
      id: string;
      label: string;
      minWidth: number;
      align?: 'left' | 'right' | 'center';
    }): Column<PanelRow> => ({
      id: c.id,
      label: c.label,
      minWidth: c.minWidth,
      ...(c.align ? { align: c.align } : {}),
      /* Plain header label (no sort arrow). The manager tables are review
         queues, not sortable data grids. */
      sortable: false,
    });

    const allSelected = pendingData.length > 0 && selected.size === pendingData.length;
    const someSelected = selected.size > 0 && !allSelected;

    /* Leading checkbox column: select-all in the header, a per-row box below */
    const selectColumn: Column<PanelRow> = {
      id: '_select',
      label: '',
      minWidth: 44,
      sortable: false,
      filterable: false,
      header: (
        <Checkbox
          size='small'
          checked={allSelected}
          indeterminate={someSelected}
          onChange={toggleSelectAll}
          sx={{ p: 0 }}
        />
      ),
      format: (_v, row) => {
        const key = rowKey(row);
        return (
          <Box onClick={(e: ReactMouseEvent) => e.stopPropagation()}>
            <Checkbox
              size='small'
              checked={selected.has(key)}
              onChange={() => toggleSelect(key)}
              sx={{ p: 0 }}
            />
          </Box>
        );
      },
    };

    /* Comment column — the comment the employee submitted with the
       timesheet, displayed as read-only text. Managers review it but never
       edit it; long comments truncate to one line and the tooltip shows the
       full text. */
    const commentColumn: Column<PanelRow> = {
      id: 'comment',
      label: 'Comment',
      minWidth: 200,
      align: 'left',
      sortable: false,
      filterable: false,
      format: (_v, row) => {
        const comment = String(row.comment ?? '').trim();
        if (!comment || comment === '—') {
          return (
            <Typography variant='body2' color='text.secondary'>
              —
            </Typography>
          );
        }
        return (
          <Typography variant='body2' color='text.primary' noWrap sx={{ display: 'block' }}>
            {comment}
          </Typography>
        );
      },
    };

    /* Trailing "Check" column: eye icon opens the read-only timesheet
       dialog. In the proportional fixed-layout table every column (this
       one included) gets its fair share of the panel width, so the icon
       sits at the panel's right edge with no giant empty stretch. */
    const checkColumn: Column<PanelRow> = {
      id: 'check',
      label: 'Check',
      minWidth: 60,
      align: 'right',
      sortable: false,
      filterable: false,
      format: (_v, row) => {
        const r = row as unknown as { timesheetDetail?: TimesheetDetail };
        const key = rowKey(row);
        const icon = r.timesheetDetail ? (
          <Tooltip title='View timesheet' placement='top'>
            <IconButton
              size='small'
              onClick={() => setViewing({ rowId: key, detail: r.timesheetDetail! })}
              sx={{ color: '#0369a1' }}
            >
              <VisibilityIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        ) : (
          <VisibilityIcon sx={{ color: 'text.disabled', fontSize: 18 }} />
        );
        return <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>{icon}</Box>;
      },
    };

    /* Timesheet Approval: the manager-review header set the user asked
       for — checkbox, Emp Id … Time-Off Hours, read-only Comment, and the
       Check (eye) column. Decisions happen through the toolbar's bulk
       Approve / Reject actions driven by the checkbox selection. */
    if (activeTab.withManagerReview) {
      const dataCols = activeTab.columns
        .filter((c) => c.id !== 'status' && c.id !== 'comment')
        .map(toColumn);
      return [selectColumn, ...dataCols, commentColumn, checkColumn];
    }

    /* Other approval types: their data columns + icon-based quick actions.
       The proportional fixed layout distributes the panel width across
       every column, so no single column needs to be flagged as a
       catch-all. */
    const dataColumns = activeTab.columns.map(toColumn);
    return [
      ...dataColumns,
      {
        id: 'action',
        label: 'Action',
        minWidth: 140,
        sortable: false,
        filterable: false,
        format: (_v, row) => {
          const r = row as unknown as { timesheetDetail?: TimesheetDetail };
          const key = rowKey(row);
          return (
            <Stack direction='row' spacing={0.5} alignItems='center'>
              {activeTab.key === 'timesheet' && r.timesheetDetail && (
                <Tooltip title='View timesheet' placement='top'>
                  <IconButton
                    size='small'
                    onClick={() => setViewing({ rowId: key, detail: r.timesheetDetail! })}
                    sx={{ color: '#0369a1' }}
                  >
                    <VisibilityIcon sx={{ fontSize: 17 }} />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title='Approve' placement='top'>
                <IconButton
                  size='small'
                  onClick={() => decide(key, 'Approve')}
                  sx={{ color: '#008a00' }}
                >
                  <CheckCircleOutlineIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
              <Tooltip title='Reject' placement='top'>
                <IconButton
                  size='small'
                  onClick={() => openRejectDialog([key])}
                  sx={{ color: '#d32f2f' }}
                >
                  <CancelIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            </Stack>
          );
        },
      },
    ];
  }, [activeTab, selected, pendingData, decide, toggleSelect, toggleSelectAll, openRejectDialog]);

  const historyColumns: Column<PanelRow>[] = useMemo(
    () => [
      ...activeTab.columns
        .filter((c) => c.id !== 'status')
        .map((c) => ({
          id: c.id,
          label: c.label,
          minWidth: c.minWidth,
          ...(c.align ? { align: c.align } : {}),
        })),
      { id: 'decisionBy', label: 'Decided By', minWidth: 160 },
      {
        id: 'status',
        label: 'Status',
        minWidth: 120,
        sortable: false,
        filterable: false,
        format: (_v, row) => {
          const r = row as unknown as HistoryRow;
          const approved = r.status === 'Approved';
          return (
            <Stack direction='row' spacing={0.5} alignItems='center'>
              {approved ? (
                <CheckCircleOutlineIcon sx={{ color: '#008a00', fontSize: 15 }} />
              ) : (
                <CancelIcon sx={{ color: '#d32f2f', fontSize: 15 }} />
              )}
              <Typography
                variant='caption'
                sx={{ color: approved ? '#008a00' : '#d32f2f', fontWeight: 700 }}
              >
                {r.status}
              </Typography>
            </Stack>
          );
        },
      },
    ],
    [activeTab],
  );

  const rejectSingleLabel = (): string | null => {
    if (!rejectTargets || rejectTargets.length !== 1) return null;
    const target = pendingData.find((r) => rowKey(r) === rejectTargets[0]);
    if (!target) return null;
    const employee = String(target.employee ?? '');
    const period = String(target.period ?? '');
    const label = [employee, period].filter(Boolean).join(' — ');
    return label || null;
  };

  const pendingConfig: TableConfig = {
    title: activeTab.panelTitle,
    subtitle: activeTab.panelSubtitle,
    accent: APPROVALS_ACCENT,
    icon: activeTab.icon,
    entity: activeTab.entity,
    accordionId: `${activeTab.accordionId}-pending`,
    fields: activeTab.searchFields,
  };

  const historyConfig: TableConfig = {
    title: `${activeTab.panelTitle} History`,
    subtitle: `${activeTab.panelTitle} decisions already taken`,
    accent: APPROVALS_ACCENT,
    icon: activeTab.icon,
    entity: `${activeTab.entity} History`,
    accordionId: `${activeTab.accordionId}-history`,
    fields: activeTab.searchFields,
  };

  return (
    <Box className={classes.container}>
      <PageHeader
        title={activeTab.label}
        description='Review and decide on the submissions that are waiting for your approval.'
        className={classes.pageHeader}
      />

      {/* Back button — below the page header, bottom-right corner. Every
          approval type shares this header, so one button covers all of
          them; clicking it returns to the timesheet page. */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
        <Button
          size='small'
          variant='outlined'
          startIcon={<NavigateBeforeIcon sx={{ fontSize: 16 }} />}
          label='Back'
          onClick={handleBack}
        />
      </Box>

      <Box className={classes.panelStack}>
        <GenericPanel
          config={pendingConfig}
          data={pendingData as unknown as Record<string, unknown>[]}
          onSave={() => undefined}
          customColumns={pendingColumns}
          variant='plain'
          plainAsSection
          /* Fixed layout: the panel's full width is shared proportionally
             across every column, so the headers stay evenly packed (no
             gaps) and the table fills the panel edge-to-edge — it only
             scrolls horizontally when the declared widths don't fit. */
          fixedLayout
          /* Decisions happen from the toolbar (driven by the checkbox
             selection) — clicking a row must not highlight it or drive
             the toolbar. */
          disableRowSelection
          enableNewButton={false}
          enableEditButton={false}
          enableDeleteButton={false}
          enableSuccessMessage={false}
          toolbarExtra={pendingData.length > 0 ? renderPendingActions() : undefined}
        />

        <GenericPanel
          config={historyConfig}
          data={historyData as unknown as Record<string, unknown>[]}
          onSave={() => undefined}
          customColumns={historyColumns}
          variant='plain'
          plainAsSection
          /* Same fixed layout as the pending panel: tight headers, the
             "Decided By" column absorbs the leftover width. */
          fixedLayout
          /* Decided requests are read-only — no row highlight on click. */
          disableRowSelection
          enableNewButton={false}
          enableEditButton={false}
          enableDeleteButton={false}
          enableSuccessMessage={false}
        />
      </Box>

      {/* "Reject" dialog — same shell as the Cancel Time-Off dialog on the
          Leave dashboard: a required cancellation reason (RichTextEditor)
          captured before the rejection is applied. Opened by the toolbar's
          Reject / Reject All buttons and the per-row Reject icon. */}
      <ConfigFormDialog
        open={Boolean(rejectTargets)}
        onClose={closeRejectDialog}
        onSubmit={confirmReject}
        isEdit={false}
        icon={<CancelIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
        accent='#dc2626'
        title='Timesheet'
        newTitle={
          rejectTargets && rejectTargets.length > 1 ? 'Reject Timesheets' : 'Reject Timesheet'
        }
        subtitle={
          rejectTargets && rejectTargets.length > 1
            ? `Provide a reason for rejecting these ${rejectTargets.length} timesheet requests`
            : 'Provide a reason for rejecting this timesheet request'
        }
        submitLabel='Submit'
        submitColor='#dc2626'
        maxWidth='sm'
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {rejectSingleLabel() && (
            <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
              {rejectSingleLabel()}
            </Typography>
          )}
          <Box onBlur={() => setRejectTouched(true)} sx={{ borderRadius: 1 }}>
            <RichTextEditor
              value={{ segments: parseRichText(rejectReason).segments }}
              onChange={(value) => setRejectReason(serializeRichText(value.segments))}
              showFooterActions={false}
              title='Rejection Reason'
              required
              error={Boolean(reqError(rejectTouched, validateRejectRequired().rejectReason))}
            />
            <Typography
              variant='caption'
              sx={{
                color: reqError(rejectTouched, validateRejectRequired().rejectReason)
                  ? '#d32f2f'
                  : 'text.secondary',
                fontSize: '0.7rem',
                mt: 0.5,
                display: 'block',
              }}
            >
              {reqError(rejectTouched, validateRejectRequired().rejectReason) ||
                'Please provide a reason for rejecting this timesheet request'}
            </Typography>
          </Box>
        </Box>
      </ConfigFormDialog>

      {/* Read-only view of a submitted timesheet (opened by the eye icon
          in the Timesheet Approval table). Decisions are made from the
          toolbar (Approve All / Reject All). */}
      <TimesheetViewDialog
        open={!!viewing}
        onClose={() => setViewing(null)}
        detail={viewing?.detail ?? null}
      />
    </Box>
  );
};

export default TimesheetApprovals;
