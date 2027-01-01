import { useCallback, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Tooltip,
  IconButton,
  PageHeader,
  type Column,
} from '../../../components';
import { Checkbox, Stack, MenuItem, FormControl, InputLabel, Select, alpha } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ChecklistIcon from '@mui/icons-material/Checklist';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import VerifiedIcon from '@mui/icons-material/Verified';
import PendingIcon from '@mui/icons-material/Pending';
import CancelIcon from '@mui/icons-material/Cancel';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import InfoIcon from '@mui/icons-material/Info';
import EditIcon from '@mui/icons-material/Edit';
import ClearIcon from '@mui/icons-material/Clear';
import { GenericPanel, type TableConfig } from '@serviceops/genericpanel';
import { useAuth, useNotification, useAppNavigation, useFieldError } from '@serviceops/hooks';
import { constants } from '@serviceops/utils';
import {
  useGetLeaveBalanceQuery,
  useGetLeaveRequestsQuery,
  useCancelLeaveRequestMutation,
  useUpdateLeaveRequestMutation,
} from '@serviceops/services';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import { ConfigFormDialog } from '@serviceops/configdialogs';
import {
  parseRichText,
  serializeRichText,
  RichTextEditor,
} from '../Configuration/shared/RichTextEditor';
import {
  ILeaveBalance,
  ILeaveRequest,
  ILeaveStatus,
  IUpdateLeaveRequestInput,
} from '@serviceops/interfaces';
import { TextField } from '@serviceops/component';
import { DatePickerField } from '../Configuration/shared/GenericPanel/components/DatePickerField/DatePickerField';
import { APPROVED_ESTIMATES_ACCENT } from '../Configuration/sections/General/components/ApprovedEstimates/shared/ApprovedEstimatesConfig';
import CreateLeaveModal, { KNOWN_LEAVE_TYPES } from '../TimesheetDashboard/CreateLeaveModal';
import { useStyles } from './styles';

/* Same button look as the GenericPanel "New" button (Configuration pages) */
const panelButtonSx = {
  textTransform: 'none' as const,
  bgcolor: '#2d5ebb',
  '&:hover': { bgcolor: '#2d5ebb' },
};

/* Select-all checkbox in the Leave Approval Request table header — the header
   band is navy, so the checkbox is white to stay visible there. */
const headerCheckboxSx = {
  p: 0,
  color: '#fff',
  '&.Mui-checked': { color: '#fff' },
  '&.MuiCheckbox-indeterminate': { color: '#fff' },
};

/* The card row is built from the canonical leave-type list (from
   CreateLeaveModal, so both surfaces share one source) — 0/0 when the API
   has no stored balance row for a type — plus any extra types the API
   happens to return. */

/* ── Flattened row shape for the panel columns (precomputed labels) ── */
interface LeaveRow {
  id: string;
  leaveType: string;
  employee: string;
  project: string;
  date: string;
  reason: string;
  days: number;
  status: ILeaveStatus;
  remarks: string;
  approvedBy: string | null;
}

/* Colour-coded status pill: Approved (green check) / Cancelled (neutral grey) /
   Rejected (red cancel) / Submitted (amber pending). */
const StatusPill = ({ status }: { status: ILeaveStatus }) => {
  if (status === 'approved')
    return (
      <Stack direction='row' spacing={0.5} alignItems='center'>
        <CheckCircleOutlineIcon sx={{ color: '#008a00', fontSize: 15 }} />
        <Typography variant='caption' sx={{ color: '#008a00', fontWeight: 700 }}>
          Approved
        </Typography>
      </Stack>
    );
  if (status === 'cancelled')
    return (
      <Stack direction='row' spacing={0.5} alignItems='center'>
        <CancelIcon sx={{ color: '#64748b', fontSize: 15 }} />
        <Typography variant='caption' sx={{ color: '#64748b', fontWeight: 700 }}>
          Cancelled
        </Typography>
      </Stack>
    );
  if (status === 'rejected')
    return (
      <Stack direction='row' spacing={0.5} alignItems='center'>
        <CancelIcon sx={{ color: '#d32f2f', fontSize: 15 }} />
        <Typography variant='caption' sx={{ color: '#d32f2f', fontWeight: 700 }}>
          Rejected
        </Typography>
      </Stack>
    );
  return (
    <Stack direction='row' spacing={0.5} alignItems='center'>
      <PendingIcon sx={{ color: '#d97706', fontSize: 15 }} />
      <Typography variant='caption' sx={{ color: '#d97706', fontWeight: 700 }}>
        Submitted
      </Typography>
    </Stack>
  );
};

/**
 * "Edit time-off" form — pre-filled from the request being edited. Saves via
 * the caller's `onSave` (which POSTs the edit + resubmits for approval).
 * Rendered with `key`ed remount so the draft resets for each row. */
