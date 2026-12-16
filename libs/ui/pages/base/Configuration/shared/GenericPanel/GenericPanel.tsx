import React, {
  ReactNode,
  useEffect,
  useMemo,
  useState,
  useCallback,
  memo,
  forwardRef,
  useImperativeHandle,
} from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Tooltip,
  TextField,
  DataTable,
  Column,
  Chip,
  Loader,
  Alert,
} from '@serviceops/component';
import {
  alpha,
  FormControlLabel,
  Switch,
  Radio,
  FormControl,
  FormGroup,
  Checkbox,
  Collapse,
  IconButton,
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import dayjs from 'dayjs';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ClearIcon from '@mui/icons-material/Clear';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { ConfigFormDialog, ConfigDeleteDialog } from '@serviceops/configdialogs';
import { useStyles } from './styles';
import { GenericAccordion } from '../GenericAccordion/GenericAccordion';
import { useDebounce, useFieldError, useNotification } from '@serviceops/hooks';
import { TicketTypeSearchField } from './components/TicketTypeSearchField/TicketTypeSearchField';
import { WorkLocationSearchField } from './components/WorkLocationSearchField/WorkLocationSearchField';
import { ServiceLineSearchField } from './components/ServiceLineSearchField/ServiceLineSearchField';
import { ApplicationSearchField } from './components/ApplicationSearchField/ApplicationSearchField';
import { QueueSearchField } from './components/QueueSearchField/QueueSearchField';
import { ConsultantSearchField } from './components/ConsultantSearchField/ConsultantSearchField';
import { UserSearchField } from './components/UserSearchField/UserSearchField';
import { ConsultantRoleSearchField } from './components/ConsultantRoleSearchField/ConsultantRoleSearchField';
import { UserWorkLocationSearchField } from './components/UserWorkLocationSearchField/UserWorkLocationSearchField';
import { WorkingCalendarSearchField } from './components/WorkingCalendarSearchField/WorkingCalendarSearchField';
import { HolidayCalendarSearchField } from './components/HolidayCalendarSearchField/HolidayCalendarSearchField';
import { WorkingDayTemplateSearchField } from './components/WorkingDayTemplateSearchField/WorkingDayTemplateSearchField';
import { OptionsSearchField } from './components/OptionsSearchField/OptionsSearchField';
import { ClientSearchField } from './components/ClientSearchField/ClientSearchField';
import { SearchField } from '../SearchField';
import { DatePickerField } from './components/DatePickerField/DatePickerField';
import { YearPickerField } from './components/YearPickerField/YearPickerField';
import { TimePickerField } from './components/TimePickerField/TimePickerField';
import { DurationPickerField } from './components/DurationPickerField/DurationPickerField';
import { DateTimePickerField } from './components/DateTimePickerField/DateTimePickerField';
import { RichTextEditor, parseRichText, serializeRichText } from '../RichTextEditor';

export interface TableField {
  name: string;
  label: string;
  required?: boolean;
  bold?: boolean;
  minWidth?: number;
  defaultValue?: string | number | boolean;
  sx?: import('@mui/system').SxProps<import('@mui/material').Theme>;
  type?:
    | 'text'
    | 'date'
    | 'year'
    | 'datetime'
    | 'time'
    | 'duration'
    | 'number'
    | 'toggle'
    | 'activationToggle'
    | 'ticketTypeSearch'
    | 'workLocationSearch'
    | 'serviceLineSearch'
    | 'applicationSearch'
    | 'queueSearch'
    | 'consultantSearch'
    | 'userSearch'
    | 'consultantRoleSearch'
    | 'clientSearch'
    | 'userWorkLocationSearch'
    | 'workingCalendarSearch'
    | 'holidayCalendarSearch'
    | 'workingDayTemplateSearch'
    | 'optionsSearch'
    | 'richText'
    | 'color'
    | 'ticketTypesActivation'
    | 'dayWorkingTimes'
    | 'computedSum';
  /** For activationToggle - description shown when the toggle is ON */
  activationDescriptionActive?: string;
  /** For activationToggle - description shown when the toggle is OFF */
  activationDescriptionInactive?: string;
  /** For activationToggle - accent color used for the row border/background */
  activationAccent?: string;
  /** For text field - enable multiline textarea */
  multiline?: boolean;
  /** For multiline text field - minimum number of rows */
  minRows?: number;
  /** For workLocationSearch type - fields to auto-fill when location is selected */
  autoFillFields?: {
    city?: string;
    state?: string;
    country?: string;
    timezone?: string;
  };
  /** For dayWorkingTimes - the weekday key this field represents (e.g. 'monday') */
  day?: string;
  /** For optionsSearch - which field on the table's own rows to source the
   * dropdown options from (defaults to 'name'). Values are deduplicated.
   * Ignored when `staticOptions` is set. */
  optionsSourceField?: string;
  /** For consultantRoleSearch - which field on the same form holds the
   * currently selected Application, used to scope the role options
   * (defaults to 'application'). */
  applicationField?: string;
  /** For clientSearch - which sibling field on the same form holds the
   * currently selected client's id, kept in sync automatically when a client
   * is picked (defaults to 'clientId'). */
  clientIdField?: string;
  /** For userWorkLocationSearch - sibling field names to auto-fill with the
   * selected work location's defaults (still editable afterwards). */
  workLocationAutoFillFields?: {
    workingCalendar?: string;
    holidayCalendar?: string;
  };
  /** For workingCalendarSearch - sibling field name to auto-fill with the
   * selected working calendar's Holiday Calendar default (still editable
   * afterwards). */
  workingCalendarAutoFillFields?: {
    holidayCalendar?: string;
  };
  /** For optionsSearch - a fixed list of choices (e.g. ['Weekly', 'Biweekly',
   * 'Monthly']) to search/select from, instead of sourcing options from the
   * table's own rows. */
  staticOptions?: string[];
  /** For computedSum - names of sibling form fields whose numeric values are
   * added together for this field's (read-only) displayed value. Nothing is
   * written back to `form` for this field, so it is never persisted on save. */
  sumFields?: string[];
  /** Renders the field as a disabled, non-editable display instead of its
   * normal interactive control. Unlike computedSum, the value IS written
   * back to `form` (typically via `deriveFromDate`) so it's still saved. */
  readOnly?: boolean;
  /** Auto-derives this field's value from the sibling 'date' field whenever
   * it changes: 'year' -> the date's calendar year, 'weekday' -> the date's
   * full weekday name (e.g. 'Monday'), matching optionsSearch day options. */
  deriveFromDate?: 'year' | 'weekday';
}

export interface TableConfig {
  title: string;
  subtitle: string;
  accent: string;
  icon: ReactNode;
  entity: string;
  /** Override the "Add …" dialog heading (defaults to `Add ${entity}`) */
  newTitle?: string;
  /** Optional DOM id used as accordion anchor for sidebar navigation */
  accordionId?: string;
  fields: TableField[];
}

interface PanelHeaderProps {
  icon: React.ReactNode;
  title: string;
  accent: string;
}

export const PanelHeader = memo(({ icon, title, accent }: PanelHeaderProps) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
      px: 2,
      py: 1.25,
      bgcolor: alpha(accent, 0.08),
    }}
  >
    <Box sx={{ color: accent, display: 'flex', alignItems: 'center', fontSize: '1.1rem' }}>
      {icon}
    </Box>
    <Typography sx={{ fontWeight: 700, fontSize: '0.92rem', color: accent }}>{title}</Typography>
  </Box>
));

PanelHeader.displayName = 'PanelHeader';

// ── ActiveChip ─────────────────────────────────────────────────────────────────

export const ActiveChip = memo((v: unknown): React.ReactNode => {
  const on = Boolean(v);
  return (
    <Chip
      label={on ? 'Active' : 'Inactive'}
      size='small'
      sx={{
        height: 20,
        fontSize: '0.68rem',
        fontWeight: 700,
        bgcolor: on ? alpha('#059669', 0.12) : alpha('#9ca3af', 0.12),
        color: on ? '#059669' : '#6b7280',
      }}
    />
  );
});

ActiveChip.displayName = 'ActiveChip';

// ── PanelTable ─────────────────────────────────────────────────────────────────

export const PanelTable = memo(({ children }: { children: React.ReactNode }) => (
  <Paper elevation={0}>{children}</Paper>
));

PanelTable.displayName = 'PanelTable';

// ── PanelToolbar ───────────────────────────────────────────────────────────────

