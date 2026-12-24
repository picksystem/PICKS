import React from 'react';
import { Box, IconButton, Grid as MUIGrid, MenuItem, Menu, ClickAwayListener } from '@mui/material';
import {
  MoreVert,
  Add as AddIcon,
  Tab as TabIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Groups as GroupsIcon,
  ArrowForward as ArrowForwardIcon,
  FileCopy as FileCopyIcon,
} from '@mui/icons-material';
import { ConfigFormDialog, ConfigDeleteDialog } from '@serviceops/configdialogs';
import { useNotification, useDebounce, useFieldError } from '@serviceops/hooks';
import {
  useGetDashboardPagesQuery,
  useSearchDashboardPagesQuery,
  useCreateDashboardPageMutation,
  useUpdateDashboardPageMutation,
  useDeleteDashboardPageMutation,
  useGetDashboardWidgetsQuery,
  useCreateDashboardWidgetMutation,
  useUpdateDashboardWidgetMutation,
  useDeleteDashboardWidgetMutation,
} from '@serviceops/services';
import { IUserDashboard } from '@serviceops/interfaces';
import { SearchField } from '../Configuration/shared/SearchField';
import {
  parseRichText,
  serializeRichText,
  RichTextEditor,
} from '../Configuration/shared/RichTextEditor';
import {
  PageHeader,
  Card,
  Chip as DSChip,
  Grid,
  GridItem,
  Button as DSButton,
  TextField as DSTextField,
  Typography as DSTypography,
  Tooltip,
  RadioGroup as DSRadioGroup,
} from '../../../components';
import { useStyles } from './styles';
import { WidgetSettingsDialog } from './WidgetSettings/WidgetSettingsDialog';
import { IDashboardWidget, IWidgetConfig, DEFAULT_WIDGET_CONFIG } from './widgetOptions';

interface WidgetCardProps {
  title: string;
  total?: number;
  /** When present the card's "Remove" menu item removes the widget from the dashboard. */
  onRemove?: () => void;
  /** Edit the widget (opens the settings dialog pre-filled). */
  onEdit?: () => void;
  /** Copy the widget as a new card with the same config. */
  onCopy?: () => void;
  /** Move the widget to another dashboard page. */
  onMove?: () => void;
  /** Offer / re-assign the widget (placeholder for future). */
  onOffer?: () => void;
  children: React.ReactNode;
}

const WidgetCard = ({
  title,
  total,
  onRemove,
  onEdit,
  onCopy,
  onMove,
  onOffer,
  children,
}: WidgetCardProps) => {
  const { classes } = useStyles();
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  return (
    <Card className={classes.widgetCard}>
      <Box className={classes.widgetHeader}>
        <DSTypography text={title} className={classes.widgetTitle} noWrap />
        <IconButton
          size='small'
          className={classes.widgetMenuButton}
          onClick={(e) => setAnchorEl(e.currentTarget)}
        >
          <MoreVert fontSize='small' />
        </IconButton>
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <MenuItem onClick={() => setAnchorEl(null)}>
            <RefreshIcon sx={{ fontSize: 18, mr: 1, color: '#374151' }} />
            Refresh
          </MenuItem>
          {onOffer && (
            <MenuItem
              onClick={() => {
                setAnchorEl(null);
                onOffer();
              }}
            >
              <GroupsIcon sx={{ fontSize: 18, mr: 1, color: '#374151' }} />
              Offer
            </MenuItem>
          )}
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              onMove?.();
            }}
          >
            <ArrowForwardIcon sx={{ fontSize: 18, mr: 1, color: '#374151' }} />
            Move To Other Tab
          </MenuItem>
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              onEdit?.();
            }}
          >
            <EditIcon sx={{ fontSize: 18, mr: 1, color: '#374151' }} />
            Edit
          </MenuItem>
          <MenuItem onClick={() => setAnchorEl(null)} disabled={!onCopy}>
            <FileCopyIcon sx={{ fontSize: 18, mr: 1, color: '#9ca3af' }} />
            Copy
          </MenuItem>
          <MenuItem
            onClick={() => {
              setAnchorEl(null);
              onRemove?.();
            }}
            sx={{ color: '#dc2626' }}
          >
            <DeleteIcon sx={{ fontSize: 18, mr: 1, color: '#dc2626' }} />
            Remove
          </MenuItem>
        </Menu>
      </Box>
      {total !== undefined && (
        <DSTypography text={`Total: ${total}`} className={classes.statTotal} />
      )}
      <Box className={classes.widgetCardContent}>{children}</Box>
    </Card>
  );
};

const EmptyWidget = () => {
  const { classes } = useStyles();

  return (
    <Box className={classes.emptyWidget}>
      <Box className={classes.emptyWidgetIcon}>
        <svg
          width='64'
          height='64'
          viewBox='0 0 64 64'
          fill='none'
          xmlns='http://www.w3.org/2000/svg'
        >
          <circle
            cx='32'
            cy='32'
            r='28'
            stroke='currentColor'
            strokeWidth='2'
            fill='none'
            opacity='0.3'
          />
          <circle cx='22' cy='24' r='6' stroke='currentColor' strokeWidth='2' fill='none' />
          <path
            d='M14 38c0-6 4-10 8-12'
            stroke='currentColor'
            strokeWidth='2'
            fill='none'
            strokeLinecap='round'
          />
          <circle cx='42' cy='24' r='6' stroke='currentColor' strokeWidth='2' fill='none' />
          <path
            d='M50 38c0-6-4-10-8-12'
            stroke='currentColor'
            strokeWidth='2'
            fill='none'
            strokeLinecap='round'
          />
          <text x='32' y='48' textAnchor='middle' fontSize='10' fill='currentColor' opacity='0.5'>
            zZ
          </text>
        </svg>
      </Box>
      <DSTypography text='No data to display' className={classes.emptyWidgetText} />
    </Box>
  );
};