const EditLeaveDialog = ({
  request,
  leaveTypes,
  saving,
  onSave,
  onClose,
}: {
  request: ILeaveRequest;
  leaveTypes: string[];
  saving: boolean;
  onSave: (draft: IUpdateLeaveRequestInput) => void;
  onClose: () => void;
}) => {
  const [leaveType, setLeaveType] = useState(request.leaveType);
  const [startDate, setStartDate] = useState(request.startDate);
  const [endDate, setEndDate] = useState(request.endDate);
  const [reason, setReason] = useState(request.reason ?? '');

  return (
    <ConfigFormDialog
      open
      onClose={onClose}
      onSubmit={() =>
        onSave({
          leaveType,
          startDate,
          endDate: endDate || startDate,
          reason: reason.trim() || null,
        })
      }
      isEdit
      icon={<EditIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
      accent={APPROVED_ESTIMATES_ACCENT}
      title='Time-Off'
      editTitle='Edit Time-Off'
      editSubtitle='Editing resubmits the request for the approval process'
      submitLabel='Save & resubmit'
      submitDisabled={!startDate || !leaveType || saving}
      maxWidth='sm'
    >
      <FormControl fullWidth size='small'>
        <InputLabel id='edit-leave-type'>Leave type</InputLabel>
        <Select
          labelId='edit-leave-type'
          label='Leave type'
          value={leaveType}
          onChange={(e) => setLeaveType(e.target.value)}
        >
          {leaveTypes.map((t) => (
            <MenuItem key={t} value={t}>
              {t}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <DatePickerField label='Start date' value={startDate} onChange={setStartDate} required />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <DatePickerField label='End date (optional)' value={endDate} onChange={setEndDate} />
        </Box>
      </Stack>
      <TextField
        label='Your wish / reason'
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        fullWidth
        size='small'
        multiline
        minRows={2}
      />
    </ConfigFormDialog>
  );
};

const LeaveDashboard = ({ hideHeader = false }: { hideHeader?: boolean }) => {
  const { classes } = useStyles();
  const notify = useNotification();
  const { navigateToPath } = useAppNavigation();
  const { BasePath } = constants;
  const { user } = useAuth();

  const [createOpen, setCreateOpen] = useState(false);
  const reqError = useFieldError();
  /* Row awaiting the "Cancel time-off" confirmation (null when closed). */
  const [cancelTarget, setCancelTarget] = useState<ILeaveRequest | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  /* Row awaiting the "Edit time-off" confirmation → then the edit form. */
  const [editConfirmTarget, setEditConfirmTarget] = useState<ILeaveRequest | null>(null);
  const [editRemarks, setEditRemarks] = useState('');
  const [editTarget, setEditTarget] = useState<ILeaveRequest | null>(null);
  const [historySelectedId, setHistorySelectedId] = useState<string | null>(null);
  /* Multi-select for the approval request table: controlled Set of checked row ids.
     Only the checkbox column toggles this — clicking a row does not select it. */
  const [selectedRequestIds, setSelectedRequestIds] = useState<Set<string>>(new Set());
  /* Local approve/reject decisions for the Leave Approval Request table —
     the same queue behaviour as the Timesheet Approval page: a decided row
     leaves the pending table and reappears in the approval history. No
     dedicated leave-approval backend yet, so the decision is held locally. */
  const [leaveDecisions, setLeaveDecisions] = useState<
    Record<string, { decision: 'Approve' | 'Reject'; reason?: string }>
  >({});
  /* Reject dialog — a required reason is captured before the rejection is
     applied (same shell as the Cancel Time-Off dialog). */
  const [rejectTargets, setRejectTargets] = useState<string[] | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectTouched, setRejectTouched] = useState(false);

  const { data: leaveBalance = [], refetch: refetchBalance } = useGetLeaveBalanceQuery();
  const { data: leaveRequests = [], refetch: refetchRequests } = useGetLeaveRequestsQuery();
  const [cancelRequest, { isLoading: cancelling }] = useCancelLeaveRequestMutation();
  const [editRequest, { isLoading: editing }] = useUpdateLeaveRequestMutation();

  /* ── Cancel time-off: validate reason on submit, then POST /requests/:id/cancel ── */
  const validateCancelRequired = () => {
    const errs: Record<string, string> = {};
    if (!cancelReason.trim()) errs.cancelReason = 'required';
    return errs;
  };

  const [cancelTouched, setCancelTouched] = useState(false);

  const confirmCancel = () => {
    setCancelTouched(true);
    const errs = validateCancelRequired();
    if (Object.keys(errs).length > 0) return;
    if (!cancelTarget) return;
    const { id } = cancelTarget;
    cancelRequest({ id, reason: cancelReason.trim() })
      .unwrap()
      .then(() => {
        setCancelTarget(null);
        setCancelReason('');
        refetchRequests();
        refetchBalance();
        notify.success('Leave request cancelled');
      })
      .catch(() => notify.error('The leave request could not be cancelled'));
  };

  /* ── Edit time-off: validate remark on submit, then open the edit form ── */
  const validateEditRequired = () => {
    const errs: Record<string, string> = {};
    if (!editRemarks.trim()) errs.editRemarks = 'required';
    return errs;
  };

  const [editTouched, setEditTouched] = useState(false);

  const openEditForm = () => {
    setEditTouched(true);
    const errs = validateEditRequired();
    if (Object.keys(errs).length > 0) return;
    setEditConfirmTarget(null);
    if (editConfirmTarget) {
      setEditTarget(editConfirmTarget);
    }
  };

  const handleEditSave = (draft: IUpdateLeaveRequestInput) => {
    if (!editTarget) return;
    editRequest({ id: editTarget.id, data: draft })
      .unwrap()
      .then(() => {
        setEditTarget(null);
        setEditRemarks('');
        refetchRequests();
        refetchBalance();
        notify.success('Leave request updated and resubmitted for approval');
      })
      .catch(() => notify.error('The leave request could not be edited'));
  };

  /* Build the canonical card list first (the five known leave types always
     render, 0/0 when the API has no stored row for the type), then the type
     labels for the Create Time-Off modal (so "Absent" etc. are pickable
     even with no stored balance row). */
  const balanceCards: ILeaveBalance[] = useMemo(() => {
    const byType = new Map(leaveBalance.map((b) => [b.leaveType, b]));
    return [
      ...KNOWN_LEAVE_TYPES.map(
        (t) => byType.get(t) ?? { leaveType: t, total: 0, consumed: 0, available: 0 },
      ),
      ...leaveBalance.filter(
        (b) => !(KNOWN_LEAVE_TYPES as readonly string[]).includes(b.leaveType),
      ),
    ];
  }, [leaveBalance]);

  const leaveTypes = useMemo(() => balanceCards.map((b) => b.leaveType), [balanceCards]);

  /* The reference shows the owner + project per row; both come from the
     signed-in user (this is the user's own leave dashboard). */
  const employeeLabel = user
    ? `${user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim()} (${user.employeeId || user.id})`
    : '—';
  const projectLabel = user?.businessUnit || user?.department || '—';

  const toRow = useCallback(
    (r: ILeaveRequest): LeaveRow => ({
      id: r.id,
      leaveType: r.leaveType,
      employee: employeeLabel,
      project: projectLabel,
      date: r.period,
      reason: r.reason || '—',
      days: r.days,
      status: r.status,
      remarks: r.note || '—',
      approvedBy: r.approvedBy,
    }),
    [employeeLabel, projectLabel],
  );

  /* Section 1 — the user's full leave history (every status). */
  const historyRows = useMemo(() => leaveRequests.map(toRow), [leaveRequests, toRow]);

  /* Section 2 — requests still awaiting a manager's decision. Rows the
     signed-in user has already decided on locally sink to the approval-history
     section, so they are excluded here (same queue behaviour as the Timesheet
     Approval pending table). */
  const requestRows = useMemo(
    () =>
      leaveRequests
        .filter((r) => r.status === 'submitted')
        .filter((r) => !leaveDecisions[r.id])
        .map(toRow),
    [leaveRequests, toRow, leaveDecisions],
  );

  /* Section 3 — decisions already taken (approved / rejected), plus the
     pending requests the user just decided on locally, which sink here the
     same way decided timesheets sink to the Timesheet Approval history. */
  const approvalRows = useMemo(() => {
    const decided = leaveRequests.filter((r) => r.status === 'approved' || r.status === 'rejected');
    const localDecided = leaveRequests
      .filter((r) => r.status === 'submitted' && leaveDecisions[r.id])
      .map((r) => {
        const d = leaveDecisions[r.id];
        return {
          ...r,
          status: (d.decision === 'Approve' ? 'approved' : 'rejected') as ILeaveStatus,
          approvedBy: d.decision === 'Approve' ? employeeLabel : null,
          note: d.decision === 'Reject' && d.reason ? `Rejected: ${d.reason}` : r.note,
        };
      });
    return [...localDecided, ...decided].map(toRow);
  }, [leaveRequests, leaveDecisions, employeeLabel, toRow]);

  const balanceTotals = useMemo(() => {
    const total = leaveBalance.reduce((s, b) => s + b.total, 0);
    const available = leaveBalance.reduce((s, b) => s + b.available, 0);
    return { total, available };
  }, [leaveBalance]);

  const handleLeaveCreated = () => {
    setCreateOpen(false);
    refetchRequests();
    refetchBalance();
    notify.success('Leave request submitted for approval');
  };

  /* Back to the timesheet page. */
  const handleBack = () => {
    navigateToPath(BasePath.TIMESHEET);
  };

  /* GenericPanel columns — typed the way the panel expects; each `format`
     re-casts the generic row back to LeaveRow. */
  type PanelRow = Record<string, unknown>;

  const historyColumns: Column<PanelRow>[] = [
    { id: 'leaveType', label: 'Leave Type', minWidth: 140 },
    { id: 'employee', label: 'Employee', minWidth: 220 },
    { id: 'date', label: 'Date', minWidth: 180 },
    { id: 'project', label: 'Project', minWidth: 200 },
    { id: 'reason', label: 'Reason', minWidth: 100 },
    { id: 'days', label: 'Days', minWidth: 60, align: 'center' },
    {
      id: 'status',
      label: 'Status',
      minWidth: 120,
      sortable: false,
      filterable: false,
      format: (_v, row) => <StatusPill status={(row as unknown as LeaveRow).status} />,
    },
    {
      id: 'remarks',
      label: 'Remarks',
      minWidth: 100,
      sortable: false,
      filterable: false,
    },
  ];

  /* Per-row actions for the history table now live in the panel toolbar
     (surfaced when a row is clicked, via `selectedToolbarExtra`) rather than
     an inline "Action" column — "Edit time-off" (submitted / cancelled) and
     "Cancel time-off" (submitted) buttons, same confirmation-first flow. */
  const renderHistoryRowActions = (row: Record<string, unknown> | null) => {
    if (!row) return null;
    const leaveRow = row as unknown as LeaveRow;
    const request = leaveRequests.find((r) => r.id === leaveRow.id);
    const canEdit = leaveRow.status === 'submitted' || leaveRow.status === 'cancelled';
    return (
      <Stack direction='row' spacing={1}>
        {canEdit && (
          <Button
            variant='outlined'
            size='small'
            startIcon={<EditIcon />}
            sx={{
              textTransform: 'none',
              color: '#2d5ebb',
              borderColor: '#2d5ebb',
              '&:hover': { borderColor: '#2d5ebb', bgcolor: 'rgba(45,94,187,0.08)' },
            }}
            onClick={() => request && setEditConfirmTarget(request)}
          >
            Edit time-off
          </Button>
        )}
        {leaveRow.status === 'submitted' && (
          <Button
            variant='outlined'
            size='small'
            startIcon={<CancelIcon />}
            sx={{
              textTransform: 'none',
              color: '#d32f2f',
              borderColor: '#d32f2f',
              '&:hover': { borderColor: '#d32f2f', bgcolor: 'rgba(211,47,47,0.08)' },
            }}
            onClick={() => request && setCancelTarget(request)}
          >
            Cancel time-off
          </Button>
        )}
        <Button
          variant='outlined'
          size='small'
          startIcon={<ClearIcon />}
          onClick={() => setHistorySelectedId(null)}
          sx={{
            textTransform: 'none',
            borderColor: '#2d5ebb',
            color: '#2d5ebb',
            '&:hover': { borderColor: '#2d5ebb', bgcolor: alpha('#2d5ebb', 0.08) },
          }}
        >
          Clear
        </Button>
      </Stack>
    );
  };

  /* Select-all state is derived from the listed (submitted) requests:
     all checked → checked, some checked → indeterminate. */
  const selectedRequestCount = requestRows.reduce(
    (n, r) => n + (selectedRequestIds.has(r.id) ? 1 : 0),
    0,
  );
  const allRequestsSelected = requestRows.length > 0 && selectedRequestCount === requestRows.length;
  const someRequestsSelected = selectedRequestCount > 0 && !allRequestsSelected;

  /* Header "Select All" checkbox: checks every listed request, or clears them
     all when every listed request is already checked. */
  const toggleSelectAllRequests = () => {
    setSelectedRequestIds(allRequestsSelected ? new Set() : new Set(requestRows.map((r) => r.id)));
  };

  /* ── Approve / Reject for the Leave Approval Request table — the same
     queue behaviour as the Timesheet Approval page. A final decision flips
     the row out of the pending list into the history table (kept in
     `leaveDecisions`); rejections capture a required reason in a dialog
     first. */
  const applyLeaveDecision = useCallback(
    (ids: string[], decision: 'Approve' | 'Reject', reason?: string) => {
      setLeaveDecisions((prev) => {
        const next = { ...prev };
        ids.forEach((id) => {
          if (id) next[id] = { decision, ...(decision === 'Reject' ? { reason } : {}) };
        });
        return next;
      });
      setSelectedRequestIds(new Set());
      if (decision === 'Approve') {
        notify.success(
          ids.length > 1 ? `${ids.length} leave requests approved` : 'Leave request approved',
        );
      } else {
        notify.info(
          ids.length > 1 ? `${ids.length} leave requests rejected` : 'Leave request rejected',
        );
      }
    },
    [notify],
  );

  /* Single- or bulk-approve straight away (no reason needed). */
  const approveRequests = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) {
        notify.warning('Please select at least one row to approve');
        return;
      }
      applyLeaveDecision(ids, 'Approve');
    },
    [applyLeaveDecision, notify],
  );

  /* Reject always funnels through the reason dialog. */
  const openRejectDialog = useCallback((ids: string[]) => {
    setRejectReason('');
    setRejectTouched(false);
    setRejectTargets(ids);
  }, []);

  /* Label for a single-row rejection (employee — period), shown above the
     reason editor. Bulk rejections show only the count in the subtitle. */
  const rejectSingleLabel = (): string | null => {
    if (!rejectTargets || rejectTargets.length !== 1) return null;
    const target = requestRows.find((r) => r.id === rejectTargets[0]);
    if (!target) return null;
    const label = [target.employee, target.date].filter(Boolean).join(' — ');
    return label || null;
  };

  const closeRejectDialog = useCallback(() => {
    setRejectTargets(null);
    setRejectReason('');
    setRejectTouched(false);
  }, []);

  const validateRejectRequired = () => {
    const errs: Record<string, string> = {};
    if (!rejectReason.trim()) errs.rejectReason = 'required';
    return errs;
  };

  const confirmReject = () => {
    setRejectTouched(true);
    if (Object.keys(validateRejectRequired()).length > 0 || !rejectTargets) return;
    const targets = rejectTargets;
    const reason = rejectReason.trim();
    closeRejectDialog();
    applyLeaveDecision(targets, 'Reject', reason);
  };

  /* Toolbar actions: one checked row uses Approve / Reject; several checked
     rows use Approve All / Reject All; none checked just prompts to select.
     Only ids still in the pending table count (a decided row drops out). */
  const pendingRequestIds = new Set(requestRows.map((r) => r.id));
  const selectedRequestList = [...selectedRequestIds].filter((id) => pendingRequestIds.has(id));
  const isMultiSelect = selectedRequestList.length > 1;
  const handleApproveToolbar = () => approveRequests(selectedRequestList);
  const handleRejectToolbar = () => {
    if (selectedRequestList.length === 0) {
      notify.warning('Please select at least one row to reject');
      return;
    }
    openRejectDialog(selectedRequestList);
  };
  const clearRequestSelection = () => setSelectedRequestIds(new Set());

  const requestColumns: Column<PanelRow>[] = [
    {
      id: 'checkbox',
      label: '',
      minWidth: 50,
      sortable: false,
      filterable: false,
      header: (
        <Checkbox
          size='small'
          slotProps={{ input: { 'aria-label': 'Select all leave requests' } }}
          checked={allRequestsSelected}
          indeterminate={someRequestsSelected}
          onChange={toggleSelectAllRequests}
          sx={headerCheckboxSx}
        />
      ),
      format: (_v, row) => {
        const id = String(row.id ?? '');
        const checked = selectedRequestIds.has(id);
        return (
          <Checkbox
            size='small'
            slotProps={{
              input: { 'aria-label': `Select leave request for ${String(row.employee ?? '')}` },
            }}
            checked={checked}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              e.stopPropagation();
              setSelectedRequestIds((prev) => {
                const next = new Set(prev);
                if (next.has(id)) {
                  next.delete(id);
                } else {
                  next.add(id);
                }
                return next;
              });
            }}
          />
        );
      },
    },
    { id: 'employee', label: 'Employee', minWidth: 220 },
    { id: 'project', label: 'Project', minWidth: 200 },
    { id: 'leaveType', label: 'Leave Type', minWidth: 140 },
    { id: 'date', label: 'Date', minWidth: 180 },
    { id: 'days', label: 'Days', minWidth: 60, align: 'center' },
    { id: 'reason', label: 'Reason', minWidth: 160 },
    {
      id: 'status',
      label: 'Status',
      minWidth: 120,
      sortable: false,
      filterable: false,
      format: (_v, row) => <StatusPill status={(row as unknown as LeaveRow).status} />,
    },
  ];

  const approvalColumns: Column<PanelRow>[] = [
    { id: 'employee', label: 'Employee', minWidth: 220 },
    { id: 'project', label: 'Project', minWidth: 200 },
    { id: 'leaveType', label: 'Leave Type', minWidth: 140 },
    { id: 'date', label: 'Date', minWidth: 180 },
    {
      id: 'status',
      label: 'Status',
      minWidth: 120,
      sortable: false,
      filterable: false,
      format: (_v, row) => <StatusPill status={(row as unknown as LeaveRow).status} />,
    },
    { id: 'reason', label: 'Reason', minWidth: 160 },
    {
      id: 'remarks',
      label: 'Remarks',
      minWidth: 160,
      sortable: false,
      filterable: false,
      format: (_v, row) => {
        const leaveRow = row as unknown as LeaveRow;
        return (
          <Typography variant='body2' color='text.secondary' noWrap>
            {leaveRow.approvedBy ? `Approved by ${leaveRow.approvedBy}` : leaveRow.remarks}
          </Typography>
        );
      },
    },
    {
      id: 'action',
      label: 'Action',
      minWidth: 100,
      sortable: false,
      filterable: false,
      format: (_v, row) => (
        <Tooltip title='Open request' placement='top'>
          <IconButton
            size='small'
            onClick={() => notify.info(`Opening ${(row as unknown as LeaveRow).leaveType} request`)}
            sx={{ color: '#64748b' }}
          >
            <OpenInNewIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  /* ── Panel configs (same shape as the Configuration table configs —
     title/subtitle/accent/icon + fields drive the panel's search scope). */
  const historyConfig: TableConfig = {
    title: 'My Leave History',
    subtitle: 'All your leave requests across every status',
    accent: APPROVED_ESTIMATES_ACCENT,
    icon: <ChecklistIcon sx={{ fontSize: '1.1rem' }} />,
    entity: 'Leave History Entry',
    accordionId: 'leave-history',
    fields: [
      { name: 'leaveType', label: 'Leave Type' },
      { name: 'employee', label: 'Employee' },
      { name: 'date', label: 'Date' },
      { name: 'project', label: 'Project' },
      { name: 'reason', label: 'Reason' },
      { name: 'days', label: 'Days' },
      { name: 'status', label: 'Status' },
      { name: 'remarks', label: 'Remarks' },
    ],
  };

  const requestConfig: TableConfig = {
    title: 'Leave Approval Request',
    subtitle: 'Requests awaiting a manager’s decision',
    accent: APPROVED_ESTIMATES_ACCENT,
    icon: <TaskAltIcon sx={{ fontSize: '1.1rem' }} />,
    entity: 'Leave Request',
    accordionId: 'leave-approval-request',
    fields: [
      { name: 'employee', label: 'Employee' },
      { name: 'project', label: 'Project' },
      { name: 'leaveType', label: 'Leave Type' },
      { name: 'date', label: 'Date' },
      { name: 'days', label: 'Days' },
      { name: 'reason', label: 'Reason' },
      { name: 'status', label: 'Status' },
    ],
  };

  const approvalConfig: TableConfig = {
    title: 'Leave Approval History',
    subtitle: 'Decisions already taken on your leave',
    accent: APPROVED_ESTIMATES_ACCENT,
    icon: <VerifiedIcon sx={{ fontSize: '1.1rem' }} />,
    entity: 'Leave Approval',
    accordionId: 'leave-approval-history',
    fields: [
      { name: 'employee', label: 'Employee' },
      { name: 'project', label: 'Project' },
      { name: 'leaveType', label: 'Leave Type' },
      { name: 'date', label: 'Date' },
      { name: 'status', label: 'Status' },
      { name: 'reason', label: 'Reason' },
    ],
  };

  return (
    <Box className={classes.container}>
      {!hideHeader && (
        <PageHeader
          title='Personal Leave'
          description='Track your leave balance, submitted requests, and approvals.'
          className={classes.pageHeader}
        />
      )}

      {/* Back button — below the page header, bottom-right corner.
          Hidden when embedded (hideHeader): the host page's toolbar
          already provides its own Back button. */}
      {!hideHeader && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
          <Button
            size='small'
            variant='outlined'
            startIcon={<NavigateBeforeIcon sx={{ fontSize: 16 }} />}
            label='Back'
            onClick={handleBack}
          />
        </Box>
      )}

      {/* ── Leave-balance card row (live balances + derived totals) ──
          Reference layout: label (left) + value (right) on one row, with a
          slim progress bar (fill = available / total) beneath. Every card
          carries a bar: leave types are orange when the remaining ratio is
          healthy (>= 50%) and blue otherwise; Total Leaves shows a full
          navy bar; Leave Balance shows the overall available/total in blue. */}
      <Box className={classes.balanceRow}>
        {balanceCards.map((b) => {
          const ratio = b.total > 0 ? b.available / b.total : 0;
          const fillPercent = Math.min(100, Math.round(ratio * 100));
          const fillColor = ratio >= 0.5 ? '#f97316' : '#2563eb';
          return (
            <Box key={b.leaveType} className={classes.balanceCard}>
              <Box className={classes.balanceCardHeader}>
                <Typography className={classes.balanceLabel}>{b.leaveType}</Typography>
                {/* Absent has no entitlement, so it reads a single "0"; the
                    allocated types always show the available/total fraction
                    (e.g. "0/0" when unused, "9.5/19.5" otherwise). */}
                <Typography className={classes.balanceValue}>
                  {b.leaveType === 'Absent' ? 0 : `${b.available}/${b.total}`}
                </Typography>
              </Box>
              <Box className={classes.balanceBarTrack}>
                <Box
                  className={classes.balanceBarFill}
                  sx={{ width: `${fillPercent}%`, backgroundColor: fillColor }}
                />
              </Box>
            </Box>
          );
        })}
        {/* Total Leaves — the full allocated pool, so its bar is complete
            (navy), signalling "all entitlements" rather than a ratio. */}
        <Box className={classes.balanceCard}>
          <Box className={classes.balanceCardHeader}>
            <Typography className={classes.balanceLabel}>Total Leaves</Typography>
            <Typography className={classes.balanceValue}>{balanceTotals.total}</Typography>
          </Box>
          <Box className={classes.balanceBarTrack}>
            <Box
              className={classes.balanceBarFill}
              sx={{ width: '100%', backgroundColor: '#1e2a5e' }}
            />
          </Box>
        </Box>
        {/* Leave Balance — overall available / total across all types, in
            blue, matching the leave-type cards' bar language. */}
        <Box className={classes.balanceCard}>
          <Box className={classes.balanceCardHeader}>
            <Typography className={classes.balanceLabel}>Leave Balance</Typography>
            <Typography className={classes.balanceValue}>{balanceTotals.available}</Typography>
          </Box>
          <Box className={classes.balanceBarTrack}>
            <Box
              className={classes.balanceBarFill}
              sx={{
                width: `${
                  balanceTotals.total > 0
                    ? Math.min(
                        100,
                        Math.round((balanceTotals.available / balanceTotals.total) * 100),
                      )
                    : 0
                }%`,
                backgroundColor: '#2563eb',
              }}
            />
          </Box>
        </Box>
      </Box>

      {/* The three leave tables — Configuration-style GenericPanel('plain'),
          the same component the Admin Controls / Approved Estimates panels
          use (accordion + accent box + panel toolbar + navy-header table).
          CRUD buttons are disabled (read-only data from the API); the leave
          actions slot into the panel toolbar via `toolbarExtra`. */}
      <Box className={classes.panelStack}>
        <GenericPanel
          config={historyConfig}
          data={historyRows as unknown as Record<string, unknown>[]}
          onSave={() => undefined}
          customColumns={historyColumns}
          variant='plain'
          plainAsSection
          enableNewButton={false}
          enableEditButton={false}
          enableDeleteButton={false}
          enableSuccessMessage={false}
          selectedRowId={historySelectedId}
          onRowSelect={setHistorySelectedId}
          toolbarExtra={
            <Button
              size='small'
              variant='contained'
              startIcon={<AddIcon />}
              sx={panelButtonSx}
              label='Apply Leave'
              onClick={() => setCreateOpen(true)}
            />
          }
          selectedToolbarExtra={renderHistoryRowActions}
        />

        <GenericPanel
          config={requestConfig}
          data={requestRows as unknown as Record<string, unknown>[]}
          onSave={() => undefined}
          customColumns={requestColumns}
          variant='plain'
          plainAsSection
          /* A request is selected only via its checkbox — clicking a row must
             not highlight it or drive the panel toolbar. */
          disableRowSelection
          enableNewButton={false}
          enableEditButton={false}
          enableDeleteButton={false}
          enableSuccessMessage={false}
          toolbarExtra={
            requestRows.length === 0 ? undefined : (
              <Stack direction='row' spacing={1}>
                <Button
                  size='small'
                  variant='contained'
                  startIcon={<CheckCircleOutlineIcon />}
                  sx={{
                    textTransform: 'none',
                    bgcolor: '#008a00',
                    '&:hover': { bgcolor: '#008a00' },
                  }}
                  label={isMultiSelect ? 'Approve All' : 'Approve'}
                  onClick={handleApproveToolbar}
                />
                <Button
                  size='small'
                  variant='contained'
                  startIcon={<CancelIcon />}
                  sx={{
                    textTransform: 'none',
                    bgcolor: '#d32f2f',
                    '&:hover': { bgcolor: '#d32f2f' },
                  }}
                  label={isMultiSelect ? 'Reject All' : 'Reject'}
                  onClick={handleRejectToolbar}
                />
                {selectedRequestList.length > 0 && (
                  <Button
                    size='small'
                    variant='outlined'
                    startIcon={<ClearIcon />}
                    label='Clear'
                    onClick={clearRequestSelection}
                    sx={{
                      textTransform: 'none',
                      borderColor: '#2d5ebb',
                      color: '#2d5ebb',
                      '&:hover': { borderColor: '#2d5ebb', bgcolor: alpha('#2d5ebb', 0.08) },
                    }}
                  />
                )}
              </Stack>
            )
          }
        />

        <GenericPanel
          config={approvalConfig}
          data={approvalRows as unknown as Record<string, unknown>[]}
          onSave={() => undefined}
          customColumns={approvalColumns}
          variant='plain'
          plainAsSection
          enableNewButton={false}
          enableEditButton={false}
          enableDeleteButton={false}
          enableSuccessMessage={false}
        />
      </Box>

      {/* ── Create Time-Off dialog (opened by the "Apply Leave" button) ── */}
      <CreateLeaveModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={handleLeaveCreated}
        leaveTypes={leaveTypes}
      />

      {/* "Cancel time-off" confirmation with reason */}
      <ConfigFormDialog
        open={Boolean(cancelTarget)}
        onClose={() => {
          setCancelTarget(null);
          setCancelTouched(false);
        }}
        onSubmit={confirmCancel}
        isEdit={false}
        icon={<CancelIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
        accent='#dc2626'
        title='Time-Off'
        newTitle='Cancel Time-Off'
        subtitle='Provide a reason for cancelling this time-off request'
        submitLabel='Submit'
        submitColor='#dc2626'
        maxWidth='sm'
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {cancelTarget && (
            <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
              {cancelTarget.period} — {cancelTarget.leaveType}
            </Typography>
          )}
          <Box onBlur={() => setCancelTouched(true)} sx={{ borderRadius: 1 }}>
            <RichTextEditor
              value={{ segments: parseRichText(cancelReason).segments }}
              onChange={(value) => setCancelReason(serializeRichText(value.segments))}
              showFooterActions={false}
              title='Cancellation Reason'
              required
              error={Boolean(reqError(cancelTouched, validateCancelRequired().cancelReason))}
            />
            <Typography
              variant='caption'
              sx={{
                color: reqError(cancelTouched, validateCancelRequired().cancelReason)
                  ? '#d32f2f'
                  : 'text.secondary',
                fontSize: '0.7rem',
                mt: 0.5,
                display: 'block',
              }}
            >
              {reqError(cancelTouched, validateCancelRequired().cancelReason) ||
                'Please provide a reason for cancelling this time-off request'}
            </Typography>
          </Box>
        </Box>
      </ConfigFormDialog>

      {/* "Reject" dialog — a required rejection reason is captured before the
          rejection is applied (same shell as the Timesheet Approval reject
          dialog). Opened by the Leave Approval Request table's Reject /
          Reject All buttons. */}
      <ConfigFormDialog
        open={Boolean(rejectTargets)}
        onClose={closeRejectDialog}
        onSubmit={confirmReject}
        isEdit={false}
        icon={<CancelIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
        accent='#dc2626'
        title='Time-Off'
        newTitle={
          rejectTargets && rejectTargets.length > 1
            ? 'Reject Leave Requests'
            : 'Reject Leave Request'
        }
        subtitle={
          rejectTargets && rejectTargets.length > 1
            ? `Provide a reason for rejecting these ${rejectTargets.length} leave requests`
            : 'Provide a reason for rejecting this leave request'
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
                'Please provide a reason for rejecting this leave request'}
            </Typography>
          </Box>
        </Box>
      </ConfigFormDialog>

      {/* "Edit time-off" confirmation with edit comment */}
      <ConfigFormDialog
        open={Boolean(editConfirmTarget)}
        onClose={() => setEditConfirmTarget(null)}
        onSubmit={openEditForm}
        isEdit={false}
        icon={<EditIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
        accent='#2d5ebb'
        title='Time-Off'
        newTitle='Edit Time-Off'
        subtitle='Add a comment for editing this time-off request'
        submitLabel='Submit'
        maxWidth='sm'
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {editConfirmTarget && (
            <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
              {editConfirmTarget.period} — {editConfirmTarget.leaveType}
            </Typography>
          )}
          <Box onBlur={() => setEditTouched(true)} sx={{ borderRadius: 1 }}>
            <RichTextEditor
              value={{ segments: parseRichText(editRemarks).segments }}
              onChange={(value) => setEditRemarks(serializeRichText(value.segments))}
              showFooterActions={false}
              title='Edit Comment'
              required
              error={Boolean(reqError(editTouched, editRemarks.trim() ? undefined : 'required'))}
            />
            <Typography
              variant='caption'
              sx={{
                color: reqError(editTouched, editRemarks.trim() ? undefined : 'required')
                  ? '#d32f2f'
                  : 'text.secondary',
                fontSize: '0.7rem',
                mt: 0.5,
                display: 'block',
              }}
            >
              {reqError(editTouched, editRemarks.trim() ? undefined : 'required') ||
                'Add a comment for editing this time-off request. This will be sent for approval.'}
            </Typography>
          </Box>
        </Box>
      </ConfigFormDialog>

      {/* "Edit time-off" form (opened after the confirmation above) */}
      {editTarget && (
        <EditLeaveDialog
          key={editTarget.id}
          request={editTarget}
          leaveTypes={leaveTypes}
          saving={editing}
          onSave={handleEditSave}
          onClose={() => setEditTarget(null)}
        />
      )}
    </Box>
  );
};

export default LeaveDashboard;