export interface PanelToolbarProps {
  accent: string;
  selectedLabel: string | null;
  onNew: () => void;
  onEdit: () => void;
  onDelete: () => void;
  search: string;
  onSearch: (v: string) => void;
  onClear: () => void;
}

export const PanelToolbar = memo(
  ({ selectedLabel, onNew, onEdit, onDelete, search, onSearch, onClear }: PanelToolbarProps) => {
    const { classes } = useStyles();
    const hasSelection = selectedLabel !== null;

    // Debounce search to prevent excessive filtering
    const [localSearch, setLocalSearch] = useState(search);
    const debouncedSearch = useDebounce(localSearch, 300);

    // Sync debounced value to parent
    useEffect(() => {
      onSearch(debouncedSearch);
    }, [debouncedSearch, onSearch]);

    const isSearchLoading = localSearch.length > 0 && localSearch !== debouncedSearch;

    return (
      <Paper
        variant='outlined'
        sx={{
          borderRadius: 0,
          borderTop: 'none',
          borderBottom: 'none',
          px: 1,
          py: 0.75,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.5,
        }}
      >
        <Box className={classes.toolbarButtons}>
          {!hasSelection ? (
            <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              <Box className={classes.newButtonContainer}>
                <Tooltip title='Add new row'>
                  <Button
                    size='small'
                    variant='contained'
                    startIcon={<AddIcon />}
                    sx={{
                      textTransform: 'none',
                      bgcolor: '#2d5ebb',
                      '&:hover': { bgcolor: '#2d5ebb' },
                    }}
                    onClick={onNew}
                  >
                    New
                  </Button>
                </Tooltip>
              </Box>
              <Box className={classes.searchFieldContainer}>
                <SearchField
                  value={localSearch}
                  onChange={setLocalSearch}
                  isLoading={isSearchLoading}
                  className={classes.tableSearchField}
                />
              </Box>
            </Box>
          ) : (
            <>
              <Button
                size='small'
                variant='contained'
                startIcon={<EditIcon />}
                sx={{
                  textTransform: 'none',
                  bgcolor: '#2d5ebb',
                  '&:hover': { bgcolor: '#2d5ebb' },
                }}
                onClick={onEdit}
              >
                Edit
              </Button>
              <Button
                size='small'
                variant='outlined'
                color='error'
                startIcon={<DeleteIcon />}
                sx={{ textTransform: 'none' }}
                onClick={onDelete}
              >
                Delete
              </Button>
              <Button
                size='small'
                variant='outlined'
                startIcon={<ClearIcon />}
                sx={{
                  textTransform: 'none',
                  borderColor: '#2d5ebb',
                  color: '#2d5ebb',
                  '&:hover': {
                    borderColor: '#2d5ebb',
                    bgcolor: alpha('#2d5ebb', 0.08),
                  },
                }}
                onClick={onClear}
              >
                Clear
              </Button>
            </>
          )}
        </Box>
      </Paper>
    );
  },
);

PanelToolbar.displayName = 'PanelToolbar';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GenericData = Record<string, any>;
type FormData = Record<string, string | boolean | number | undefined | Record<string, boolean>>;

export type GenericPanelVariant = 'standard' | 'plain';

interface GenericPanelProps {
  config: TableConfig;
  data: GenericData[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onSave: (data: any[]) => void;
  customColumns?: Column<Record<string, unknown>>[];
  variant?: GenericPanelVariant;
  defaultExpanded?: boolean;
  isLoading?: boolean;
  loaderMessage?: string;
  enableSuccessMessage?: boolean;
  /** Hide the Cancel/Submit buttons at the bottom of the dialog */
  hideDialogActions?: boolean;
  /** Set to false to hide the New button (for read-only/view-only panels) */
  enableNewButton?: boolean;
  /** Set to false to hide the Edit button */
  enableEditButton?: boolean;
  /** Set to false to hide the Delete button */
  enableDeleteButton?: boolean;
  /** Optional controlled selected row ID */
  selectedRowId?: string | null;
  /** Optional callback when a row is selected (works with selectedRowId) */
  onRowSelect?: (id: string | null) => void;
  /**
   * Set to true to stop row-click selection entirely: clicking a row does
   * not highlight it or drive the Edit/Delete toolbar state. For review
   * queues where decisions happen in-cell, not through a selected row.
   */
  disableRowSelection?: boolean;
  /** Optional callback when New button is clicked */
  onNewClick?: () => void;
  /** Optional callback when Edit button is clicked */
  onEditClick?: () => void;
  /** Optional callback when Delete button is clicked */
  onDeleteClick?: () => void;
  /** Optional ticket type columns for fields of type 'ticketTypesActivation' */
  ticketTypeColumns?: { key: string; label: string }[];
  /**
   * Called when the pencil icon on a 'dayWorkingTimes' field is clicked.
   * `rowId` is a stable id for the row being edited — for a brand-new row
   * (not yet submitted) this is a generated draft id that becomes the row's
   * real id on submit, so child records (e.g. time blocks) can be safely
   * attached to it before the parent row is saved.
   */
  onDayFieldEditClick?: (params: {
    fieldName: string;
    day: string;
    rowId: string;
    label: string;
    setValue: (hours: number) => void;
    /** Updates every 'dayWorkingTimes' field at once, keyed by weekday. */
    setAllValues: (hoursByDay: Record<string, number>) => void;
  }) => void;
  /**
   * Hide the inner panel header banner (the colored icon + title row that
   * sits above the toolbar inside the panel). Use this when the panel is
   * already wrapped in an outer `GenericAccordion` whose title is the
   * source of truth, so the title doesn't render twice.
   */
  hideHeader?: boolean;
  /**
   * Hide the entire New/Edit/Delete/Clear + search toolbar row (both the
   * "nothing selected" and "row selected" states). Use this when those
   * actions are driven from an external toolbar instead (e.g. a shared
   * `GenericToolbar` above the panel) so the buttons aren't rendered twice.
   */
  hideToolbar?: boolean;
  /**
   * `plain` variant only: render the panel as a plain rounded section
   * (accent header band + toolbar + table) WITHOUT the accordion
   * wrapper / expand-collapse chevron — for dashboards that want the
   * panel look as a fixed section.
   */
  plainAsSection?: boolean;
  /**
   * Size the table to its content instead of stretching it to the panel
   * width — columns sit at their declared minWidth and the table scrolls
   * horizontally only when it genuinely overflows. Useful for wide
   * manager-review tables where a full-width stretch leaves big gaps
   * between headers.
   */
  fitContent?: boolean;
  /**
   * Use `table-layout: fixed` for the table: every column keeps its
   * declared minWidth exactly, the panel's leftover width is NEVER spread
   * into gaps between the headers (the default auto layout does that), and
   * one `grow` column (or, when none is flagged, the last column) absorbs
   * ALL the leftover space so the table still fills the panel
   * edge-to-edge. The table only scrolls horizontally when the declared
   * widths genuinely don't fit. Use for manager-review tables that must
   * keep both tight headers AND an edge-to-edge panel.
   */
  fixedLayout?: boolean;
  /**
   * Extra controls (e.g. dropdown filters) rendered in the toolbar between
   * the New button and the search field — only shown in the "nothing
   * selected" state, same slot as the search field sits in.
   */
  toolbarExtra?: React.ReactNode;
  /**
   * Custom action buttons for the "a row is selected" toolbar state, rendered
   * in place of the default Edit / Delete / Clear row. `row` is the selected
   * row (or null). Use this (with a row click) when per-row actions should
   * live in the panel toolbar instead of an inline action column. A "Clear"
   * button is always kept alongside it so the selection can be reset.
   */
  selectedToolbarExtra?: (row: GenericData | null) => React.ReactNode;
  /**
   * Render a leading checkbox column in the table (a select-all header + one
   * checkbox per row, driven by the table's own internal selection state).
   * Opt-in; off by default so existing panels are unaffected.
   */
  selectable?: boolean;
  /**
   * Optional cross-field validator. When provided, the returned message is
   * rendered as an inline error at the bottom of the form and blocks submit
   * (greys the Submit button). Re-evaluates on every form change.
   */
  validate?: (form: FormData, data: GenericData[], editingRow: GenericData | null) => string | null;
  /**
   * Optional field-level validator. Returns an object keyed by field name
   * (e.g. { ticketTypeId: 'Error message', hours: 'Error message' }).
   * Field errors render inline on the specific input with red border + helper text.
   */
  validateFields?: (
    form: FormData,
    data: GenericData[],
    editingRow: GenericData | null,
  ) => Record<string, string> | null;
  /**
   * Optional cross-field validator that returns a single dialog-level
   * message (e.g. "Short Description already exists. Please use a
   * different value."). When the message is non-null it is rendered
   * as a top-of-dialog Alert (no per-field red borders) and the
   * submit button is disabled. Re-evaluates on every form change.
   * Use this when a validation error spans multiple fields and you
   * want a single composite message instead of per-field red borders.
   */
  summaryValidator?: (
    form: FormData,
    data: GenericData[],
    editingRow: GenericData | null,
  ) => string | null;
}

/**
 * Imperative handle for driving the New/Edit/Delete dialogs from an external
 * toolbar (e.g. a shared `GenericToolbar` sitting above a `hideToolbar`
 * panel). Calling these runs GenericPanel's own default open logic as long
 * as the matching `onNewClick`/`onEditClick`/`onDeleteClick` prop isn't set.
 */
export interface GenericPanelHandle {
  openNew: () => void;
  openEdit: () => void;
  openDelete: () => void;
}

const createColumns = (fields: TableField[]): Column<Record<string, unknown>>[] =>
  fields.map((field) => ({
    id: field.name,
    label: field.label,
    minWidth: field.minWidth || 140,
    format: (v: unknown): React.ReactNode => {
      if (field.type === 'toggle') {
        return (
          <Typography
            variant='body2'
            sx={{ fontSize: '0.8rem', color: v ? 'text.primary' : 'text.disabled' }}
          >
            {v ? 'Yes' : 'No'}
          </Typography>
        );
      }
      if (field.type === 'color') {
        const color = String(v || '#2563eb');
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 16,
                height: 16,
                borderRadius: '50%',
                bgcolor: color,
                border: '1px solid',
                borderColor: 'divider',
                flexShrink: 0,
              }}
            />
            <Typography
              variant='body2'
              sx={{ fontSize: '0.78rem', color: 'text.secondary', fontFamily: 'monospace' }}
            >
              {color}
            </Typography>
          </Box>
        );
      }
      return (
        <Typography
          variant='body2'
          sx={{
            fontSize: field.bold ? '0.82rem' : '0.8rem',
            fontWeight: field.bold ? 600 : 400,
            color: v ? 'text.primary' : 'text.disabled',
          }}
        >
          {String(v || '—')}
        </Typography>
      );
    },
  }));