const StatCircle = ({ value }: { value: number }) => {
  const { classes } = useStyles();
  return <Box className={classes.statCircle}>{value}</Box>;
};

const StatCircleWithLabel = ({ value, label }: { value: number; label: string }) => {
  const { classes } = useStyles();
  return (
    <Box>
      <Box className={classes.statContainer}>
        <StatCircle value={value} />
      </Box>
      <Box className={classes.statLabelContainer}>
        <Box className={classes.statLabelDot} />
        <DSTypography text={label} className={classes.statLabelText} />
      </Box>
    </Box>
  );
};

const HorizontalBarChart = ({
  data,
  color = '#2563eb',
}: {
  data: { label: string; value: number; max?: number }[];
  color?: string;
}) => {
  const { classes } = useStyles();
  const maxValue = data[0]?.max || Math.max(...data.map((d) => d.value));

  return (
    <Box className={classes.barChartContainer}>
      {data.map((item) => {
        const width = (item.value / maxValue) * 100;
        return (
          <Box key={item.label} className={classes.barRow}>
            <DSTypography text={item.label} className={classes.barLabel} />
            <Box className={classes.barTrack}>
              <Box
                className={classes.barFill}
                sx={{
                  width: `${width}%`,
                  backgroundColor: color,
                }}
              />
            </Box>
            <DSTypography text={String(item.value)} className={classes.barValue} />
          </Box>
        );
      })}
    </Box>
  );
};

/** The MUI md size (1–12 of 12 columns) for a widget's 1–4 column config. */
// Column span for a widget's 1–4 "Size" preset: 1 of 4 → 1 column, 2 of 4 →
// 2 columns, etc. A missing size (legacy "{}" configs saved before the Layout
// picker existed) falls back to the dialog default (2 of 4).
const widgetColSpan = (size: number): number => {
  const s = Number.isFinite(size) ? Math.round(size) : 0;
  return Math.min(4, Math.max(1, s || DEFAULT_WIDGET_CONFIG.size));
};

/**
 * Which visualization family a saved config uses, so a widget card renders the
 * matching card body for *every* selectable visualization type: donut/pie/
 * percent/gauge → a total circle with a legend label (the "My Open Tickets by
 * Priority" reference), the bar-ish types → a horizontal bar chart (the
 * "…by client" reference), line/area → a trend chart. A widget with no viz
 * chosen at all keeps the "No data to display" empty state.
 */
const CIRCLE_VIZ = ['pie', 'donut', 'percent', 'gauge'];
const BARS_VIZ = ['bar', 'column', 'funnel', 'stackedBar', 'stackedColumn', 'candlestick', 'combo'];
const TREND_VIZ = ['line', 'area'];

/**
 * The card body family a saved config's viz pick maps to. A Basic pick wins
 * over an Advanced one (the dialog offers both); '' = not chosen.
 */
const vizFamily = (c: IWidgetConfig): 'circle' | 'bars' | 'trend' | null => {
  for (const v of [c.basicViz, c.advancedViz]) {
    if (!v) continue;
    if (CIRCLE_VIZ.includes(v)) return 'circle';
    if (BARS_VIZ.includes(v)) return 'bars';
    if (TREND_VIZ.includes(v)) return 'trend';
  }
  return null;
};

/** SVG trend (line / area) body — the demo series comes from the same seeded
 *  values the bar cards use, so a widget's charts agree across layouts. */
const TrendChart = ({
  values,
  area = false,
  color = '#2563eb',
}: {
  values: number[];
  area?: boolean;
  color?: string;
}) => {
  const w = 300;
  const h = 160;
  const pad = 12;
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? (w - pad * 2) / (values.length - 1) : 0;
  const pts = values
    .map((v, i) => `${pad + i * step},${h - pad - (v / max) * (h - pad * 2)}`)
    .join(' ');
  const baseY = h - pad;
  return (
    <Box sx={{ width: '100%' }}>
      <svg viewBox={`0 0 ${w} ${h}`} width='100%' preserveAspectRatio='xMidYMid meet'>
        {area && (
          <polygon
            points={`${pad},${baseY} ${pts} ${w - pad},${baseY}`}
            fill={color}
            opacity={0.18}
          />
        )}
        <polyline points={pts} fill='none' stroke={color} strokeWidth={2} />
        {values.map((v, i) => (
          <circle
            key={i}
            cx={pad + i * step}
            cy={h - pad - (v / max) * (h - pad * 2)}
            r={2.5}
            fill={color}
          />
        ))}
      </svg>
    </Box>
  );
};

// Stable demo datasets — a report backend will replace these with real
// numbers, but until then each card shows distinct-but-constant values seeded
// from its id so the layout is always populated and reproducible.
const DEMO_TOTALS = [3, 24, 68, 12, 41];
const DEMO_BAR_POOLS = [
  [
    'Knauf Metal Produ...',
    'Sydney Harbour Fe...',
    'Occare',
    'Housing Australia',
    'Envest Pty Ltd',
    'IsAlbi Pty Ltd',
  ],
  ['F&O – General', 'F&O – Urgent', 'IT Helpdesk', 'Cabling', 'Hardware', 'Software'],
  ['On Hold', 'Scheduled', 'Waitin...', 'Develop...', 'Escalate', 'Waitin...'],
];