const createEmptyForm = (fields: TableField[]): FormData =>
  fields.reduce((acc, field) => {
    if (field.type === 'computedSum') {
      return acc;
    } else if (field.type === 'toggle' || field.type === 'activationToggle') {
      acc[field.name] = field.defaultValue ?? false;
    } else if (field.type === 'number' || field.type === 'dayWorkingTimes') {
      acc[field.name] = field.defaultValue ?? '';
    } else if (field.type === 'color') {
      acc[field.name] = (field.defaultValue ?? '') as string;
    } else if (field.type === 'ticketTypesActivation') {
      acc[field.name] = {} as Record<string, boolean>;
    } else {
      acc[field.name] = (field.defaultValue ?? '') as string;
    }
    return acc;
  }, {} as FormData);

// ── Common Panel Content ───────────────────────────────────────────────────────

/**
 * Fixed-layout helper: when `fixedLayout` is on, the panel's full width is
 * shared by every column IN PROPORTION to its declared minWidth, so the
 * table fills the panel edge-to-edge and the headers stay evenly packed —
 * no single column hoards the leftover space as one giant empty stretch.
 * Returns the same array when fixed layout is off.
 */
const applyFixedLayoutProportional = (
  columns: Column<GenericData>[],
  fixedLayout: boolean,
): Column<GenericData>[] => {
  if (!fixedLayout || columns.length === 0) return columns;
  const total = columns.reduce((sum, c) => sum + (c.minWidth ?? 100), 0);
  return columns.map((c) => ({
    ...c,
    /* Column's share of the panel width, e.g. 80 of 1600 total -> 5%. */
    width: total > 0 ? `${((c.minWidth ?? 100) / total) * 100}%` : undefined,
  }));
};

interface PanelContentProps {
  config: TableConfig;
  columns: Column<GenericData>[];
  filtered: GenericData[];
  selectedId: string | null;
  search: string;
  /** True while the search input has a value that has not yet been debounced
   *  to `search`. Used to drive the loading spinner inside SearchField. */
  isSearchLoading?: boolean;
  onSearchChange: (v: string) => void;
  onRowClick: (row: GenericData) => void;
  onNewClick: () => void;
  onEditClick: () => void;
  onDeleteClick: () => void;
  onClearClick: () => void;
  enableNewButton?: boolean;
  enableEditButton?: boolean;
  enableDeleteButton?: boolean;
  /** Extra controls (e.g. dropdown filters) rendered between the New button
   * and the search field, only in the "nothing selected" toolbar state. */
  toolbarExtra?: React.ReactNode;
  /** Custom action buttons for the "a row is selected" toolbar state, shown
   * in place of the default Edit / Delete row (Clear is always kept). */
  selectedToolbarExtra?: (row: GenericData | null) => React.ReactNode;
}

const PanelContent = memo(
  ({
    config,
    filtered,
    selectedId,
    search,
    isSearchLoading = false,
    onSearchChange,
    onNewClick,
    onEditClick,
    onDeleteClick,
    onClearClick,
    enableNewButton = true,
    enableEditButton = true,
    enableDeleteButton = true,
    toolbarExtra,
    selectedToolbarExtra,
  }: PanelContentProps) => {
    const { classes } = useStyles();
    const hasSelection = selectedId !== null;
    /* The row the toolbar's custom actions act on. Resolved by id so the
       buttons always reflect the actually-selected row, even if the data
       reshuffled between renders. */
    const selectedRow = filtered.find((r) => r.id === selectedId) ?? null;

    return (
      <Paper
        elevation={0}
        className={classes.actionToolbar}
        sx={{ border: 'none', boxShadow: 'none' }}
      >
        <Box className={classes.toolbarButtons}>
          {!hasSelection ? (
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                justifyContent: 'space-between',
                gap: 1,
                width: '100%',
              }}
            >
              {enableNewButton ? (
                /* Standard CRUD panel: New on the left, extra actions +
                   search pinned to the right (the New button occupies the
                   left slot of the space-between row). */
                <>
                  <Box className={classes.newButtonContainer}>
                    <Tooltip title={`Add a new ${config.entity}`}>
                      <Button
                        size='small'
                        variant='contained'
                        startIcon={<AddIcon />}
                        onClick={onNewClick}
                        sx={{
                          textTransform: 'none',
                          bgcolor: '#2d5ebb',
                          width: '100%',
                          '&:hover': { bgcolor: '#2d5ebb' },
                        }}
                      >
                        New
                      </Button>
                    </Tooltip>
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: { xs: 'column', sm: 'row' },
                      alignItems: { sm: 'center' },
                      gap: 1,
                    }}
                  >
                    {toolbarExtra}
                    <Box className={classes.searchFieldContainer}>
                      <SearchField
                        value={search}
                        onChange={onSearchChange}
                        isLoading={isSearchLoading}
                        className={classes.tableSearchField}
                      />
                    </Box>
                  </Box>
                </>
              ) : (
                /* Read-only panel (New disabled): extra action buttons take
                   the LEFT slot (where New would sit) and the search field
                   is pinned to the right end. */
                <>
                  {toolbarExtra && (
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: { xs: 'column', sm: 'row' },
                        alignItems: { sm: 'center' },
                        gap: 1,
                      }}
                    >
                      {toolbarExtra}
                    </Box>
                  )}
                  <Box
                    sx={{ marginLeft: toolbarExtra ? undefined : 'auto' }}
                    className={classes.searchFieldContainer}
                  >
                    <SearchField
                      value={search}
                      onChange={onSearchChange}
                      isLoading={isSearchLoading}
                      className={classes.tableSearchField}
                    />
                  </Box>
                </>
              )}
            </Box>
          ) : (
            <>
              {selectedToolbarExtra ? (
                /* Custom row actions (e.g. the leave table's Edit / Cancel
                   time-off buttons). Falls back to the default Edit/Delete
                   buttons when no custom slot is supplied. */
                selectedToolbarExtra(selectedRow)
              ) : (
                <>
                  {enableEditButton && (
                    <Button
                      size='small'
                      variant='contained'
                      startIcon={<EditIcon />}
                      onClick={onEditClick}
                      sx={{
                        textTransform: 'none',
                        bgcolor: '#2d5ebb',
                        '&:hover': { bgcolor: '#2d5ebb' },
                      }}
                    >
                      Edit
                    </Button>
                  )}
                  {enableDeleteButton && (
                    <Button
                      size='small'
                      variant='outlined'
                      color='error'
                      startIcon={<DeleteIcon />}
                      onClick={onDeleteClick}
                      sx={{ textTransform: 'none' }}
                    >
                      Delete
                    </Button>
                  )}
                </>
              )}
              {selectedToolbarExtra ? (
                /* The leave table's custom row actions replace the whole
                   toolbar group — no default Clear alongside them. */
                null
              ) : (
                <Button
                  size='small'
                  variant='outlined'
                  startIcon={<ClearIcon />}
                  onClick={onClearClick}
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
            </>
          )}
        </Box>
      </Paper>
    );
  },
);