/** Total + bar rows + legend label + trend points, derived deterministically
 *  from a widget's id (stable across reloads; distinct per card). */
const widgetDemo = (widget: IDashboardWidget) => {
  let h = 0;
  for (let i = 0; i < widget.id.length; i += 1) h = (h * 31 + widget.id.charCodeAt(i)) % 100000;
  const total = DEMO_TOTALS[h % DEMO_TOTALS.length];
  const pool = DEMO_BAR_POOLS[h % DEMO_BAR_POOLS.length];
  const bars = pool.map((label, i) => ({
    label,
    value: Math.max(1, Math.round((total * (pool.length - i)) / pool.length)),
  }));
  // Trend series: the bar values reshaped into a 7-point wave, so a widget's
  // line/area card agrees with its bar card.
  let seed = h;
  const trend = Array.from({ length: 7 }, (_, i) => {
    seed = (seed * 48271 + i) % 2147483647;
    return Math.max(1, Math.round((total * (0.5 + (seed % 70) / 100)) / 2));
  });
  return { total, bars, trend, legendLabel: pool[0] };
};

/** The chart body of a saved widget card, chosen from its viz config. */
const DynamicWidgetBody = ({ widget }: { widget: IDashboardWidget }) => {
  const { config } = widget;
  const family = vizFamily(config);
  if (!family) return <EmptyWidget />;
  const { total, bars, trend, legendLabel } = widgetDemo(widget);
  if (family === 'circle') return <StatCircleWithLabel value={total} label={legendLabel} />;
  if (family === 'bars') return <HorizontalBarChart data={bars} />;
  return <TrendChart values={trend} area={config.basicViz === 'area'} />;
};

/** Strip the RichTextEditor's markdown-like markers for a plain display string. */
const plainDescription = (value: string): string =>
  value.replace(/\*\*/g, '').replace(/__/g, '').replace(/[*_]/g, '').trim();

interface PageDialogProps {
  open: boolean;
  onClose: () => void;
  /** When present the dialog edits this page; when absent it creates a new one. */
  page?: IUserDashboard | null;
  onCreate: (name: string, description: string) => void;
  onEdit: (id: string, name: string, description: string) => void;
}

const PageDialog = ({ open, onClose, page, onCreate, onEdit }: PageDialogProps) => {
  const reqError = useFieldError();
  const [form, setForm] = React.useState<{ name: string; description: string }>(() => ({
    name: page?.name ?? '',
    description: page?.description ?? '',
  }));
  // Mirror of `form` that updates synchronously in the onChange handlers.
  // The RichTextEditor only fires onChange on blur, so by the time handleSubmit
  // runs the `form` state is still the previous render's value. Read this ref
  // to get the live value — same pattern as the Priority dialog.
  const formRef = React.useRef(form);
  const [touched, setTouched] = React.useState<{ name?: boolean; description?: boolean }>({});
  const [requiredErrors, setRequiredErrors] = React.useState<{
    name?: string;
    description?: string;
  }>({});

  // Update both the ref and the state so handleSubmit always sees latest values.
  const updateForm = React.useCallback((patch: Partial<{ name: string; description: string }>) => {
    formRef.current = { ...formRef.current, ...patch };
    setForm(formRef.current);
  }, []);

  // Strip rich-text markers and check plain text so a user who only typed
  // formatting without content still fails required validation.
  const plainText = (v: string): string =>
    String(v ?? '')
      .replace(/\*\*/g, '')
      .replace(/__/g, '')
      .replace(/\*/g, '')
      .trim()
      .toLowerCase();

  // Required-field validation per the Priority dialog spec:
  //   Page name    — Yes
  //   Description  — Yes
  const validateRequired = (f: { name: string; description: string }) => {
    const errs: { name?: string; description?: string } = {};
    if (!f.name.trim()) errs.name = 'required';
    if (!plainText(f.description)) errs.description = 'required';
    return errs;
  };

  // Reset the fields and the required-validation state each time the dialog
  // opens: empty for a new page, the page's own values when editing. Errors
  // from a previous Add/Edit don't carry over.
  React.useEffect(() => {
    if (open) {
      const initial = { name: page?.name ?? '', description: page?.description ?? '' };
      formRef.current = initial;
      setForm(initial);
      setTouched({});
      setRequiredErrors({});
    }
    // `page` is stable for the lifetime of a single open (the dialog is
    // closed/re-opened between different pages), so `open` is the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSubmit = () => {
    // Read the ref, not the `form` state — see formRef comment above for why.
    // Run required-field validation first so the user sees a per-field red
    // border / helper text on Page name and Description when either is blank.
    // Mark both fields as touched so errors render even if the user hasn't
    // blurred them yet (mirrors the Priority dialog's handleSubmit).
    const reqErrs = validateRequired(formRef.current);
    setRequiredErrors(reqErrs);
    setTouched({ name: true, description: true });
    if (Object.keys(reqErrs).length > 0) return;

    if (page) {
      // Pass `?? ''` so "clear the description" arrives as an empty string —
      // the backend only overwrites description when a value is present, so a
      // literal `undefined` would silently keep the old one.
      onEdit(page.id, formRef.current.name.trim(), formRef.current.description ?? '');
    } else {
      onCreate(formRef.current.name.trim(), formRef.current.description ?? '');
    }
  };

  // Built on the shared Configuration ConfigFormDialog shell (gradient banner
  // header, rounded paper, Cancel/Add actions) — same as the Configuration
  // New/Edit dialogs. Accent matches the dashboard blue used throughout.
  const isEdit = Boolean(page);
  return (
    <ConfigFormDialog
      open={open}
      onClose={onClose}
      onSubmit={handleSubmit}
      isEdit={isEdit}
      icon={
        isEdit ? (
          <EditIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />
        ) : (
          <TabIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />
        )
      }
      accent='#2563eb'
      title='Page'
      subtitle={isEdit ? `Update “${page!.name}”` : 'Name a new dashboard page to open'}
      submitLabel={isEdit ? 'Save' : 'Add'}
      maxWidth='md'
    >
      <DSTextField
        autoFocus
        fullWidth
        label='Page name'
        size='small'
        value={form.name}
        onChange={(e) => updateForm({ name: e.target.value })}
        onBlur={() => setTouched((t) => ({ ...t, name: true }))}
        placeholder='e.g. Billing Overview'
        inputProps={{ style: { fontFamily: 'monospace', fontWeight: 700 } }}
        error={Boolean(reqError(touched.name, requiredErrors.name))}
        helperText={reqError(touched.name, requiredErrors.name)}
        required
      />

      {/* Description — the shared Configuration RichTextEditor, the same field
          the Add Priority dialog uses for its Description block. Required, with
          the same caption helper text + red error styling as the Priority dialog. */}
      <Box>
        <Box
          onBlur={() => setTouched((t) => ({ ...t, description: true }))}
          sx={{ borderRadius: 1 }}
        >
          <RichTextEditor
            value={parseRichText(form.description)}
            onChange={(value) => updateForm({ description: serializeRichText(value.segments) })}
            showFooterActions={false}
            title='Description'
            required
            accent='#2563eb'
            error={Boolean(reqError(touched.description, requiredErrors.description))}
          />
          <DSTypography
            variant='caption'
            sx={{
              color: reqError(touched.description, requiredErrors.description)
                ? '#d32f2f'
                : 'text.secondary',
              fontSize: '0.7rem',
              mt: 0.5,
              display: 'block',
            }}
          >
            {reqError(touched.description, requiredErrors.description)}
          </DSTypography>
        </Box>
      </Box>
    </ConfigFormDialog>
  );
};

/**
 * "Move To Other Tab" — pick which dashboard the widget should live on.
 * "Home" moves it to the default dashboard (pageId null); any named page
 * moves it to that page. Built on the same ConfigFormDialog shell as the
 * other dashboard dialogs.
 */
interface MoveWidgetDialogProps {
  open: boolean;
  onClose: () => void;
  /** The widget being moved (its title is shown in the header). */
  widget: IDashboardWidget | null;
  /** Destination list — the Home entry is prepended automatically. */
  pages: IUserDashboard[];
  onMove: (widgetId: string, pageId: string | null) => void;
}

const MoveWidgetDialog = ({ open, onClose, widget, pages, onMove }: MoveWidgetDialogProps) => {
  const [target, setTarget] = React.useState<string | null>(null);

  // Reset the selection each open (a stale pick from a previous widget would
  // otherwise silently move to the wrong destination).
  React.useEffect(() => {
    if (open) setTarget(null);
  }, [open]);

  const handleMove = () => {
    if (!widget || target === null) return;
    onMove(widget.id, target === 'home' ? null : target);
  };

  return (
    <ConfigFormDialog
      open={open}
      onClose={onClose}
      onSubmit={handleMove}
      isEdit
      icon={<ArrowForwardIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
      accent='#2563eb'
      title='Move To Other Tab'
      // The shell prefixes "Edit " when isEdit; pin the exact header text.
      editTitle='Move To Other Tab'
      subtitle={widget ? `Choose a new dashboard for “${widget.title}”` : 'Choose a destination'}
      submitLabel='Move'
      maxWidth='sm'
    >
      <Box sx={{ p: 2 }}>
        <DSRadioGroup
          value={target ?? ''}
          onChange={(_: unknown, v: string) => setTarget(v === 'home' ? 'home' : v || null)}
          options={[
            { value: 'home', label: 'Home (default dashboard)' },
            ...pages.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
      </Box>
    </ConfigFormDialog>
  );
};

interface PageToolbarProps {
  onNew: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  results: IUserDashboard[];
  onSelect: (page: IUserDashboard) => void;
  /** True while a typed query is waiting on the (debounced) fetch. */
  isLoading: boolean;
}

// The dashboard's top strip (rendered above the page header): a blue “+ New”
// button that opens the new-page dialog, and a “Search…” field. Clicking the
// field opens a dropdown of ALL available pages; typing filters the list
// live; clicking a page opens it. Clicking anywhere else closes the dropdown.
const PageToolbar = ({
  onNew,
  search,
  onSearchChange,
  results,
  onSelect,
  isLoading,
}: PageToolbarProps) => {
  const { classes } = useStyles();
  const trimmed = search.trim();
  const [open, setOpen] = React.useState(false);
  // Capture-phase focus on the wrapper catches the MUI input's focus even
  // though SearchField doesn't expose an onFocus prop of its own.
  const handleFocusCapture = () => setOpen(true);
  const handleSelect = (page: IUserDashboard) => {
    setOpen(false);
    onSelect(page);
  };

  return (
    <Box className={classes.toolbarRow}>
      {/* “+ New” — matches the Configuration toolbar "New" button (contained,
          accent-pinned, AddIcon, textTransform none) */}
      <Tooltip title='Add new page' placement='top'>
        <DSButton
          size='small'
          variant='contained'
          startIcon={<AddIcon />}
          sx={{
            textTransform: 'none',
            bgcolor: '#2563eb',
            '&:hover': { bgcolor: '#2563eb' },
            borderRadius: '6px',
          }}
          onClick={onNew}
        >
          New
        </DSButton>
      </Tooltip>

      {/* “Search…” — the shared Configuration SearchField. Opening it lists
          every page; typing filters the list; picking one opens that page;
          clicking outside closes the dropdown. */}
      <Box className={classes.toolbarSearch} onFocusCapture={handleFocusCapture}>
        <ClickAwayListener onClickAway={() => setOpen(false)}>
          <Box>
            <SearchField
              value={search}
              onChange={onSearchChange}
              isLoading={isLoading}
              placeholder='Search Pages…'
            />

            {open && (
              <Box className={classes.pageResults}>
                {results.length === 0 ? (
                  <Box className={classes.pageResultItem}>
                    <DSTypography
                      text={
                        trimmed
                          ? `No pages match “${trimmed}”.`
                          : 'No pages yet — add one with “+ New”.'
                      }
                      className={classes.pageResultText}
                    />
                  </Box>
                ) : (
                  results.map((page) => (
                    <Box
                      key={page.id}
                      className={classes.pageResultItem}
                      onClick={() => handleSelect(page)}
                    >
                      <DSTypography text={page.name} className={classes.pageResultText} />
                    </Box>
                  ))
                )}
              </Box>
            )}
          </Box>
        </ClickAwayListener>
      </Box>
    </Box>
  );
};

// Where the currently-open dashboard page is persisted (see Dashboard).
const OPEN_PAGE_STORAGE_KEY = 'serviceops.open-dashboard-page';

const Dashboard = () => {
  const { classes } = useStyles();
  const notify = useNotification();

  // No tab bar: the toolbar is a "+ New" button plus a "Search…" field. The
  // search field lists the available dashboard pages (from the backend) and
  // picking a match — or creating a new page via "+ New" — opens that page.
  // `activePage` null = the home widget dashboard.
  //
  // The open page is persisted to localStorage so it survives a refresh: the
  // useState initializer restores it on mount, and the effect below writes it
  // back on every change (removing the key when we're on the home dashboard).
  const [activePage, setActivePage] = React.useState<IUserDashboard | null>(() => {
    try {
      const raw = window.localStorage.getItem(OPEN_PAGE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as IUserDashboard) : null;
    } catch {
      return null;
    }
  });
  const [newPageOpen, setNewPageOpen] = React.useState(false);
  // The 3-dot menu next to "+ Add Widget" (home dashboard only) edits or
  // deletes the currently-open named page (`activePage`).
  const [menuAnchorEl, setMenuAnchorEl] = React.useState<null | HTMLElement>(null);
  const [editDialogOpen, setEditDialogOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  // The 3-dot menu on the home dashboard manages a named page even though
  // `activePage` is null there (home = no page open). We track the most
  // recently opened named page so Edit/Delete have a real target after the
  // user returns to home.
  // Seed from the restored open page so a refresh still has a manage target.
  const [manageTarget, setManageTarget] = React.useState<IUserDashboard | null>(() => activePage);

  // "+ Add Widget": opens the Widget Settings dialog. Widgets are persisted in
  // the backend (the `DashboardWidget` table) scoped to the currently-open
  // page — `activePage?.id`, or the home dashboard when `activePage` is null —
  // and render in a "Custom Widgets" row at the bottom of the dashboard.
  const [widgetDialogOpen, setWidgetDialogOpen] = React.useState(false);
  // When editing, the dialog opens pre-filled with this widget's config and
  // saving routes through the PUT endpoint instead of POST.
  const [editingWidget, setEditingWidget] = React.useState<IDashboardWidget | null>(null);
  const [createWidget] = useCreateDashboardWidgetMutation();
  const [updateWidget] = useUpdateDashboardWidgetMutation();
  const [removeWidget] = useDeleteDashboardWidgetMutation();

  // The open page id drives the scoped widget list: a named page fetches its
  // own widgets; the home dashboard (pageId null) fetches the home widgets.
  const widgetPageId = activePage?.id ?? null;
  // Re-query automatically when the open page changes (each page has its own
  // widgets; the home dashboard fetches the pageId = null set).
  const { data: widgetRows = [] } = useGetDashboardWidgetsQuery({ pageId: widgetPageId });

  // API rows carry the config as a JSON string; normalize to the in-memory
  // IDashboardWidget shape the dialog + summary helpers expect. Merge over the
  // defaults so a config saved by an older version (missing newer fields) is
  // always fully-shaped.
  const widgets: IDashboardWidget[] = widgetRows.map((row) => {
    let config: IWidgetConfig = { ...DEFAULT_WIDGET_CONFIG };
    try {
      config = { ...config, ...JSON.parse(row.config) };
    } catch {
      // A corrupt JSON blob shouldn't blank the whole dashboard — fall back to
      // the defaults and keep the saved title.
    }
    // Rows saved before the name was stored inside the config carry it only
    // as the row title — seed the wizard's name field from it so "Edit" opens
    // with the card's actual name, not a blank.
    if (!config.name && row.title) config.name = row.title;
    return { id: row.id, title: row.title, config };
  });

  // Open the dialog in "new" mode — a blank config, starting at step 1.
  const handleNewWidget = () => {
    setEditingWidget(null);
    setWidgetDialogOpen(true);
  };

  // Open the dialog in "edit" mode — pre-filled with this widget's config,
  // jumped straight to the settings step. The card's 3-dot → Edit routes here.
  const handleEditWidget = (id: string) => {
    const target = widgets.find((w) => w.id === id);
    if (!target) return;
    setEditingWidget(target);
    setWidgetDialogOpen(true);
  };

  const handleSaveWidget = (config: IWidgetConfig) => {
    const title = config.name.trim();
    setWidgetDialogOpen(false);
    const cfg = config as unknown as Record<string, unknown>;
    if (editingWidget) {
      // Update path: PUT to the existing row, keep it on its current page.
      notify.success(`Widget “${title}” updated`);
      void updateWidget({ id: editingWidget.id, title, config: cfg, pageId: widgetPageId }).catch(
        () => notify.error('Could not save the widget — please try again'),
      );
    } else {
      // Create path: POST a fresh row on the current page.
      notify.success(`Widget “${title}” added to the dashboard`);
      void createWidget({ title, config: cfg, pageId: widgetPageId }).catch(() =>
        notify.error('Could not save the widget — please try again'),
      );
    }
    // Clear the editing target after dispatch; the dialog's own close effect
    // re-initializes state for the next open.
    setEditingWidget(null);
  };

  // "Move To Other Tab": pick a destination page (Home = null or a named page)
  // and re-point the widget row's pageId via the existing PUT endpoint. The
  // page list is the full named-page set (Home is prepended in the dialog).
  const [moveWidget, setMoveWidget] = React.useState<IDashboardWidget | null>(null);
  const [moveDialogOpen, setMoveDialogOpen] = React.useState(false);
  const { data: allPages = [] } = useGetDashboardPagesQuery();

  const handleMoveWidget = (id: string) => {
    const target = widgets.find((w) => w.id === id);
    if (!target) return;
    setMoveWidget(target);
    setMoveDialogOpen(true);
  };

  const handleConfirmMove = (widgetId: string, destinationPageId: string | null) => {
    setMoveDialogOpen(false);
    const moved = widgets.find((w) => w.id === widgetId);
    const destination =
      destinationPageId === null
        ? 'Home'
        : (allPages.find((p) => p.id === destinationPageId)?.name ?? destinationPageId);
    notify.success(`Widget “${moved?.title ?? ''}” moved to ${destination}`);
    void updateWidget({ id: widgetId, pageId: destinationPageId }).catch(() =>
      notify.error('Could not move the widget — please try again'),
    );
  };

  const handleRemoveWidget = (id: string) => {
    const removed = widgets.find((w) => w.id === id);
    notify.success(`Widget “${removed?.title ?? ''}” removed`);
    // Tag invalidation re-fetches the page's widgets, so the card disappears
    // once the DELETE lands.
    void removeWidget({ id }).catch(() => {
      notify.error('Could not remove the widget — please try again');
    });
  };

  React.useEffect(() => {
    try {
      if (activePage) {
        window.localStorage.setItem(OPEN_PAGE_STORAGE_KEY, JSON.stringify(activePage));
      } else {
        window.localStorage.removeItem(OPEN_PAGE_STORAGE_KEY);
      }
    } catch {
      // localStorage can throw in private-browsing / quota modes — persistence
      // is a nicety, so a failure just means the open page won't survive a reload.
    }
  }, [activePage]);

  // Search the available pages as the user types (debounced so we don't hit
  // the API on every keystroke). An empty query returns ALL pages, which is
  // what the dropdown lists the moment the Search field is clicked — the
  // field text just filters that list live. When a page is restored from
  // localStorage on refresh, its name seeds the field so the selection is
  // visible immediately (and the X-cancel affordance is present).
  const [search, setSearch] = React.useState(activePage?.name ?? '');
  const debouncedSearch = useDebounce(search, 300);
  const trimmedSearch = debouncedSearch.trim();
  const { data: searchResults = [] } = useSearchDashboardPagesQuery({
    name: trimmedSearch || undefined,
  });
  // Spinner while the typed text is ahead of the debounced fetch — the same
  // "search.length > 0 && search !== debouncedSearch" pattern the Priorities
  // table search field uses.
  const isSearchLoading = search.length > 0 && search !== debouncedSearch;

  const [createPage] = useCreateDashboardPageMutation();
  const [updatePage] = useUpdateDashboardPageMutation();
  const [deletePage] = useDeleteDashboardPageMutation();

  // "+ New": create the page on the backend, then open it. The created page's
  // name is echoed into the search field (not cleared) so the field shows the
  // now-selected page and its X-cancel icon appears, matching the shared
  // SearchField's "has value → clear" affordance.
  const handleCreatePage = async (name: string, description?: string) => {
    try {
      const created = await createPage({ name, description }).unwrap();
      setActivePage(created);
      setManageTarget(created);
      setNewPageOpen(false);
      setSearch(created.name);
      notify.success(`Page “${created.name}” created`);
    } catch {
      notify.error('Could not create the page. Please try again.');
    }
  };

  // 3-dot menu → "Edit page": persist name/description of the managed page
  // (the one the 3-dot menu targets), then keep local state in sync: refresh
  // the open-page view + search echo if that page is currently open, and point
  // the 3-dot menu at the updated record.
  const handleEditPage = async (id: string, name: string, description?: string) => {
    try {
      const updated = await updatePage({ id, name, description }).unwrap();
      setManageTarget(updated);
      if (activePage?.id === updated.id) {
        setActivePage(updated);
        setSearch(updated.name);
      }
      setEditDialogOpen(false);
      notify.success(`Page “${updated.name}” updated`);
    } catch {
      notify.error('Could not update the page. Please try again.');
    }
  };

  // 3-dot menu → "Delete page": remove it from the backend, clear it from the
  // open-page state (fall back to the home dashboard) and the search echo,
  // and drop the persisted copy so a refresh can't resurrect the deleted page.
  const handleDeletePage = async () => {
    if (!manageTarget) return;
    const target = manageTarget;
    try {
      await deletePage({ id: target.id }).unwrap();
      // If the deleted page is the one currently open, fall back to home and
      // clear the search echo; then clear the manage target so the 3-dot menu
      // has nothing to act on anymore.
      if (activePage?.id === target.id) {
        setActivePage(null);
        setSearch('');
      }
      setManageTarget(null);
      setDeleteDialogOpen(false);
      notify.success(`Page “${target.name}” deleted`);
    } catch {
      notify.error('Could not delete the page. Please try again.');
    }
  };

  const closeMenu = () => setMenuAnchorEl(null);

  // Search match picked → open that page AND echo its name into the field so
  // the selection is visible (and the X-cancel icon shows). The dropdown
  // closes (handled in the toolbar); typing/X-clear just re-filters.
  const handleSelectPage = (page: IUserDashboard) => {
    setActivePage(page);
    setManageTarget(page);
    setSearch(page.name);
  };

  const isHome = activePage === null;

  const clientData = [
    { label: 'Knauf Metal Produ...', value: 25 },
    { label: 'Sydney Harbour Fe...', value: 22 },
    { label: 'Occare', value: 20 },
    { label: 'Housing Australia', value: 18 },
    { label: 'SG Fleet Australia...', value: 15 },
    { label: 'Vinta Investment...', value: 12 },
    { label: 'Rondo Building Se...', value: 10 },
    { label: 'Aurora Healthcare...', value: 8 },
    { label: 'Envest Pty Ltd', value: 6 },
    { label: 'Loscam Australia P...', value: 5 },
    { label: 'IsAlbi Pty Ltd', value: 3 },
  ];

  const resourceData = [
    { label: 'Zakaria, Maria', value: 40 },
    { label: 'Mardie, Ankit', value: 35 },
    { label: 'Bruce, Robert', value: 30 },
    { label: 'Borela, James', value: 25 },
    { label: 'Bukash, Shafraz', value: 20 },
    { label: 'Thumma, Vinesh', value: 18 },
    { label: 'Akimov, Pavel', value: 15 },
    { label: 'Celton, Jacques', value: 12 },
    { label: 'Kasulevicius, Vic...', value: 10 },
    { label: 'Luthra, Aseem', value: 8 },
    { label: 'Sharma, Vijay', value: 6 },
  ];

  const statusData = [
    { label: 'On Hold', value: 8 },
    { label: 'Scheduled', value: 5 },
    { label: 'Waitin...', value: 15 },
    { label: 'Develop...', value: 12 },
    { label: 'Waitin...', value: 10 },
    { label: 'Escalate', value: 6 },
    { label: 'Waitin...', value: 4 },
  ];

  // Config-driven cards for the saved widgets: each card's body is chosen from
  // the widget's stored viz config (donut/pie → total circle + legend,
  // bar/column/line/area → horizontal bars), its column width from the
  // 1–4 "Size" preset, and a "Total:" line appears when the widget reports
  // totals. Rendered after the demo rows on the home dashboard, and as the
  // page's sole content on named pages.
  const renderSavedWidgets = () =>
    widgets.length === 0 ? null : (
      // Flow grid: cards pack left-to-right by their "Size" span and wrap to a
      // new row when they don't fit the remaining space — the exact behavior
      // the MUI flex GridItem row couldn't reproduce reliably.
      <Box className={classes.widgetFlowGrid}>
        {widgets.map((widget) => {
          // "Total:" only shows alongside a real chart body — a card that
          // falls back to "No data to display" (no viz picked / empty config)
          // has no total, matching the reference.
          const family = vizFamily(widget.config);
          const span = widgetColSpan(widget.config.size) * 3; // 12-col grid
          return (
            <Box key={widget.id} sx={{ gridColumn: `span ${span} / auto` }}>
              <WidgetCard
                title={widget.title}
                total={family && widget.config.showTotals ? widgetDemo(widget).total : undefined}
                onEdit={() => handleEditWidget(widget.id)}
                onMove={() => handleMoveWidget(widget.id)}
                onRemove={() => handleRemoveWidget(widget.id)}
              >
                <DynamicWidgetBody widget={widget} />
              </WidgetCard>
            </Box>
          );
        })}
      </Box>
    );

  return (
    <Box className={classes.container}>
      {/* “+ New” + “Search…” strip, rendered above the page header */}
      <PageToolbar
        onNew={() => setNewPageOpen(true)}
        search={search}
        onSearchChange={setSearch}
        results={searchResults}
        onSelect={handleSelectPage}
        isLoading={isSearchLoading}
      />

      <PageHeader
        title={isHome ? 'Service Technician (FO Team)' : activePage?.name}
        description={
          isHome || !activePage?.description ? undefined : plainDescription(activePage.description)
        }
        className={classes.pageHeader}
      />

      <PageDialog
        open={newPageOpen}
        onClose={() => setNewPageOpen(false)}
        onCreate={handleCreatePage}
        onEdit={handleEditPage}
      />

      <PageDialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        page={manageTarget}
        onCreate={handleCreatePage}
        onEdit={handleEditPage}
      />

      <ConfigDeleteDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeletePage}
        entityName='page'
        itemName={manageTarget?.name}
      />

      <WidgetSettingsDialog
        open={widgetDialogOpen}
        onClose={() => setWidgetDialogOpen(false)}
        onSave={handleSaveWidget}
        widgets={widgets}
        initialConfig={editingWidget?.config}
      />

      <MoveWidgetDialog
        open={moveDialogOpen}
        onClose={() => setMoveDialogOpen(false)}
        widget={moveWidget}
        pages={allPages}
        onMove={handleConfirmMove}
      />

      {/* “+ Add Widget” + 3-dot page-actions strip, rendered directly below
          the page header on every dashboard view (home and named pages). */}
      <Box className={classes.dashboardHeader}>
        <Box />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <DSButton
            size='small'
            variant='contained'
            startIcon={<AddIcon />}
            sx={{
              textTransform: 'none',
              bgcolor: '#2563eb',
              '&:hover': { bgcolor: '#2563eb' },
              borderRadius: '6px',
            }}
            onClick={handleNewWidget}
          >
            Add Widget
          </DSButton>

          {/* 3-dot vertical menu: Edit / Delete the most recently opened
              named page (`manageTarget`). The button is always visible; its
              items are a disabled hint until a page has been opened. */}
          <Tooltip
            title={manageTarget ? 'Page actions' : 'Open a named page to manage it'}
            placement='top'
          >
            <span>
              <IconButton
                size='small'
                aria-label='Page actions'
                onClick={(e) => setMenuAnchorEl(e.currentTarget)}
                sx={{
                  color: manageTarget ? '#64748b' : '#94a3b8',
                  '&:hover': { backgroundColor: '#f1f5f9' },
                  borderRadius: 1,
                }}
              >
                <MoreVert fontSize='small' />
              </IconButton>
            </span>
          </Tooltip>
          <Menu
            anchorEl={menuAnchorEl}
            open={Boolean(menuAnchorEl)}
            onClose={closeMenu}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          >
            {manageTarget ? (
              <>
                <MenuItem
                  onClick={() => {
                    closeMenu();
                    setEditDialogOpen(true);
                  }}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}
                >
                  <EditIcon sx={{ fontSize: '1.05rem', color: '#64748b' }} />
                  <DSTypography text={`Edit “${manageTarget.name}”`} variant='body2' />
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    closeMenu();
                    setDeleteDialogOpen(true);
                  }}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.25,
                    color: '#dc2626',
                  }}
                >
                  <DeleteIcon sx={{ fontSize: '1.05rem', color: '#dc2626' }} />
                  <DSTypography
                    text={`Delete “${manageTarget.name}”`}
                    variant='body2'
                    sx={{ color: '#dc2626' }}
                  />
                </MenuItem>
              </>
            ) : (
              <MenuItem disabled sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
                Open a named page to manage it
              </MenuItem>
            )}
          </Menu>
        </Box>
      </Box>

      {isHome ? (
        <>
          {/* Row 1: 4 stat/empty widgets */}
          <Grid className={classes.widgetGrid}>
            <MUIGrid container spacing={3}>
              <GridItem xs={12} sm={6} md={3}>
                <WidgetCard title='Unassigned Open Tickets'>
                  <EmptyWidget />
                </WidgetCard>
              </GridItem>
              <GridItem xs={12} sm={6} md={3}>
                <WidgetCard title='F&O - Client replied ticket'>
                  <EmptyWidget />
                </WidgetCard>
              </GridItem>
              <GridItem xs={12} sm={6} md={3}>
                <WidgetCard title='Total F&O Tickets excluding...' total={24}>
                  <StatCircleWithLabel value={24} label='Medium - P3' />
                </WidgetCard>
              </GridItem>
              <GridItem xs={12} sm={6} md={3}>
                <WidgetCard title='Team Open Tickets by Pri...' total={68}>
                  <StatCircleWithLabel value={68} label='Medium - P3' />
                </WidgetCard>
              </GridItem>
            </MUIGrid>
          </Grid>

          {/* Row 2: 2 widgets */}
          <Grid className={classes.widgetGrid}>
            <MUIGrid container spacing={3}>
              <GridItem xs={12} md={4}>
                <WidgetCard title='My Open Tickets by Priority' total={3}>
                  <StatCircleWithLabel value={3} label='Medium - P3' />
                </WidgetCard>
              </GridItem>
              <GridItem xs={12} md={8}>
                <WidgetCard title='FO Team Open Tickets by client' total={68}>
                  <HorizontalBarChart data={clientData} />
                </WidgetCard>
              </GridItem>
            </MUIGrid>
          </Grid>

          {/* Row 3: 3 widgets */}
          <Grid className={classes.widgetGrid}>
            <MUIGrid container spacing={3}>
              <GridItem xs={12} md={4}>
                <WidgetCard title='FO Team Open Tickets by resource' total={68}>
                  <HorizontalBarChart data={resourceData} />
                </WidgetCard>
              </GridItem>
              <GridItem xs={12} md={4}>
                <WidgetCard title='Open Tickets by Status' total={68}>
                  <HorizontalBarChart data={statusData} />
                </WidgetCard>
              </GridItem>
              <GridItem xs={12} md={4}>
                <WidgetCard title='Created Today'>
                  <EmptyWidget />
                </WidgetCard>
              </GridItem>
            </MUIGrid>
          </Grid>

          {/* Saved custom widgets (from the "+ Add Widget" dialog): each card
              renders its stored viz config after the demo rows. */}
          {renderSavedWidgets()}
        </>
      ) : widgets.length > 0 ? (
        // Named page with saved widgets: its own config-driven card grid
        // (same renderer as home, scoped to this page's widgets).
        renderSavedWidgets()
      ) : (
        <Box className={classes.newTabPage}>
          <EmptyWidget />
          <DSTypography text={activePage?.name} className={classes.newTabPageTitle} />
          {activePage?.description && (
            <DSTypography
              text={plainDescription(activePage.description)}
              variant='body2'
              align='center'
              sx={{ maxWidth: 480 }}
            />
          )}
        </Box>
      )}
    </Box>
  );
};

export default Dashboard;