PanelContent.displayName = 'PanelContent';

// ── Standard Variant (like Approvals section) ─────────────────────────────────

const StandardPanel = memo(
  ({
    config,
    columns,
    filtered,
    selectedId,
    search,
    isSearchLoading,
    onSearchChange,
    onRowClick,
    onNewClick,
    onEditClick,
    onDeleteClick,
    onClearClick,
    enableNewButton = true,
    enableEditButton = true,
    enableDeleteButton = true,
    hideHeader = false,
    hideToolbar = false,
    toolbarExtra,
    selectedToolbarExtra,
    selectable = false,
    fitContent = false,
    fixedLayout = false,
  }: {
    config: TableConfig;
    columns: Column<GenericData>[];
    filtered: GenericData[];
    selectedId: string | null;
    search: string;
    isSearchLoading?: boolean;
    onSearchChange: (v: string) => void;
    onRowClick: (row: GenericData) => void;
    onNewClick: () => void;
    onEditClick: () => void;
    onDeleteClick: () => void;
    onClearClick: () => void;
    enableNewButton?: boolean;
    enableEditButton?: boolean;
    enableDeleteButton?: boolean;
    hideHeader?: boolean;
    hideToolbar?: boolean;
    toolbarExtra?: React.ReactNode;
    selectedToolbarExtra?: (row: GenericData | null) => React.ReactNode;
    /** Render a leading checkbox column in the table (see `GenericPanelProps.selectable`). */
    selectable?: boolean;
    fitContent?: boolean;
    fixedLayout?: boolean;
  }) => {
    return (
      <Box
        sx={{
          mt: 1.5,
          border: '1px solid',
          borderColor: alpha(config.accent, 0.25),
          borderRadius: '10px',
          overflow: 'hidden',
        }}
      >
        {!hideHeader && (
          <PanelHeader icon={config.icon} title={config.title} accent={config.accent} />
        )}

        {!hideToolbar && (
          <PanelContent
            config={config}
            columns={columns}
            filtered={filtered}
            selectedId={selectedId}
            search={search}
            isSearchLoading={isSearchLoading}
            onSearchChange={onSearchChange}
            onRowClick={onRowClick}
            onNewClick={onNewClick}
            onEditClick={onEditClick}
            onDeleteClick={onDeleteClick}
            onClearClick={onClearClick}
            enableNewButton={enableNewButton}
            enableEditButton={enableEditButton}
            enableDeleteButton={enableDeleteButton}
            toolbarExtra={toolbarExtra}
            selectedToolbarExtra={selectedToolbarExtra}
          />
        )}

        <Paper elevation={0} sx={{ borderRadius: 0 }}>
          <DataTable<GenericData>
            columns={applyFixedLayoutProportional(columns, fixedLayout)}
            data={filtered}
            rowKey='id'
            searchable={false}
            initialRowsPerPage={10}
            activeRowKey={selectedId ?? undefined}
            onRowClick={onRowClick}
            selectable={selectable}
            fitContent={fitContent}
            fixedLayout={fixedLayout}
          />
        </Paper>
      </Box>
    );
  },
);
StandardPanel.displayName = 'StandardPanel';

// ── Plain Variant (like ReasonCodes section) ──────────────────────────────────

const PlainPanel = memo(
  ({
    config,
    columns,
    filtered,
    selectedId,
    search,
    isSearchLoading,
    onSearchChange,
    onRowClick,
    onNewClick,
    onEditClick,
    onDeleteClick,
    onClearClick,
    defaultExpanded = true,
    enableNewButton = true,
    enableEditButton = true,
    enableDeleteButton = true,
    hideToolbar = false,
    toolbarExtra,
    selectedToolbarExtra,
    selectable = false,
    plainAsSection = false,
    fitContent = false,
    fixedLayout = false,
  }: {
    config: TableConfig;
    columns: Column<GenericData>[];
    filtered: GenericData[];
    selectedId: string | null;
    search: string;
    isSearchLoading?: boolean;
    onSearchChange: (v: string) => void;
    onRowClick: (row: GenericData) => void;
    onNewClick: () => void;
    onEditClick: () => void;
    onDeleteClick: () => void;
    onClearClick: () => void;
    defaultExpanded?: boolean;
    enableNewButton?: boolean;
    enableEditButton?: boolean;
    enableDeleteButton?: boolean;
    hideToolbar?: boolean;
    toolbarExtra?: React.ReactNode;
    selectedToolbarExtra?: (row: GenericData | null) => React.ReactNode;
    /** Render as a plain rounded section (accent header band + toolbar +
     * table) with NO accordion wrapper — for dashboards that want the
     * panel look without the collapsible chevron. */
    plainAsSection?: boolean;
    /** Render a leading checkbox column in the table (see `GenericPanelProps.selectable`). */
    selectable?: boolean;
    /** Size the table to its content instead of stretching to the panel
     *  width (see `GenericPanelProps.fitContent`). */
    fitContent?: boolean;
    /** Keep every header at its declared width and let one catch-all column
     *  absorb the leftover space (see `GenericPanelProps.fixedLayout`). */
    fixedLayout?: boolean;
  }) => {
    const { classes } = useStyles();

    if (plainAsSection) {
      /* Section mode: same accent box + toolbar + table, but the header is
         a static band (PanelHeader) instead of a collapsible accordion. */
      return (
        <Box
          sx={{
            borderRadius: '10px',
            overflow: 'hidden',
            border: '1px solid',
            borderColor: alpha(config.accent, 0.25),
          }}
        >
          <PanelHeader icon={config.icon} title={config.title} accent={config.accent} />
          {!hideToolbar && (
            <PanelContent
              config={config}
              columns={columns}
              filtered={filtered}
              selectedId={selectedId}
              search={search}
              isSearchLoading={isSearchLoading}
              onSearchChange={onSearchChange}
              onRowClick={onRowClick}
              onNewClick={onNewClick}
              onEditClick={onEditClick}
              onDeleteClick={onDeleteClick}
              onClearClick={onClearClick}
              enableNewButton={enableNewButton}
              enableEditButton={enableEditButton}
              enableDeleteButton={enableDeleteButton}
              toolbarExtra={toolbarExtra}
              selectedToolbarExtra={selectedToolbarExtra}
            />
          )}
          <Paper elevation={0} sx={{ borderRadius: 0 }}>
            <DataTable<GenericData>
              columns={applyFixedLayoutProportional(columns, fixedLayout)}
              data={filtered}
              rowKey='id'
              searchable={false}
              initialRowsPerPage={10}
              activeRowKey={selectedId ?? undefined}
              onRowClick={onRowClick}
              selectable={selectable}
              fitContent={fitContent}
              fixedLayout={fixedLayout}
            />
          </Paper>
        </Box>
      );
    }

    return (
      <GenericAccordion
        id={config.accordionId}
        title={config.title}
        subtitle={config.subtitle}
        icon={config.icon}
        accent={config.accent}
        defaultExpanded={defaultExpanded}
        className={classes.sectionAccordion}
      >
        <Box
          sx={{
            mt: 1.5,
            borderRadius: '10px',
            overflow: 'hidden',
            border: '1px solid',
            borderColor: alpha(config.accent, 0.25),
          }}
        >
          {!hideToolbar && (
            <PanelContent
              config={config}
              columns={columns}
              filtered={filtered}
              selectedId={selectedId}
              search={search}
              isSearchLoading={isSearchLoading}
              onSearchChange={onSearchChange}
              onRowClick={onRowClick}
              onNewClick={onNewClick}
              onEditClick={onEditClick}
              onDeleteClick={onDeleteClick}
              onClearClick={onClearClick}
              enableNewButton={enableNewButton}
              enableEditButton={enableEditButton}
              enableDeleteButton={enableDeleteButton}
              toolbarExtra={toolbarExtra}
              selectedToolbarExtra={selectedToolbarExtra}
            />
          )}

          <Paper elevation={0} sx={{ borderRadius: 0 }}>
            <DataTable<GenericData>
              columns={applyFixedLayoutProportional(columns, fixedLayout)}
              data={filtered}
              rowKey='id'
              searchable={false}
              initialRowsPerPage={10}
              activeRowKey={selectedId ?? undefined}
              onRowClick={onRowClick}
              selectable={selectable}
              fitContent={fitContent}
              fixedLayout={fixedLayout}
            />
          </Paper>
        </Box>
      </GenericAccordion>
    );
  },
);

PlainPanel.displayName = 'PlainPanel';

// ── Main GenericPanel ──────────────────────────────────────────────────────────

export const GenericPanel = forwardRef<GenericPanelHandle, GenericPanelProps>(
  (
    {
      config,
      data,
      onSave,
      customColumns,
      variant = 'standard',
      defaultExpanded = true,
      isLoading = false,
      loaderMessage = 'Loading...',
      enableSuccessMessage = true,
      hideDialogActions = false,
      enableNewButton = true,
      enableEditButton = true,
      enableDeleteButton = true,
      selectedRowId,
      onRowSelect,
      onNewClick,
      onEditClick,
      onDeleteClick,
      ticketTypeColumns,
      hideHeader = false,
      hideToolbar = false,
      plainAsSection = false,
      fitContent = false,
      fixedLayout = false,
      toolbarExtra,
      selectedToolbarExtra,
      selectable = false,
      disableRowSelection = false,
      validate,
      validateFields,
      summaryValidator,
      onDayFieldEditClick,
    }: GenericPanelProps,
    ref,
  ) => {
    const { success, error: showError } = useNotification();
    const reqError = useFieldError();
    const { classes } = useStyles();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [editingRow, setEditingRow] = useState<GenericData | null>(null);
    const [isNewDialog, setIsNewDialog] = useState(false);
    const [search, setSearch] = useState('');
    const [form, setForm] = useState<FormData>(createEmptyForm(config.fields));
    // Stable id for the row being edited in the dialog. For a brand-new row
    // (no id until submit) this is a draft id generated when the dialog opens,
    // which becomes the row's real id on submit — so fields like
    // 'dayWorkingTimes' can attach child records before the row is saved.
    const [draftId, setDraftId] = useState<string>('');
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});
    const [showValidation, setShowValidation] = useState(false);
    const [ticketTypesExpanded, setTicketTypesExpanded] = useState(false);

    // Use controlled selection if provided, otherwise use internal state
    const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
    const isControlled = selectedRowId !== undefined;
    const activeSelection = isControlled ? selectedRowId : internalSelectedId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const activeSetSelection = isControlled
      ? (id: string | null) => onRowSelect?.(id)
      : setInternalSelectedId;

    const selectedRow = useMemo(
      () => data.find((r) => r.id === activeSelection),
      [data, activeSelection],
    );

    // Reset internal selection when data changes (only for uncontrolled mode)
    useEffect(() => {
      if (!isControlled) {
        setInternalSelectedId((prev) => {
          if (prev && !data.find((r) => r.id === prev)) return null;
          return prev;
        });
      }
    }, [data, isControlled]);

    // Initialize form when dialog opens; reset validation state when it closes
    useEffect(() => {
      if (!dialogOpen) {
        setShowValidation(false);
        setFormErrors({});
        return;
      }

      if (editingRow) {
        const values: FormData = {};
        config.fields.forEach((field) => {
          if (field.type === 'toggle' || field.type === 'activationToggle') {
            values[field.name] = Boolean(editingRow[field.name]);
          } else if (field.type === 'number' || field.type === 'dayWorkingTimes') {
            values[field.name] = editingRow[field.name] ?? '';
          } else if (field.type === 'color') {
            values[field.name] = String(editingRow[field.name] || '');
          } else if (field.type === 'ticketTypesActivation') {
            values[field.name] = (editingRow[field.name] ?? {}) as string;
          } else {
            values[field.name] = String(editingRow[field.name] || '');
          }
        });
        setForm(values);
        setDraftId(String(editingRow.id));
      } else {
        setForm(createEmptyForm(config.fields));
        setDraftId(`draft-${Date.now()}`);
      }
      setFormErrors({});
      setShowValidation(false);
    }, [dialogOpen, editingRow, config.fields]);

    const columns = useMemo(
      () => customColumns || createColumns(config.fields),

      [config.fields, customColumns],
    );

    // Options for 'optionsSearch' fields, keyed by field name. When
    // `staticOptions` is given, that fixed list is used as-is (e.g. Weekly/
    // Biweekly/Monthly). Otherwise options are built from the unique values
    // of `optionsSourceField` (default 'name') across the table's own rows,
    // since that list is local to the table being edited rather than a
    // shared/global lookup.
    const optionsSearchOptionsByField = useMemo(() => {
      const map: Record<string, { value: string; label: string }[]> = {};
      config.fields.forEach((f) => {
        if (f.type !== 'optionsSearch') return;
        if (f.staticOptions) {
          map[f.name] = f.staticOptions.map((opt) => ({ value: opt, label: opt }));
          return;
        }
        const sourceField = f.optionsSourceField ?? 'name';
        const seen = new Set<string>();
        const opts: { value: string; label: string }[] = [];
        data.forEach((row) => {
          const v = String(row[sourceField] ?? '').trim();
          if (v && !seen.has(v)) {
            seen.add(v);
            opts.push({ value: v, label: v });
          }
        });
        map[f.name] = opts.sort((a, b) => a.label.localeCompare(b.label));
      });
      return map;
    }, [config.fields, data]);

    // Use debounce for search to prevent excessive filtering
    const debouncedSearch = useDebounce(search, 300);

    // While the user is typing, the typed value (`search`) is ahead of the
    // debounced value used for filtering. We expose this as `isSearchLoading`
    // so the SearchField can show a loading spinner, and swap it for a
    // "Cancel" button once the debounce settles.
    const isSearchLoading = search.length > 0 && search !== debouncedSearch;

    const filtered = useMemo(() => {
      if (!debouncedSearch) return data;
      const lower = debouncedSearch.toLowerCase();
      // Use only the configured searchable fields instead of JSON.stringify
      const searchableKeys = config.fields.map((f) => f.name);
      return data.filter((row) =>
        searchableKeys.some((key) => {
          const val = row[key];
          return val !== null && String(val).toLowerCase().includes(lower);
        }),
      );
    }, [debouncedSearch, data, config.fields]);

    const handleRowClick = useCallback(
      (row: GenericData) => {
        /* Selection (and its row highlight) is disabled for review queues —
           decisions happen in-cell, not through a selected row. */
        if (disableRowSelection) return;
        activeSetSelection(activeSelection === row.id ? null : row.id);
      },
      [activeSelection, activeSetSelection, disableRowSelection],
    );

    const handleNewClick = useCallback(() => {
      // Call external callback if provided
      if (onNewClick) {
        onNewClick();
        return;
      }
      // Default behavior
      setEditingRow(null);
      setForm(createEmptyForm(config.fields));
      setFormErrors({});
      setShowValidation(false);
      setIsNewDialog(true);
      setDialogOpen(true);
    }, [config.fields, onNewClick]);

    const handleEditClick = useCallback(() => {
      // Call external callback if provided
      if (onEditClick) {
        onEditClick();
        return;
      }
      // Default behavior
      if (activeSelection !== null && selectedRow) {
        setEditingRow(selectedRow);
        setIsNewDialog(false);
        setFormErrors({});
        setShowValidation(false);
        setDialogOpen(true);
      }
    }, [activeSelection, selectedRow, onEditClick]);

    const handleDeleteClick = useCallback(() => {
      // Call external callback if provided
      if (onDeleteClick) {
        onDeleteClick();
        return;
      }
      // Default behavior
      if (activeSelection !== null) {
        setDeleteOpen(true);
      }
    }, [activeSelection, onDeleteClick]);

    useImperativeHandle(
      ref,
      () => ({
        openNew: handleNewClick,
        openEdit: handleEditClick,
        openDelete: handleDeleteClick,
      }),
      [handleNewClick, handleEditClick, handleDeleteClick],
    );

    const handleClearClick = useCallback(() => {
      setShowValidation(false);
      setFormErrors({});
      setDialogOpen(false);
      setTimeout(() => {
        setEditingRow(null);
        setIsNewDialog(false);
        activeSetSelection(null);
        setForm(createEmptyForm(config.fields));
      }, 0);
    }, [config.fields, activeSetSelection]);

    // Validate required fields. Returns a map of field name -> error message.
    const validateForm = useCallback((): Record<string, string> => {
      const errors: Record<string, string> = {};
      config.fields.forEach((field) => {
        if (!field.required) return;
        const value = form[field.name];
        const isEmpty =
          value === undefined ||
          value === null ||
          value === '' ||
          (typeof value === 'boolean' && value === false) ||
          (Array.isArray(value) && value.length === 0);
        if (isEmpty) errors[field.name] = 'required';
      });
      return errors;
    }, [config.fields, form]);

    // Field-level validation errors (e.g. duplicate-row detection). Returns an object
    // keyed by field name, e.g. { ticketTypeId: 'Error message', hours: 'Error message' }.
    // Field errors render inline on the specific input with red border + helper text.
    const fieldErrors = useMemo(
      () => (validateFields ? validateFields(form, data, editingRow) : null),
      [validateFields, form, data, editingRow],
    );

    // Dialog-level (summary) validation error. Returns a single composite
    // message rendered as a top-of-dialog Alert with no per-field red borders.
    // Used for cross-field checks (e.g. duplicate detection across multiple
    // fields) where one consolidated message reads better than per-field errors.
    const summaryMessage = useMemo(
      () => (summaryValidator ? summaryValidator(form, data, editingRow) : null),
      [summaryValidator, form, data, editingRow],
    );

    // Surface cross-field errors (e.g. duplicates) the moment they appear, so the
    // Alert and per-field red helper text become visible without requiring the
    // user to click Submit first. Submit is also blocked by `formIsInvalid`.
    useEffect(() => {
      if (fieldErrors) {
        setShowValidation(true);
      }
    }, [fieldErrors]);

    const handleSubmit = useCallback(async () => {
      // For editing: check if anything actually changed
      // For new: treat the form as having values if any field is filled
      const hasAnyValue = Object.values(form).some(
        (v) =>
          v !== undefined &&
          v !== '' &&
          v !== false &&
          v !== null &&
          (Array.isArray(v) ? v.length > 0 : true),
      );
      const hasChanges = editingRow
        ? config.fields.some((field) => {
            const original = editingRow[field.name];
            const current = form[field.name];
            return original !== current;
          })
        : hasAnyValue;

      // Always run required-field validation when the user attempts to submit.
      // This prevents bypassing validation by submitting a completely empty new form.
      const errors = validateForm();
      const hasRequiredErrors = Object.keys(errors).length > 0;

      if (hasRequiredErrors) {
        setFormErrors(errors);
        setShowValidation(true);
        return;
      }

      // Keep old validate prop check for backward compatibility, but don't show a toast since
      // field-level errors (validateFields) will already show inline. The formIsInvalid check handles blocking.
      if (validate) {
        const dupErr = validate(form, data, editingRow);
        if (dupErr) {
          return;
        }
      }

      // Also check field-level validation errors (returned as object)
      if (fieldErrors) {
        return;
      }

      // No required errors, but nothing to save (e.g. user opened a row, made no
      // changes, and clicked Submit) — close silently.
      if (!hasChanges) {
        setShowValidation(false);
        setFormErrors({});
        setDialogOpen(false);
        setTimeout(() => {
          setEditingRow(null);
          activeSetSelection(null);
          setIsNewDialog(false);
          setForm(createEmptyForm(config.fields));
        }, 0);
        return;
      }

      const newId = draftId || `${Date.now()}`;
      const updated = editingRow
        ? data.map((r) => (r.id === editingRow.id ? { ...editingRow, ...form } : r))
        : [...data, { id: newId, ...form }];

      try {
        await Promise.resolve(onSave(updated));
        if (enableSuccessMessage) {
          const message = editingRow
            ? `${config.title} updated successfully`
            : `${config.title} added successfully`;
          success(message);
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Failed to save. Please try again.';
        showError(errorMessage);
      } finally {
        setShowValidation(false);
        setFormErrors({});
        setDialogOpen(false);
        setTimeout(() => {
          setEditingRow(null);
          activeSetSelection(null);
          setIsNewDialog(false);
          setForm(createEmptyForm(config.fields));
        }, 0);
      }
    }, [
      editingRow,
      data,
      form,
      onSave,
      config.fields,
      config.title,
      enableSuccessMessage,
      success,
      showError,
      activeSetSelection,
      validate,
      fieldErrors,
      validateForm,
      draftId,
    ]);

    const handleDelete = useCallback(async () => {
      try {
        await Promise.resolve(onSave(data.filter((r) => r.id !== activeSelection)));
        if (enableSuccessMessage) {
          success(`${config.title} deleted successfully`);
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Failed to delete. Please try again.';
        showError(errorMessage);
      } finally {
        setDeleteOpen(false);
        setTimeout(() => {
          activeSetSelection(null);
          setEditingRow(null);
        }, 0);
      }
    }, [
      activeSelection,
      data,
      onSave,
      config.title,
      enableSuccessMessage,
      success,
      showError,
      activeSetSelection,
    ]);

    const panelProps = useMemo(
      () => ({
        config,
        columns: columns as Column<GenericData>[],
        filtered: filtered as GenericData[],
        selectedId: activeSelection,
        search,
        isSearchLoading,
        onSearchChange: setSearch,
        onRowClick: handleRowClick,
        onNewClick: handleNewClick,
        onEditClick: handleEditClick,
        onDeleteClick: handleDeleteClick,
        onClearClick: handleClearClick,
        defaultExpanded,
        enableNewButton,
        enableEditButton,
        enableDeleteButton,
        hideHeader,
        hideToolbar,
        plainAsSection,
        fitContent,
        fixedLayout,
        toolbarExtra,
        selectedToolbarExtra,
        selectable,
      }),
      [
        config,
        columns,
        filtered,
        activeSelection,
        search,
        isSearchLoading,
        handleRowClick,
        handleNewClick,
        handleEditClick,
        handleDeleteClick,
        handleClearClick,
        defaultExpanded,
        enableNewButton,
        enableEditButton,
        enableDeleteButton,
        toolbarExtra,
        hideHeader,
        hideToolbar,
        plainAsSection,
        fitContent,
        fixedLayout,
        selectable,
      ],
    );

    // Memoized dialog close handler
    const handleDialogClose = useCallback(() => {
      setShowValidation(false);
      setFormErrors({});
      setDialogOpen(false);
      setTimeout(() => {
        setEditingRow(null);
        setIsNewDialog(false);
        activeSetSelection(null);
        setForm(createEmptyForm(config.fields));
      }, 0);
    }, [config.fields, activeSetSelection]);

    // Memoized toggle change handler
    const handleToggleChange = useCallback((fieldName: string, checked: boolean) => {
      setForm((prev) => ({ ...prev, [fieldName]: checked }));
    }, []);

    // Memoized text field change handler
    const handleTextFieldChange = useCallback(
      (fieldName: string, value: string | Record<string, unknown>) => {
        setForm((prev) => ({ ...prev, [fieldName]: value as string }));
        if (showValidation) {
          setFormErrors((prev) => {
            if (!prev[fieldName]) return prev;
            const next = { ...prev };
            delete next[fieldName];
            return next;
          });
        }
      },
      [showValidation],
    );

    // Keep any `deriveFromDate` fields (e.g. Calendar Year, Day) in sync with
    // the form's 'date' field, so they stay correct even if the date is
    // changed after an initial value was already derived.
    const dateFieldName = useMemo(
      () => config.fields.find((f) => f.type === 'date')?.name,
      [config.fields],
    );
    const dateFieldValue = dateFieldName ? form[dateFieldName] : undefined;
    useEffect(() => {
      if (!dateFieldName) return;
      const raw = form[dateFieldName];
      const parsed = raw ? dayjs(raw as string) : null;
      if (!parsed || !parsed.isValid()) return;

      const updates: Partial<FormData> = {};
      config.fields.forEach((field) => {
        if (!field.deriveFromDate) return;
        const derived =
          field.deriveFromDate === 'year' ? parsed.format('YYYY') : parsed.format('dddd');
        if (form[field.name] !== derived) {
          updates[field.name] = derived;
        }
      });

      if (Object.keys(updates).length > 0) {
        setForm((prev) => ({ ...prev, ...updates }));
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dateFieldName, dateFieldValue, config.fields]);

    // Merge form errors: required-field errors take precedence unless a field-level error exists.
    const mergedFormErrors = useMemo(() => {
      const base = { ...formErrors };
      if (fieldErrors) {
        Object.keys(fieldErrors).forEach((key) => {
          base[key] = fieldErrors[key];
        });
      }
      return base;
    }, [formErrors, fieldErrors]);

    // Only block submit on cross-field validation errors (e.g. duplicates). Required-field
    // validation is intentionally NOT used to disable the button — the user must be able
    // to click Submit and see the "Required" error hook on missing fields.
    const formIsInvalid = useMemo(
      () => !!fieldErrors || !!summaryMessage,
      [fieldErrors, summaryMessage],
    );

    return (
      <>
        {isLoading ? (
          <Loader text={loaderMessage} />
        ) : variant === 'plain' ? (
          <PlainPanel {...panelProps} />
        ) : (
          <StandardPanel {...panelProps} />
        )}

        <ConfigFormDialog
          open={dialogOpen}
          onClose={handleDialogClose}
          onSubmit={handleSubmit}
          isEdit={!isNewDialog}
          icon={config.icon}
          accent={config.accent}
          title={config.entity}
          newTitle={config.newTitle}
          subtitle={config.subtitle}
          submitDisabled={formIsInvalid}
          submitLabel={editingRow ? 'Save' : 'Submit'}
          hideActions={hideDialogActions}
          maxWidth='sm'
        >
          <LocalizationProvider>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {summaryMessage && (
                <Alert severity='error' variant='outlined' sx={{ alignItems: 'center' }}>
                  {summaryMessage}
                </Alert>
              )}
              {showValidation && fieldErrors && (
                <Alert severity='error' variant='outlined' sx={{ alignItems: 'center' }}>
                  {Object.values(fieldErrors)[0]}
                </Alert>
              )}
              {config.fields.map((field) => {
                if (field.readOnly) {
                  return (
                    <TextField
                      key={field.name}
                      label={field.label}
                      value={(form[field.name] ?? '') as string}
                      required={field.required}
                      size='small'
                      fullWidth
                      disabled
                    />
                  );
                }
                if (field.type === 'toggle') {
                  return (
                    <FormControlLabel
                      key={field.name}
                      control={
                        <Switch
                          checked={form[field.name] === 'true' || form[field.name] === true}
                          onChange={(e) => handleToggleChange(field.name, e.target.checked)}
                        />
                      }
                      label={<Typography sx={{ fontSize: '0.85rem' }}>{field.label}</Typography>}
                    />
                  );
                }
                if (field.type === 'activationToggle') {
                  const checked = form[field.name] === 'true' || form[field.name] === true;
                  const accent = field.activationAccent ?? '#0369a1';
                  return (
                    <Box
                      key={field.name}
                      className={classes.dialogActivationRow}
                      sx={{
                        borderColor: checked ? alpha(accent, 0.3) : 'divider',
                        bgcolor: checked ? alpha(accent, 0.04) : 'transparent',
                      }}
                    >
                      <Box>
                        <Typography variant='body2' color='#0369a1' fontWeight={600}>
                          {field.label}
                        </Typography>
                        <Typography
                          variant='caption'
                          color='#2687bb'
                          className={classes.dialogActivationDescription}
                        >
                          {checked
                            ? (field.activationDescriptionActive ??
                              'This row is active and available to users')
                            : (field.activationDescriptionInactive ??
                              'This row is inactive and hidden from users')}
                        </Typography>
                      </Box>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={checked}
                            onChange={(e) => handleToggleChange(field.name, e.target.checked)}
                            color='success'
                          />
                        }
                        label={
                          <Typography
                            variant='body2'
                            fontWeight={700}
                            className={classes.dialogActivationLabel}
                            sx={{ color: checked ? 'success.main' : 'text.secondary' }}
                          >
                            {checked ? 'Active' : 'Inactive'}
                          </Typography>
                        }
                        className={classes.dialogActivationFormControl}
                      />
                    </Box>
                  );
                }
                if (field.type === 'ticketTypeSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <TicketTypeSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      onSelect={(option) => {
                        setForm((prev) => ({ ...prev, ticketTypeName: option.name }));
                      }}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'workLocationSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <WorkLocationSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      onLocationSelect={
                        field.autoFillFields
                          ? (location) => {
                              if (field.autoFillFields?.city) {
                                setForm((prev) => ({
                                  ...prev,
                                  [field.autoFillFields!.city!]: location.city,
                                }));
                              }
                              if (field.autoFillFields?.state) {
                                setForm((prev) => ({
                                  ...prev,
                                  [field.autoFillFields!.state!]: location.state,
                                }));
                              }
                              if (field.autoFillFields?.country) {
                                setForm((prev) => ({
                                  ...prev,
                                  [field.autoFillFields!.country!]: location.country,
                                }));
                              }
                              if (field.autoFillFields?.timezone) {
                                setForm((prev) => ({
                                  ...prev,
                                  [field.autoFillFields!.timezone!]: location.timezone,
                                }));
                              }
                            }
                          : undefined
                      }
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'serviceLineSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <ServiceLineSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'applicationSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <ApplicationSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'queueSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <QueueSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'consultantSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <ConsultantSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value as string)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'userSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <UserSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'consultantRoleSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  const applicationValue = String(
                    form[field.applicationField ?? 'application'] ?? '',
                  );
                  return (
                    <ConsultantRoleSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      applicationValue={applicationValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'clientSearch') {
                  const clientNameValue = (form[field.name] ?? '') as string;
                  const clientIdFieldName = field.clientIdField ?? 'clientId';
                  const clientIdValue = String(form[clientIdFieldName] ?? '');
                  return (
                    <ClientSearchField
                      key={field.name}
                      label={field.label}
                      value={clientNameValue}
                      clientIdValue={clientIdValue}
                      onChange={(nextName, nextId) => {
                        handleTextFieldChange(field.name, nextName);
                        handleTextFieldChange(clientIdFieldName, nextId ?? '');
                      }}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'userWorkLocationSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <UserWorkLocationSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      onLocationSelect={
                        field.workLocationAutoFillFields
                          ? (defaults) => {
                              const autoFill = field.workLocationAutoFillFields!;
                              if (autoFill.workingCalendar) {
                                setForm((prev) => ({
                                  ...prev,
                                  [autoFill.workingCalendar!]: defaults.workingCalendar,
                                }));
                              }
                              if (autoFill.holidayCalendar) {
                                setForm((prev) => ({
                                  ...prev,
                                  [autoFill.holidayCalendar!]: defaults.holidayCalendar,
                                }));
                              }
                            }
                          : undefined
                      }
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'workingCalendarSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <WorkingCalendarSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      onCalendarSelect={
                        field.workingCalendarAutoFillFields
                          ? (defaults) => {
                              const autoFill = field.workingCalendarAutoFillFields!;
                              if (autoFill.holidayCalendar) {
                                setForm((prev) => ({
                                  ...prev,
                                  [autoFill.holidayCalendar!]: defaults.holidayCalendar,
                                }));
                              }
                            }
                          : undefined
                      }
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'holidayCalendarSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <HolidayCalendarSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'workingDayTemplateSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <WorkingDayTemplateSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'optionsSearch') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <OptionsSearchField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      options={optionsSearchOptionsByField[field.name] ?? []}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'date') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <DatePickerField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'year') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <YearPickerField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'datetime') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <DateTimePickerField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'time') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <TimePickerField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    />
                  );
                }
                if (field.type === 'duration') {
                  const currentValue = (form[field.name] ?? '') as string;
                  return (
                    <DurationPickerField
                      key={field.name}
                      label={field.label}
                      value={currentValue}
                      onChange={(value) => handleTextFieldChange(field.name, value)}
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                      sx={field.sx}
                    />
                  );
                }
                if (field.type === 'color') {
                  const currentValue = String(form[field.name] ?? '');
                  const isValidHex = /^#[0-9A-Fa-f]{6}$/.test(currentValue);
                  const safeValue = isValidHex ? currentValue : '#2563eb';
                  return (
                    <TextField
                      key={field.name}
                      label={field.label}
                      size='small'
                      fullWidth
                      required={field.required}
                      error={Boolean(showValidation && mergedFormErrors[field.name])}
                      helperText={reqError(showValidation, mergedFormErrors[field.name])}
                      value={currentValue}
                      onChange={(e) => {
                        const { value } = e.target;
                        if (/^#[0-9A-Fa-f]{0,6}$/.test(value)) {
                          handleTextFieldChange(field.name, value);
                        }
                      }}
                      placeholder='#2563eb'
                      inputProps={{
                        style: { fontFamily: 'monospace', textTransform: 'lowercase' },
                        maxLength: 7,
                      }}
                      InputProps={{
                        endAdornment: (
                          <Box
                            component='input'
                            type='color'
                            value={safeValue}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              handleTextFieldChange(field.name, e.target.value)
                            }
                            sx={{
                              width: 32,
                              height: 32,
                              border: 'none',
                              borderRadius: 1,
                              cursor: 'pointer',
                              padding: 0,
                              ml: 1,
                              backgroundColor: 'transparent',
                              '&::-webkit-color-swatch-wrapper': { padding: 0 },
                              '&::-webkit-color-swatch': {
                                border: '1px solid',
                                borderColor: 'divider',
                                borderRadius: 5,
                              },
                            }}
                          />
                        ),
                      }}
                    />
                  );
                }
                if (field.type === 'ticketTypesActivation') {
                  const cols = ticketTypeColumns ?? [];
                  const enabledFor = (form[field.name] ?? {}) as Record<string, boolean>;
                  const getActiveCount = (): number => {
                    if (!enabledFor || Object.keys(enabledFor).length === 0) return cols.length;
                    return cols.filter((t) => enabledFor[t.key] ?? true).length;
                  };
                  return (
                    <Box key={field.name}>
                      <Box
                        sx={{
                          border: '1px solid #2d5ebb',
                          borderRadius: 2,
                          overflow: 'hidden',
                        }}
                      >
                        <Box
                          onClick={() => setTicketTypesExpanded(!ticketTypesExpanded)}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            px: 2,
                            py: 1.5,
                            cursor: 'pointer',
                            bgcolor: '#f0f4f8',
                            transition: 'background-color 0.2s',
                          }}
                        >
                          <Typography
                            variant='body2'
                            color='#0369a1'
                            sx={{ fontWeight: 600, fontSize: '0.85rem' }}
                          >
                            {field.label || 'Ticket Types Activation'}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography
                              variant='caption'
                              color='#0369a1'
                              sx={{ fontWeight: 500, fontSize: '0.78rem' }}
                            >
                              {getActiveCount()} of {cols.length} selected
                            </Typography>
                            <Radio
                              size='small'
                              checked={getActiveCount() === cols.length}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                handleTextFieldChange(
                                  field.name,
                                  Object.fromEntries(cols.map((t) => [t.key, e.target.checked])),
                                )
                              }
                              sx={{
                                '&.Mui-checked': { color: '#0369a1' },
                              }}
                            />
                            <Typography
                              variant='caption'
                              sx={{ fontWeight: 500, color: '#0369a1' }}
                            >
                              Select All
                            </Typography>
                            <ExpandMoreIcon
                              sx={{
                                color: '#0369a1',
                                fontSize: '1.1rem',
                                transform: ticketTypesExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.2s',
                              }}
                            />
                          </Box>
                        </Box>

                        <Collapse in={ticketTypesExpanded}>
                          <Box sx={{ px: 2, pb: 2 }}>
                            <FormControl component='fieldset' fullWidth>
                              <FormGroup>
                                {cols.map((t) => {
                                  const isChecked = enabledFor?.[t.key] ?? true;
                                  return (
                                    <Box
                                      key={t.key}
                                      sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        py: 0.75,
                                        borderBottom: '1px solid',
                                        borderColor: '#2d5ebb',
                                        '&:last-child': { borderBottom: 'none' },
                                      }}
                                    >
                                      <Checkbox
                                        checked={isChecked}
                                        onChange={(e) =>
                                          handleTextFieldChange(field.name, {
                                            ...enabledFor,
                                            [t.key]: e.target.checked,
                                          })
                                        }
                                        sx={{
                                          color: '#0369a1',
                                          '&.Mui-checked': { color: '#0369a1' },
                                        }}
                                      />
                                      <Box sx={{ flex: 1 }}>
                                        <Typography
                                          variant='body2'
                                          sx={{ fontWeight: 500, fontSize: '0.85rem' }}
                                        >
                                          {t.label}
                                        </Typography>
                                      </Box>
                                    </Box>
                                  );
                                })}
                              </FormGroup>
                            </FormControl>
                          </Box>
                        </Collapse>
                      </Box>
                    </Box>
                  );
                }
                if (field.type === 'computedSum') {
                  const total = (field.sumFields ?? []).reduce(
                    (sum, name) => sum + (Number(form[name]) || 0),
                    0,
                  );
                  const h = Math.floor(total);
                  const decimalPart = Math.round((total - h) * 100);
                  const clampedMin = Math.min(decimalPart, 59);
                  const display =
                    total <= 0
                      ? '—'
                      : `${String(h).padStart(2, '0')}:${String(clampedMin).padStart(2, '0')}`;
                  return (
                    <TextField
                      key={field.name}
                      label={field.label}
                      size='small'
                      fullWidth
                      disabled
                      value={display}
                      sx={{
                        '& .MuiInputBase-input': {
                          fontFamily: 'monospace',
                          fontWeight: 700,
                        },
                      }}
                    />
                  );
                }
                if (field.type === 'richText') {
                  const currentValue = (form[field.name] ?? '') as string;
                  const richTextValue = parseRichText(currentValue);
                  const isError = Boolean(showValidation && mergedFormErrors[field.name]);
                  return (
                    <Box key={field.name}>
                      <RichTextEditor
                        value={richTextValue}
                        onChange={(value) =>
                          handleTextFieldChange(field.name, serializeRichText(value.segments))
                        }
                        showFooterActions={false}
                        title={field.required ? `${field.label} *` : field.label}
                        error={isError}
                      />
                      {field.required && isError && (
                        <Typography
                          variant='caption'
                          sx={{
                            color: '#d32f2f',
                            fontSize: '0.7rem',
                            mt: 0.25,
                            display: 'block',
                            fontWeight: 600,
                          }}
                        >
                          {reqError(showValidation, mergedFormErrors[field.name])}
                        </Typography>
                      )}
                    </Box>
                  );
                }
                if (field.type === 'dayWorkingTimes') {
                  const rawValue = form[field.name];
                  const hours = Number(rawValue ?? 0);
                  const h = Math.floor(hours);
                  const decimalPart = Math.round((hours - h) * 100);
                  const clampedMin = Math.min(decimalPart, 59);
                  const displayValue =
                    rawValue === undefined || rawValue === '' || hours <= 0
                      ? '—'
                      : `${String(h).padStart(2, '0')}:${String(clampedMin).padStart(2, '0')}`;
                  return (
                    <TextField
                      key={field.name}
                      label={field.label}
                      size='small'
                      fullWidth
                      disabled
                      value={displayValue}
                      sx={{
                        '& .MuiInputBase-input': {
                          fontFamily: 'monospace',
                          fontWeight: 600,
                        },
                      }}
                      InputProps={{
                        endAdornment: (
                          <IconButton
                            size='small'
                            edge='end'
                            onClick={() =>
                              onDayFieldEditClick?.({
                                fieldName: field.name,
                                day: field.day ?? '',
                                rowId: draftId,
                                label: field.label,
                                setValue: (hours: number) =>
                                  handleTextFieldChange(field.name, String(hours)),
                                setAllValues: (hoursByDay: Record<string, number>) =>
                                  setForm((prev) => {
                                    const next = { ...prev };
                                    config.fields.forEach((f) => {
                                      if (
                                        f.type === 'dayWorkingTimes' &&
                                        f.day &&
                                        hoursByDay[f.day] !== undefined
                                      ) {
                                        next[f.name] = hoursByDay[f.day];
                                      }
                                    });
                                    return next;
                                  }),
                              })
                            }
                            sx={{ color: config.accent }}
                          >
                            <EditIcon fontSize='small' />
                          </IconButton>
                        ),
                      }}
                    />
                  );
                }
                const textValue: string =
                  typeof form[field.name] === 'boolean' ? '' : String(form[field.name] ?? '');
                return (
                  <TextField
                    key={field.name}
                    label={field.label}
                    size='small'
                    fullWidth
                    required={field.required}
                    error={Boolean(showValidation && mergedFormErrors[field.name])}
                    helperText={reqError(showValidation, mergedFormErrors[field.name])}
                    type={field.type === 'number' ? 'number' : 'text'}
                    value={textValue}
                    onChange={(e) => handleTextFieldChange(field.name, e.target.value)}
                    multiline={field.multiline}
                    minRows={field.minRows}
                  />
                );
              })}
            </Box>
          </LocalizationProvider>
        </ConfigFormDialog>

        <ConfigDeleteDialog
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={handleDelete}
          entityName={config.entity}
          itemName={(selectedRow?.[config.fields[0].name] as string) || ''}
        />
      </>
    );
  },
);

// Display names for memo debugging
GenericPanel.displayName = 'GenericPanel';
