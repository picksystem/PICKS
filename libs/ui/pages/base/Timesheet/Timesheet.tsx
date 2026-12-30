import * as React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Tab,
  Tabs,
  Modal,
  Toggle,
  NavigateBeforeIcon,
  NavigateNextIcon,
  ArrowBackIcon,
  PageHeader,
  AddIcon,
  ContentCopyIcon,
  LinkIcon,
  AttachFileIcon,
  EditIcon,
  StarIcon,
  IconButton,
  TextField,
  Checkbox,
  BookmarkIcon,
  CommentIcon,
  AssessmentIcon,
  Tooltip,
  Loader,
} from '../../../components';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  Stack,
  styled,
  Radio,
  RadioGroup,
  FormControlLabel,
  alpha,
  darken,
} from '@mui/material';
import StickyNote2Icon from '@mui/icons-material/StickyNote2';
import ChatBubbleIcon from '@mui/icons-material/ChatBubble';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import PublicIcon from '@mui/icons-material/Public';
import LockIcon from '@mui/icons-material/Lock';
import DeleteIcon from '@mui/icons-material/Delete';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import ScheduleIcon from '@mui/icons-material/Schedule';
import PaidIcon from '@mui/icons-material/Paid';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import BeachAccessIcon from '@mui/icons-material/BeachAccess';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import PercentIcon from '@mui/icons-material/Percent';
import UndoIcon from '@mui/icons-material/Undo';
import SendIcon from '@mui/icons-material/Send';
import AssignmentIcon from '@mui/icons-material/Assignment';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import CorporateFareIcon from '@mui/icons-material/CorporateFare';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import { useNotification, useMediaQuery, useAuth } from '@serviceops/hooks';
import { constants } from '@serviceops/utils';
import {
  useGetTimesheetQuery,
  useGetTimesheetApprovalHistoryQuery,
  useSaveTimesheetMutation,
  useSubmitTimesheetMutation,
  useWithdrawTimesheetMutation,
  useDeleteTimesheetLineMutation,
  useGetLeaveBalanceQuery,
} from '@serviceops/services';
import type {
  ITimesheetDayKey,
  ITimesheetLine,
  ISaveTimesheetLineInput,
  ISaveTimesheetInput,
  ITimesheetStatus,
} from '@serviceops/interfaces';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ProjectSearchField } from '../Configuration/shared/GenericPanel/components/ProjectSearchField/ProjectSearchField';
import { ClientSearchField } from '../Configuration/shared/GenericPanel/components/ClientSearchField/ClientSearchField';
import { OptionsSearchField } from '../Configuration/shared/GenericPanel/components/OptionsSearchField/OptionsSearchField';
import {
  RichTextEditor,
  parseRichText,
  serializeRichText,
} from '../Configuration/shared/RichTextEditor';
import { ConfigFormDialog } from '../Configuration/dialogs/ConfigDialogs/ConfigDialogs';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { APPROVED_ESTIMATES_ACCENT } from '../Configuration/sections/General/components/ApprovedEstimates/shared/ApprovedEstimatesConfig';
import { useStyles } from './styles';
import LeaveDashboard from '../LeaveDashboard/LeaveDashboard';
import { useConfiguration } from '../Configuration/hooks/useConfiguration';
import { TimesheetLine, DayEntry } from './types/timesheet.types';
import {
  addDaysIso,
  apiMondayFromUrlWeekStart,
  bandFridayFromBandStart,
  isApiMonday,
} from './timesheetWeeks';
import {
  copyCreatesDuplicate,
  duplicateLineIndices,
  missingFieldsForLine,
  REQUIRED_LINE_FIELDS,
  type RequiredLineField,
} from './lineValidation';
import CreateLeaveModal, {
  AppliedLeave,
  KNOWN_LEAVE_TYPES,
} from '../TimesheetDashboard/CreateLeaveModal';

export const theme_warning = '#ff9800';
export const theme_success = '#008a00';
export const theme_error = '#d32f2f';
export const theme_draft = '#c5cae9';

/* Open = the default, in-work state until a line is saved or submitted. */
const theme_open = '#0ea5e9';

/* The per-day comment icons (external + internal) share this one sky-blue,
   matching the "Open" status colour so the pair reads as a single at-a-glance
   indicator rather than two differently-tinted tags. */
const COMMENT_ICON_COLOR = theme_open;

/* ── Note types: external (client-visible, blue) vs internal (team-only, amber) ── */
export type NoteKind = 'external' | 'internal';

/** Monday of the week containing `d`, as a "YYYY-MM-DD" ISO string. */
const weekStartOf = (d: Date): string => {
  const start = new Date(d);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, '0');
  const day = String(start.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/** "28 Nov 2026  -  04 Dec 2026" band label for a calendar row's range
    (Saturday start → Friday end). Matches the dashboard calendar's rows. */
const formatWeekRange = (weekStart: string): string => {
  const [y, m, d] = weekStart.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, d - 2)); // the row's Saturday
  const end = new Date(start.getTime() + 6 * 86400000);
  const fmt = (date: Date) =>
    date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  return `${fmt(start)}  -  ${fmt(end)}`;
};

const NOTE_TYPE_CONFIG: Record<
  NoteKind,
  {
    color: string;
    emptyLabel: string;
    tooltipText: string;
    dialogTitle: string;
    dialogSubtitle: string;
    editorTitle: string;
  }
> = {
  external: {
    color: '#1d4ed8',
    emptyLabel: 'Add External comment',
    tooltipText: 'Click to add or view the External comment — the comment box will open.',
    dialogTitle: 'Add External comment',
    dialogSubtitle: 'Visible to the client — use plain, client-friendly language.',
    editorTitle: 'External Comment',
  },
  internal: {
    color: theme_warning,
    emptyLabel: 'Add Internal comment',
    tooltipText: 'Click to add or view the Internal comment — the comment box will open.',
    dialogTitle: 'Add Internal comment',
    dialogSubtitle: 'Visible to your team only — never shown to the client.',
    editorTitle: 'Internal Comment',
  },
};

/* status -> color, used for the per-row status dot and the Status card. */
const statusColor = (status: string): string => {
  switch (status) {
    case 'approved':
      return theme_success;
    case 'rejected':
      return theme_error;
    case 'pending':
    case 'submitted':
      return theme_warning;
    case 'open':
    default:
      return theme_open;
  }
};

const STATUS_LEGEND: { label: string; color: string }[] = [
  { label: 'Open', color: theme_open },
  { label: 'Draft', color: theme_draft },
  { label: 'Pending', color: theme_warning },
  { label: 'Approved', color: theme_success },
  { label: 'Rejected', color: theme_error },
];

/* Human-readable status text (shown in the per-row status-dot tooltip) plus a
   short description of what that state means, so the dot's color is self-
   explaining on hover. */
const STATUS_LABEL: Record<string, { label: string; hint: string }> = {
  open: { label: 'Open', hint: 'In progress — the line has not been saved or submitted yet.' },
  draft: { label: 'Draft', hint: 'Saved but not yet submitted for review.' },
  pending: { label: 'Pending', hint: 'Awaiting manager review / approval.' },
  submitted: { label: 'Pending', hint: 'Submitted and waiting in the approval queue.' },
  approved: { label: 'Approved', hint: 'Approved by the manager and locked.' },
  rejected: { label: 'Rejected', hint: 'Rejected — changes requested by the approver.' },
};
const statusLabel = (status: string) => STATUS_LABEL[status] ?? STATUS_LABEL.open;

const StatusDot = styled('span')(({ theme }) => ({
  display: 'inline-block',
  width: 10,
  height: 10,
  borderRadius: '50%',
  marginRight: theme.spacing(1),
  flexShrink: 0,
}));

const TIMESHEET_ICON_SX = { fontSize: '1.5rem' };

/* ── KPI stat card: pastel icon chip + value/label, shared by both rows ── */

const STAT_CARD_TONES = {
  indigo: { bg: '#e0e7ff', border: '#c7d2fe', color: '#4f46e5' },
  blue: { bg: '#dbeafe', border: '#bfdbfe', color: '#2563eb' },
  green: { bg: '#d1fae5', border: '#a7f3d0', color: '#059669' },
  amber: { bg: '#fef3c7', border: '#fde68a', color: '#d97706' },
  teal: { bg: '#ccfbf1', border: '#99f6e4', color: '#0d9488' },
  cyan: { bg: '#e0f2fe', border: '#bae6fd', color: '#0284c7' },
  purple: { bg: '#ede9fe', border: '#ddd6fe', color: '#7c3aed' },
} as const;

const StatCard = ({
  tone,
  icon: Icon,
  value,
  label,
  valueNode,
  classes,
}: {
  tone: keyof typeof STAT_CARD_TONES;
  icon: React.ElementType;
  value?: string;
  label: string;
  valueNode?: React.ReactNode;
  classes: Record<string, string>;
}) => {
  const toneCfg = STAT_CARD_TONES[tone];
  return (
    <Box className={classes.statCardWrapper}>
      <Box
        className={classes.statCardIconBox}
        sx={{ backgroundColor: toneCfg.bg, border: `1px solid ${toneCfg.border}` }}
      >
        <Icon sx={{ color: toneCfg.color, fontSize: '1.25rem' }} />
      </Box>
      <Box>
        {valueNode ?? <Typography className={classes.statCardValue}>{value}</Typography>}
        <Typography className={classes.statCardLabel}>{label}</Typography>
      </Box>
    </Box>
  );
};

const TimesheetIconPill = ({
  color,
  children,
  classes,
}: {
  color: string;
  children: React.ReactNode;
  classes: Record<string, string>;
}) => (
  <Box
    className={classes.timesheetIconPill}
    style={{ background: `${color}18` } as React.CSSProperties}
  >
    {children}
  </Box>
);

const DAY_KEY_MAP: Record<number, string> = {
  0: 'sun',
  1: 'mon',
  2: 'tue',
  3: 'wed',
  4: 'thu',
  5: 'fri',
  6: 'sat',
};

const DAY_SHORT: Record<string, string> = {
  sun: 'Sun',
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
};

/* Build the 7 day columns in the calendar row's order —
   Sat, Sun, Mon, Tue, Wed, Thu, Fri — for the row that contains the API week
   that starts on `weekStart` (an ISO "YYYY-MM-DD" Monday). Under the
   "band owns its weekend" rule the calendar views use, this API week's
   saturday/sunday day-values are the hours the user types into THIS band's
   Sat/Sun cells two days earlier (e.g. the Mon 28 Dec week ↔ the Sat 26 /
   Sun 27 cells) — that is what `apiWeekDayDate` maps back on the calendar.
   `prevDayValues` is display-only context seeded from the previous sheet;
   the editable day cells always bind to THIS week's keys. `week` is read by
   the header, the day cells and the totals — their `key` values stay the
   short weekday keys so nothing else needs to change. */
const buildWeekFromStart = (
  weekStart: string,
  prevDayValues: Record<string, number> | null,
): DayEntry[] => {
  const [y, m, d] = weekStart.split('-').map(Number);
  const start = Date.UTC(y, m - 1, d) - 2 * 86400000; // the row's Saturday
  return Array.from({ length: 7 }, (_, i) => {
    const ts = start + i * 86400000;
    const key = DAY_KEY_MAP[new Date(ts).getUTCDay()];
    const prevValue =
      key === 'sat' ? prevDayValues?.saturday : key === 'sun' ? prevDayValues?.sunday : 0;
    return {
      key,
      day: DAY_SHORT[key],
      date: `${new Date(ts).getUTCDate()}`,
      hours: i < 2 ? (prevValue ?? 0) : 0,
    };
  });
};

/* ── Shape converters between the API's line model (per-day keys
   "monday"…"sunday") and the page's local line model (keys "mon"…"sun").
   All edits happen locally; Save/Submit ship the converted payload and the
   refetched sheet re-seeds the table. */

/* Local short day-key ↔ API full-word key (same mapping the dayValues use). */
const FULL_TO_SHORT: Record<string, string> = {
  monday: 'mon',
  tuesday: 'tue',
  wednesday: 'wed',
  thursday: 'thu',
  friday: 'fri',
  saturday: 'sat',
  sunday: 'sun',
};
const SHORT_TO_FULL: Record<string, string> = {
  mon: 'monday',
  tue: 'tuesday',
  wed: 'wednesday',
  thu: 'thursday',
  fri: 'friday',
  sat: 'saturday',
  sun: 'sunday',
};

/* Map an API per-day note record (full-word keys) to the local short keys,
   dropping empty values. Returns undefined when there is nothing to carry. */
const dayNotesToLocal = (
  notes: Partial<Record<string, string>> | null | undefined,
): Record<string, string> | undefined => {
  if (!notes) return undefined;
  const out: Record<string, string> = {};
  for (const [fullKey, val] of Object.entries(notes)) {
    const shortKey = FULL_TO_SHORT[fullKey];
    if (shortKey && val) out[shortKey] = val;
  }
  return Object.keys(out).length ? out : undefined;
};

/* Reverse of the above: local short-keyed notes → API full-word notes. */
const dayNotesToSave = (
  notes: Record<string, string> | undefined,
): Record<string, string | null> | undefined => {
  if (!notes) return undefined;
  const out: Record<string, string | null> = {};
  for (const [shortKey, val] of Object.entries(notes)) {
    const fullKey = SHORT_TO_FULL[shortKey];
    if (fullKey && val) out[fullKey] = val;
  }
  return Object.keys(out).length ? out : undefined;
};

const toLocalLine = (line: ITimesheetLine): TimesheetLine => ({
  id: line.id,
  client: line.client,
  project: line.project ?? '',
  task: line.task,
  externalNote: line.externalNote ?? '',
  internalNote: line.internalNote ?? '',
  billable: line.billable,
  dayValues: {
    mon: line.dayValues.monday,
    tue: line.dayValues.tuesday,
    wed: line.dayValues.wednesday,
    thu: line.dayValues.thursday,
    fri: line.dayValues.friday,
    sat: line.dayValues.saturday,
    sun: line.dayValues.sunday,
  },
  status: line.status,
  liked: line.liked,
  favourited: line.favourited,
  attachments: line.attachments ?? undefined,
  dayExternalNotes: dayNotesToLocal(line.dayExternalNotes),
  dayInternalNotes: dayNotesToLocal(line.dayInternalNotes),
});

const toSaveLine = (line: TimesheetLine): ISaveTimesheetLineInput => ({
  client: line.client,
  project: line.project ?? null,
  task: line.task,
  externalNote: line.externalNote || null,
  internalNote: line.internalNote || null,
  billable: line.billable,
  dayExternalNotes: dayNotesToSave(line.dayExternalNotes),
  dayInternalNotes: dayNotesToSave(line.dayInternalNotes),
  monday: line.dayValues.mon ?? 0,
  tuesday: line.dayValues.tue ?? 0,
  wednesday: line.dayValues.wed ?? 0,
  thursday: line.dayValues.thu ?? 0,
  friday: line.dayValues.fri ?? 0,
  saturday: line.dayValues.sat ?? 0,
  sunday: line.dayValues.sun ?? 0,
});

/* Lines are added/removed dynamically at runtime ("New line" / "Remove
   line"), so the table starts empty. This builds a fresh blank line with
   a unique id; dayValues start empty and read as 0 (00:00) per day. */
let newLineSeq = 0;
const createNewLine = (): TimesheetLine => {
  newLineSeq += 1;
  return {
    id: `line-${Date.now()}-${newLineSeq}`,
    client: '',
    project: '',
    task: '',
    externalNote: '',
    internalNote: '',
    billable: true,
    dayValues: {},
    status: 'open',
    liked: false,
    favourited: false,
  };
};

/* ── Refresh-safe local draft ────────────────────────────────────
   Everything unsaved on this page is written to localStorage on every
   change so a refresh never loses the work:

   • per USER + WEEK — the unsaved data: the whole lines table (including
     "New line" scratch rows and their hours/notes), plus the week-level
     advanced notes. Dropped the moment the week is persisted to the API
     (Save / Submit / Withdraw), which puts the server's copy back in
     charge as the source of truth.
   • per USER — the two view toggles ("Show detailed totals" /
     "Show comments"); they follow the user across every week and
     survive refreshes too. */
export interface TimesheetDraft {
  weekStart: string;
  lines: TimesheetLine[];
  weekExternalNote: string;
  weekInternalNote: string;
}

export interface TimesheetToggles {
  showDetailedTotals: boolean;
  showComments: boolean;
}

const timesheetDraftKey = (userId: string, weekStart: string) =>
  `timesheet-draft-${userId}-${weekStart}`;
const timesheetTogglesKey = (userId: string) => `timesheet-toggles-${userId}`;

const loadTimesheetDraft = (userId: string, weekStart: string): TimesheetDraft | null => {
  try {
    const raw = window.localStorage.getItem(timesheetDraftKey(userId, weekStart));
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<TimesheetDraft>;
    if (!d || d.weekStart !== weekStart || !Array.isArray(d.lines)) return null;
    return {
      weekStart,
      lines: d.lines.map((l) => ({ ...l, dayValues: { ...(l.dayValues ?? {}) } })),
      weekExternalNote: d.weekExternalNote ?? '',
      weekInternalNote: d.weekInternalNote ?? '',
    };
  } catch {
    return null; // missing / corrupted / storage unavailable — fall back to the API
  }
};

const writeTimesheetDraft = (userId: string, draft: TimesheetDraft) => {
  try {
    window.localStorage.setItem(timesheetDraftKey(userId, draft.weekStart), JSON.stringify(draft));
  } catch {
    /* storage full or unavailable — the in-memory table still works */
  }
};

const clearTimesheetDraft = (userId: string, weekStart: string) => {
  try {
    window.localStorage.removeItem(timesheetDraftKey(userId, weekStart));
  } catch {
    /* ignore */
  }
};

const loadTimesheetToggles = (userId: string): TimesheetToggles | null => {
  try {
    const raw = window.localStorage.getItem(timesheetTogglesKey(userId));
    if (!raw) return null;
    const t = JSON.parse(raw) as Partial<TimesheetToggles>;
    /* Toggles keep their component defaults when the stored copy predates them */
    return {
      showDetailedTotals: t.showDetailedTotals !== false,
      showComments: t.showComments === true,
    };
  } catch {
    return null;
  }
};

const writeTimesheetToggles = (userId: string, toggles: TimesheetToggles) => {
  try {
    window.localStorage.setItem(timesheetTogglesKey(userId), JSON.stringify(toggles));
  } catch {
    /* storage unavailable — the toggles still work for this session */
  }
};

/* ── Note dialog: mirrors the ConfigFormDialog look of the "Add Approved
   Estimate" dialog — same APPROVED_ESTIMATES_ACCENT header gradient, icon
   tile, Cancel/Save actions and md width. Icon & subtitle still differ
   per note kind (globe/external vs lock/internal). ── */
const NoteDialog = ({
  kind,
  draft,
  onClose,
  onSave,
  onDraftChange,
}: {
  kind: NoteKind;
  draft: string;
  onClose: () => void;
  onSave: () => void;
  onDraftChange: (d: string) => void;
}) => {
  const cfg = NOTE_TYPE_CONFIG[kind];
  const isEdit = draft.trim().length > 0;

  return (
    <ConfigFormDialog
      open
      onClose={onClose}
      onSubmit={onSave}
      isEdit={isEdit}
      icon={
        kind === 'external' ? (
          <PublicIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />
        ) : (
          <LockIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />
        )
      }
      accent={APPROVED_ESTIMATES_ACCENT}
      title={cfg.editorTitle}
      subtitle={cfg.dialogSubtitle}
      submitLabel='Save'
      maxWidth='md'
    >
      <Box sx={{ borderRadius: 1 }}>
        <RichTextEditor
          value={{ segments: parseRichText(draft).segments }}
          onChange={(value) => onDraftChange(serializeRichText(value.segments))}
          showFooterActions={false}
          title={cfg.editorTitle}
        />
      </Box>
    </ConfigFormDialog>
  );
};

/* ── Advanced notes dialog: week-level external + internal comments for the
   entire timesheet of the selected week (opened by the "Use advanced notes"
   toolbar action). These are distinct from the per-line note cells, which
   stay project/line-specific. Both fields use the same rich-text editor as
   the existing "Add External/Internal comment" fields. */
const NoteField = ({
  kind,
  value,
  onChange,
}: {
  kind: NoteKind;
  value: string;
  onChange: (v: string) => void;
}) => {
  const cfg = NOTE_TYPE_CONFIG[kind];
  return (
    <Box sx={{ borderRadius: 1 }}>
      <RichTextEditor
        value={{ segments: parseRichText(value).segments }}
        onChange={(v) => onChange(serializeRichText(v.segments))}
        showFooterActions={false}
        title={cfg.editorTitle}
        placeholder={cfg.emptyLabel}
      />
    </Box>
  );
};

const AdvancedNotesDialog = ({
  open,
  externalNote,
  internalNote,
  onClose,
  onSave,
}: {
  open: boolean;
  externalNote: string;
  internalNote: string;
  onClose: () => void;
  onSave: (external: string, internal: string) => void;
}) => {
  const [extDraft, setExtDraft] = useState(externalNote);
  const [intDraft, setIntDraft] = useState(internalNote);

  return (
    <ConfigFormDialog
      open={open}
      onClose={onClose}
      onSubmit={() => onSave(extDraft, intDraft)}
      isEdit
      icon={<StickyNote2Icon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
      accent={APPROVED_ESTIMATES_ACCENT}
      title='Advanced notes'
      editTitle='Advanced notes'
      subtitle='Applies to the entire timesheet for this week — shared across all lines.'
      submitLabel='Save'
      maxWidth='md'
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <NoteField kind='external' value={extDraft} onChange={setExtDraft} />
        <NoteField kind='internal' value={intDraft} onChange={setIntDraft} />
      </Box>
    </ConfigFormDialog>
  );
};

/* ── Day comment dialog: one weekday's SINGLE comment (external OR internal)
   for one line, opened from the matching per-day comment icon in the day
   columns — the filled bubble edits the day's external comment, the outlined
   bubble its internal one. The value lives on the line's dayExternalNotes /
   dayInternalNotes map and persists via the timesheet save/submit endpoints
   (the backend already stores them). */
const DayNoteDialog = ({
  dayKey,
  kind,
  value,
  onClose,
  onSave,
}: {
  dayKey: string;
  kind: NoteKind;
  value: string;
  onClose: () => void;
  onSave: (value: string) => void;
}) => {
  const [draft, setDraft] = useState(value);
  const cfg = NOTE_TYPE_CONFIG[kind];
  const dayLabel = DAY_SHORT[dayKey] ?? dayKey;

  return (
    <ConfigFormDialog
      open
      onClose={onClose}
      onSubmit={() => onSave(draft)}
      isEdit
      icon={
        kind === 'external' ? (
          <PublicIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />
        ) : (
          <LockIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />
        )
      }
      accent={APPROVED_ESTIMATES_ACCENT}
      title={`${dayLabel} ${cfg.editorTitle.toLowerCase()}`}
      subtitle={cfg.dialogSubtitle}
      submitLabel='Save'
      maxWidth='md'
    >
      <NoteField kind={kind} value={draft} onChange={setDraft} />
    </ConfigFormDialog>
  );
};

/* ── Comments cards: rendered after the timesheet table ("lines section")
   when "Show comments" is on, so every saved comment is readable in one
   place. One card per comment type — Internal (amber, left) and External
   (blue, right) — using the same card style as the table above. Each card
   reads out that type's three comment scopes, top to bottom:
   1. Weekly comment   – the line's External / Internal Note column text
   2. Daily comments   – the day-column comments as "DD/MM/YYYY – text"
   3. Whole-week       – the "Use advanced notes" week-level comment */
const CommentsCards = ({
  weekStart,
  week,
  lines,
  weekExternalNote,
  weekInternalNote,
  classes,
}: {
  weekStart: string;
  week: DayEntry[];
  lines: TimesheetLine[];
  weekExternalNote: string;
  weekInternalNote: string;
  classes: Record<string, string>;
}) => {
  /* Day-column offsets in days from the API Monday (Sat → Fri band). Under
     the "band owns its weekend" rule, this API week's sat/sun values are the
     hours entered in the owning band's Sat/Sun cells two days EARLIER (the
     week's Monday minus 2 / minus 1) — the same mapping the calendar views
     use via apiWeekDayDate. */
  const DAY_OFFSET: Record<string, number> = {
    sat: -2,
    sun: -1,
    mon: 0,
    tue: 1,
    wed: 2,
    thu: 3,
    fri: 4,
  };
  const dateLabel = (dayKey: string): string => {
    const [dd, mm, yy] = addDaysIso(weekStart, DAY_OFFSET[dayKey] ?? 0)
      .split('-')
      .reverse();
    return `${dd}/${mm}/${yy}`;
  };

  /* One card for a comment kind. Empty sections show a quiet placeholder so
     the reader always sees what each section is for. */
  const card = (kind: NoteKind): React.ReactNode => {
    const cfg = NOTE_TYPE_CONFIG[kind];
    const weekly = lines
      .map((l) => ({
        name: l.client.trim() || l.task.trim() || 'This line',
        text: kind === 'external' ? l.externalNote : l.internalNote,
      }))
      .filter((e) => e.text.trim().length > 0);
    const daily = lines
      .flatMap((line) =>
        week.map((d) => {
          const text =
            kind === 'external'
              ? (line.dayExternalNotes?.[d.key] ?? '')
              : (line.dayInternalNotes?.[d.key] ?? '');
          return text.trim() ? { label: dateLabel(d.key), text } : null;
        }),
      )
      .filter((e): e is { label: string; text: string } => e !== null);
    const wholeWeek = (kind === 'external' ? weekExternalNote : weekInternalNote).trim();

    const section = (title: string, content: React.ReactNode, empty: string): React.ReactNode => (
      <Box sx={{ mt: 1.5 }}>
        <Typography
          variant='caption'
          sx={{ fontWeight: 700, color: 'text.secondary', letterSpacing: '0.03em' }}
        >
          {title}
        </Typography>
        {content ? (
          <Box sx={{ mt: 0.5 }}>{content}</Box>
        ) : (
          <Typography variant='body2' color='text.secondary' sx={{ mt: 0.5 }}>
            {empty}
          </Typography>
        )}
      </Box>
    );

    return (
      <Box className={classes.linesSection} sx={{ flex: 1, minWidth: 260 }}>
        {/* Header: coloured icon tile + title, matching the KPI cards. */}
        <Stack direction='row' spacing={1} alignItems='center'>
          <Box
            sx={{
              display: 'inline-flex',
              p: 0.75,
              borderRadius: 1.5,
              backgroundColor: `${cfg.color}14`,
              border: `1px solid ${cfg.color}33`,
            }}
          >
            {kind === 'external' ? (
              <PublicIcon sx={{ fontSize: '1.1rem', color: cfg.color }} />
            ) : (
              <LockIcon sx={{ fontSize: '1.1rem', color: cfg.color }} />
            )}
          </Box>
          <Typography variant='subtitle2' sx={{ fontWeight: 700, color: cfg.color }}>
            {kind === 'external' ? 'External Comments' : 'Internal Comments'}
          </Typography>
        </Stack>

        {section(
          'WEEKLY COMMENT',
          weekly.length ? (
            <Stack spacing={0.25}>
              {weekly.map((e, i) => (
                <Typography key={i} variant='body2'>
                  <Box component='span' sx={{ fontWeight: 600 }}>
                    {e.name}
                  </Box>{' '}
                  – {notePreviewText(e.text, 100)}
                </Typography>
              ))}
            </Stack>
          ) : null,
          'No weekly comment added yet.',
        )}

        {section(
          'DAILY COMMENTS',
          daily.length ? (
            <Stack spacing={0.25}>
              {daily.map((e, i) => (
                <Typography key={i} variant='body2'>
                  <Box component='span' sx={{ fontWeight: 600 }}>
                    {e.label}
                  </Box>{' '}
                  – {notePreviewText(e.text, 100)}
                </Typography>
              ))}
            </Stack>
          ) : null,
          'No daily comments added yet.',
        )}

        {section(
          'WHOLE-WEEK COMMENT',
          wholeWeek ? (
            <Typography variant='body2'>{notePreviewText(wholeWeek, 160)}</Typography>
          ) : null,
          'No whole-week comment added yet.',
        )}
      </Box>
    );
  };

  return (
    <Box className={classes.statCardsRow} sx={{ mb: 0, mt: 2, pb: 2 }}>
      {card('internal')}
      {card('external')}
    </Box>
  );
};

/* Renders the saved week-level advanced notes (external + internal) as a
   compact read-only strip under the toolbar, so the user can see the notes
   that apply to the whole week without reopening the dialog. */
const AdvancedNotesSummary = ({
  externalNote,
  internalNote,
}: {
  externalNote: string;
  internalNote: string;
}) => {
  const extText = notePreviewText(externalNote, 80);
  const intText = notePreviewText(internalNote, 80);
  const hasExternal = extText.length > 0;
  const hasInternal = intText.length > 0;
  if (!hasExternal && !hasInternal) return null;
  return (
    <Box
      sx={{
        border: '1px solid #e5e7eb',
        backgroundColor: '#ffffff',
        borderRadius: 3,
        p: 1.5,
        mb: 2,
      }}
    >
      <Typography
        variant='body2'
        sx={{ fontWeight: 700, color: 'text.secondary', mb: 0.5, letterSpacing: '0.02em' }}
      >
        Advanced notes for this week
      </Typography>
      <Stack spacing={0.5}>
        {hasExternal && (
          <Stack direction='row' spacing={1} alignItems='flex-start'>
            <Box sx={{ flexShrink: 0, mt: 0.25 }}>
              <PublicIcon sx={{ fontSize: '0.95rem', color: NOTE_TYPE_CONFIG.external.color }} />
            </Box>
            <Typography variant='body2' sx={{ color: 'text.primary' }}>
              {extText}
            </Typography>
          </Stack>
        )}
        {hasInternal && (
          <Stack direction='row' spacing={1} alignItems='flex-start'>
            <Box sx={{ flexShrink: 0, mt: 0.25 }}>
              <LockIcon sx={{ fontSize: '0.95rem', color: NOTE_TYPE_CONFIG.internal.color }} />
            </Box>
            <Typography variant='body2' sx={{ color: 'text.primary' }}>
              {intText}
            </Typography>
          </Stack>
        )}
      </Stack>
    </Box>
  );
};

/* ── Attachments dialog: mirrors the TicketDetail AttachmentModal pattern
   (existing list + dashed "Choose file" dropzone + pending files + footer),
   scoped to the in-memory timesheet lines. File names are what is stored, so
   this is a UI prototype — no network upload. */
const ATTACHMENT_ACCENT = '#0369a1';

const TimesheetAttachmentDialog = ({
  open,
  targetCount,
  existing,
  onClose,
  onAttach,
  onRemove,
}: {
  open: boolean;
  targetCount: number;
  existing: string[];
  onClose: () => void;
  onAttach: (names: string[]) => void;
  onRemove: (name: string) => void;
}) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { files } = event.target;
    if (files && files.length > 0) {
      setSelectedFiles((prev) => [...prev, ...Array.from(files)]);
    }
    event.target.value = '';
  };

  const handleAttach = () => {
    if (selectedFiles.length === 0) return;
    onAttach(selectedFiles.map((f) => f.name));
    setSelectedFiles([]);
  };

  const handleCancel = () => {
    setSelectedFiles([]);
    onClose();
  };

  const existingCount = existing.length;

  return (
    <Modal
      open={open}
      onClose={handleCancel}
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 1.5,
              bgcolor: 'rgba(255,255,255,0.18)',
              border: '1px solid rgba(255,255,255,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CloudUploadOutlinedIcon sx={{ fontSize: '1.1rem', color: '#fff' }} />
          </Box>
          <Box>
            <Typography
              sx={{ fontSize: '1.1rem', fontWeight: 600, lineHeight: 1.3, color: '#fff' }}
            >
              Attachments
            </Typography>
            <Typography
              sx={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.85)', lineHeight: 1.3 }}
            >
              {targetCount > 1
                ? `Manage attachments for ${targetCount} selected lines`
                : 'Manage attachments for this line'}
            </Typography>
          </Box>
        </Box>
      }
      headerTextColor='#fff'
      headerBackground={`linear-gradient(135deg, ${darken(ATTACHMENT_ACCENT, 0.18)} 0%, ${ATTACHMENT_ACCENT} 100%)`}
      maxWidth='sm'
      footer={
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
          <Button
            onClick={handleCancel}
            variant='outlined'
            size='small'
            label='Cancel'
            sx={{
              textTransform: 'none',
              borderColor: alpha(ATTACHMENT_ACCENT, 0.4),
              color: darken(ATTACHMENT_ACCENT, 0.15),
              '&:hover': {
                borderColor: ATTACHMENT_ACCENT,
                bgcolor: alpha(ATTACHMENT_ACCENT, 0.04),
              },
            }}
          />
          <Button
            onClick={handleAttach}
            disabled={selectedFiles.length === 0}
            variant='contained'
            size='small'
            label='Attach'
            sx={{
              textTransform: 'none',
              bgcolor: ATTACHMENT_ACCENT,
              '&:hover': { bgcolor: darken(ATTACHMENT_ACCENT, 0.15) },
              '&.Mui-disabled': { bgcolor: alpha(ATTACHMENT_ACCENT, 0.4) },
            }}
          />
        </Box>
      }
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '15px', p: 1 }}>
        {existingCount > 0 && (
          <Box>
            <Typography variant='subtitle2' sx={{ mb: 1.5, fontWeight: 600, color: '#374151' }}>
              Existing Attachments ({existingCount})
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {existing.map((name) => (
                <Box
                  key={name}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    p: '12px 16px',
                    borderRadius: '10px',
                    border: '1px solid rgba(226, 232, 255, 0.9)',
                    background: '#ffffff',
                    transition: 'all 0.15s ease',
                    '&:hover': {
                      background: '#f8faff',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 38,
                      height: 38,
                      borderRadius: '8px',
                      background: '#eef2ff',
                      border: '1px solid rgba(99,102,241,0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <AttachFileIcon sx={{ fontSize: 18, color: '#6366f1' }} />
                  </Box>
                  <Typography
                    sx={{
                      flex: 1,
                      fontSize: '0.88rem',
                      fontWeight: 700,
                      color: '#1e293b',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={name}
                  >
                    {name}
                  </Typography>
                  <Tooltip title='Remove attachment' arrow placement='top'>
                    <IconButton
                      size='small'
                      onClick={() => onRemove(name)}
                      sx={{
                        width: 34,
                        height: 34,
                        color: '#dc2626',
                        flexShrink: 0,
                        '&:hover': { background: '#fef2f2', borderRadius: '8px' },
                      }}
                    >
                      <DeleteIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Tooltip>
                </Box>
              ))}
            </Box>
          </Box>
        )}

        <Box>
          <Typography variant='subtitle2' sx={{ mb: 1.5, fontWeight: 600, color: '#374151' }}>
            Add New Attachments
          </Typography>
          <Box
            onClick={() =>
              document.querySelector<HTMLInputElement>('.timesheet-attachment-input')?.click()
            }
            sx={{
              border: '2px dashed #ccc',
              borderRadius: 1,
              p: '24px 16px',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'border-color 0.2s',
              bgcolor: alpha(ATTACHMENT_ACCENT, 0.02),
              '&:hover': {
                borderColor: ATTACHMENT_ACCENT,
                bgcolor: alpha(ATTACHMENT_ACCENT, 0.04),
              },
            }}
          >
            <input
              type='file'
              className='timesheet-attachment-input'
              multiple
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <Box sx={{ mb: 0.75 }}>
              <CloudUploadOutlinedIcon sx={{ fontSize: 24, color: '#9ca3af' }} />
            </Box>
            <Button
              variant='contained'
              size='small'
              label='Choose file'
              sx={{
                bgcolor: ATTACHMENT_ACCENT,
                '&:hover': { bgcolor: darken(ATTACHMENT_ACCENT, 0.15) },
                textTransform: 'none',
                px: 3,
                py: 0.75,
                fontSize: '0.8rem',
                fontWeight: 600,
                borderRadius: 1.5,
              }}
            />
          </Box>
        </Box>

        {selectedFiles.length > 0 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: '#374151' }}>
              Attached Files ({selectedFiles.length})
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              {selectedFiles.map((file, index) => (
                <Box
                  key={`${file.name}-${index}`}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                    p: 1,
                    borderRadius: 1.5,
                    border: '1px solid #e5e7eb',
                    bgcolor: alpha(ATTACHMENT_ACCENT, 0.04),
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, flex: 1 }}>
                    <CloudUploadOutlinedIcon
                      sx={{ fontSize: '1.1rem', color: ATTACHMENT_ACCENT }}
                    />
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography
                        sx={{
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: '#1e293b',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {file.name}
                      </Typography>
                      <Typography sx={{ fontSize: '0.7rem', color: '#64748b' }}>
                        {(file.size / 1024).toFixed(1)} KB
                      </Typography>
                    </Box>
                  </Box>
                  <Box
                    onClick={() => setSelectedFiles((prev) => prev.filter((_, i) => i !== index))}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      p: 0.5,
                      borderRadius: 1,
                      color: '#dc2626',
                      '&:hover': { bgcolor: 'rgba(220, 38, 38, 0.08)' },
                    }}
                  >
                    <DeleteIcon sx={{ fontSize: '1.1rem' }} />
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        )}
      </Box>
    </Modal>
  );
};

/* Collapses a serialized rich-text note to a short single-line preview
   (first line, markers stripped), so a filled note cell shows at least
   some of its content instead of a generic label. */
const notePreviewText = (note: string, maxLen = 32): string => {
  const text = parseRichText(note).segments[0]?.text?.trim() ?? '';
  if (!text) return '';
  return text.length > maxLen ? `${text.slice(0, maxLen)}…` : text;
};

/* ── Note cell button: same layout, clearly different per type ── */
const NoteCellButton = ({
  kind,
  note,
  disabled,
  onOpen,
}: {
  kind: NoteKind;
  note: string;
  disabled?: boolean;
  onOpen: () => void;
}) => {
  const cfg = NOTE_TYPE_CONFIG[kind];
  const preview = notePreviewText(note);
  /* Rendered as a real (read-only) TextField so the note fields are
     pixel-identical to the Client / Project / Task search fields:
     same height, width, border and radius. Clicking opens the note
     dialog instead of typing. Empty lines show the "Add … comment"
     placeholder; filled lines preview their first content line.
     A tooltip on hover explains that clicking opens the comment box. */
  return (
    <Tooltip
      title={disabled ? 'This line is approved and cannot be edited' : cfg.tooltipText}
      placement='top'
    >
      <Box onClick={onOpen}>
        <TextField
          size='small'
          variant='outlined'
          fullWidth
          value={preview}
          placeholder={cfg.emptyLabel}
          icon={<EditIcon sx={{ fontSize: '1rem', color: disabled ? undefined : '#616161' }} />}
          iconAlignment='right'
          inputProps={{ readOnly: true }}
          disabled={disabled}
          sx={{
            '& .MuiOutlinedInput-input': {
              cursor: disabled ? 'not-allowed' : 'pointer',
              textOverflow: 'ellipsis',
            },
          }}
        />
      </Box>
    </Tooltip>
  );
};

/* Renders a decimal hour count the way the day columns display it, e.g.
   8 -> "08:00", 0 -> "00:00", 1.5 -> "01:30". Used by the day inputs and
   the per-day / grand totals so every hour figure on the page reads the
   same. */
const formatDayHours = (hours: number): string => {
  const safe = Number.isFinite(hours) && hours > 0 ? hours : 0;
  const h = Math.floor(safe);
  const m = Math.round((safe - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/* A day-cell input that keeps the underlying value as decimal hours but
   displays it as HH:MM ("00:00" by default). Clicking the field shows the
   formatted time (selected, ready to type over); the value only changes
   once the user actually types — they may enter decimal hours ("8.5") or
   a time ("08:30") — and it snaps back to HH:MM on blur. */
const DayCellField = ({
  value,
  onChange,
  disabled,
  className,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const handleChange = (raw: string) => {
    setEditing(true);
    let next: number;
    if (raw.includes(':')) {
      const [h, m] = raw.split(':');
      const hours = Number(h);
      const mins = Number(m || 0);
      if (hours > 24 || (hours === 24 && mins > 0) || mins >= 60) return;
      next = hours + mins / 60;
    } else {
      const cleaned = raw.replace(/[^0-9.]/g, '');
      next = cleaned === '' ? 0 : Number(cleaned);
      if (next > 24) return;
    }
    setDraft(raw);
    onChange(Number.isFinite(next) ? next : 0);
  };

  return (
    <TextField
      variant='outlined'
      size='small'
      /* while focused and untouched the field still shows the HH:MM form;
         only a keystroke switches it to the raw editable text */
      value={editing ? draft : formatDayHours(value)}
      onChange={(e) => handleChange(e.target.value)}
      onFocus={(e) => {
        setEditing(false);
        /* select the displayed HH:MM so typing immediately replaces it */
        e.target.select();
      }}
      onBlur={() => setEditing(false)}
      disabled={disabled}
      className={className}
    />
  );
};

/* Wraps a table checkbox so it is centered in the cell both horizontally
   and vertically. MUI's checkbox carries its own left padding and
   height: 100% is not reliable inside table cells, so the wrapper is
   absolutely positioned over the whole cell content area (the cell is
   position: relative, see selectCell) — deterministic centering
   regardless of row height. */
const CenteredCheckbox = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) => <Box className={className}>{children}</Box>;

/* ── Mobile (< sm) card row: the same fields / handlers as the desktop
   table row, laid out vertically. Defined at module level (NOT inside the
   page component) so React keeps it — and its stateful day inputs — mounted
   across re-renders; only `props` change. */
const MobileLineCard = ({
  line,
  week,
  sheetLockedForEdit,
  selected,
  onToggleSelect,
  updateLine,
  updateDayValue,
  openNoteDialog,
  taskOptions,
  handleDuplicateLine,
  handleDeleteLine,
  openAttachmentDialog,
  classes,
  cx,
  limitExceeded,
  lineErrors,
  isDuplicate = false,
}: {
  line: TimesheetLine;
  week: DayEntry[];
  sheetLockedForEdit: boolean;
  selected: boolean;
  onToggleSelect: () => void;
  updateLine: (id: string, patch: Partial<TimesheetLine>) => void;
  updateDayValue: (id: string, dayKey: string, value: number) => void;
  openNoteDialog: (lineId: string, kind: NoteKind) => void;
  taskOptions: { value: string; label: string }[];
  handleDuplicateLine: (id: string) => void;
  handleDeleteLine: (id: string) => void;
  openAttachmentDialog: (ids: string[]) => void;
  classes: ReturnType<typeof useStyles>['classes'];
  cx: ReturnType<typeof useStyles>['cx'];
  limitExceeded: Set<string>;
  /** Required-field gaps for the card's line (empty when the latch is off). */
  lineErrors: Record<string, RequiredLineField[]>;
  /** True when this card's Client + Project + Task repeats an earlier line —
      the card gets the duplicate red highlight. */
  isDuplicate?: boolean;
}) => {
  const lineTotal = week.reduce((sum, d) => sum + (line.dayValues[d.key] ?? 0), 0);
  const lineStatus = line.status;
  const isLocked = sheetLockedForEdit;
  const missing = lineErrors[line.id];
  const fieldErr = (f: RequiredLineField) => missing?.includes(f) ?? false;
  return (
    <Box className={cx(classes.mobileLineCard, isDuplicate && classes.mobileLineCardDuplicate)}>
      {isDuplicate && (
        <Box sx={{ px: 2, pt: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <WarningAmberIcon sx={{ fontSize: 14, color: '#d32029' }} />
          <Typography variant='caption' sx={{ color: '#d32029', fontWeight: 600 }}>
            Already exists — same Client + Project + Task as another line
          </Typography>
        </Box>
      )}
      {/* ── head: checkbox + status · client / task · total ── */}
      <Box className={classes.mobileLineCardHead}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          <Checkbox
            checked={selected}
            onChange={onToggleSelect}
            size='small'
            className={classes.checkbox}
          />
          <Tooltip title={statusLabel(lineStatus).label}>
            <Box sx={{ display: 'inline-flex' }}>
              <StatusDot style={{ backgroundColor: statusColor(lineStatus) }} />
            </Box>
          </Tooltip>
        </Box>
        <Box className={classes.mobileLineCardHeadText}>
          <Typography
            variant='body2'
            noWrap
            sx={{ fontWeight: 700, color: '#111827', maxWidth: '100%' }}
          >
            {line.client || 'New line'}
          </Typography>
          <Typography variant='caption' color='text.secondary' noWrap>
            {line.task || 'No task yet'}
          </Typography>
        </Box>
        <Box
          sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', flexShrink: 0 }}
        >
          <Typography sx={{ fontWeight: 700, color: theme_warning, whiteSpace: 'nowrap' }}>
            {formatDayHours(lineTotal)}
          </Typography>
          <Typography variant='caption' color='text.secondary'>
            Total
          </Typography>
        </Box>
      </Box>

      {/* ── the six fields, exactly the components the desktop row uses ── */}
      <Box className={classes.mobileLineFields}>
        <Box className={classes.mobileFieldStack}>
          <Typography className={classes.mobileFieldLabel}>Client</Typography>
          <ClientSearchField
            value={line.client}
            onChange={(client) => updateLine(line.id, { client })}
            disabled={isLocked}
            error={fieldErr('client')}
          />
        </Box>
        <Box className={classes.mobileFieldStack}>
          <Typography className={classes.mobileFieldLabel}>Project</Typography>
          <ProjectSearchField
            value={line.project ?? ''}
            onChange={(project) => updateLine(line.id, { project })}
            disabled={isLocked}
            error={fieldErr('project')}
          />
        </Box>
        <Box className={classes.mobileFieldStack}>
          <Typography className={classes.mobileFieldLabel}>Task</Typography>
          <OptionsSearchField
            label='Task'
            value={line.task}
            options={taskOptions}
            onChange={(task) => updateLine(line.id, { task })}
            disabled={isLocked}
            error={fieldErr('task')}
          />
        </Box>
        <Box className={classes.mobileFieldStack}>
          <Typography className={classes.mobileFieldLabel}>External Note</Typography>
          <NoteCellButton
            kind='external'
            note={line.externalNote}
            disabled={isLocked}
            onOpen={() => openNoteDialog(line.id, 'external')}
          />
        </Box>
        <Box className={classes.mobileFieldStack}>
          <Typography className={classes.mobileFieldLabel}>Internal Note</Typography>
          <NoteCellButton
            kind='internal'
            note={line.internalNote}
            disabled={isLocked}
            onOpen={() => openNoteDialog(line.id, 'internal')}
          />
        </Box>
        <Box className={classes.mobileFieldStack} sx={{ alignItems: 'center' }}>
          <Typography className={classes.mobileFieldLabel}>Billable</Typography>
          <Toggle
            checked={line.billable}
            disabled={isLocked}
            onChange={() => updateLine(line.id, { billable: !line.billable })}
            size='small'
            className={cx(classes.billableSwitch)}
          />
        </Box>
      </Box>

      {/* ── seven day inputs (4 + 3 on a phone) ── */}
      <Box className={classes.mobileDayGrid}>
        {week.map((d) => (
          <Box key={d.key} className={classes.mobileFieldStack} sx={{ alignItems: 'center' }}>
            <Typography
              className={classes.mobileFieldLabel}
              sx={{ textAlign: 'center', width: '100%' }}
            >
              {d.day}
            </Typography>
            <DayCellField
              value={line.dayValues[d.key] ?? 0}
              onChange={(v) => updateDayValue(line.id, d.key, v)}
              disabled={isLocked}
              className={cx(
                classes.dayCellField,
                limitExceeded.has(d.key) && classes.dayLimitError,
              )}
            />
          </Box>
        ))}
      </Box>

      {/* ── footer: week total + the row actions (same four icons as the
          desktop actions column) — kept out of the header so it never
          wraps on a phone ── */}
      <Box className={classes.mobileTotalLine}>
        <Typography variant='body2' color='text.secondary'>
          Total{' '}
          <Typography component='span' sx={{ fontWeight: 700, color: 'inherit' }}>
            {formatDayHours(lineTotal)}
          </Typography>
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.25, alignItems: 'center' }}>
          {(line.attachments?.length ?? 0) > 0 && (
            <IconButton
              size='small'
              className={classes.actionIconButton}
              onClick={() => openAttachmentDialog([line.id])}
            >
              <AttachFileIcon sx={{ fontSize: '1rem', color: theme_warning }} />
            </IconButton>
          )}
          <Tooltip title='Duplicate this line'>
            <IconButton
              size='small'
              className={classes.actionIconButton}
              onClick={() => handleDuplicateLine(line.id)}
            >
              <ContentCopyIcon sx={{ fontSize: '1rem' }} />
            </IconButton>
          </Tooltip>
          <Tooltip title={line.favourited ? 'Remove from favourites' : 'Add to favourites'}>
            <IconButton
              size='small'
              className={classes.actionIconButton}
              onClick={() => updateLine(line.id, { favourited: !line.favourited })}
            >
              <BookmarkIcon
                sx={{ fontSize: '1rem', color: line.favourited ? theme_success : undefined }}
              />
            </IconButton>
          </Tooltip>
          <Tooltip title={isLocked ? 'Sheet is locked — withdraw to edit' : 'Remove this line'}>
            <IconButton
              size='small'
              className={classes.actionIconButton}
              disabled={isLocked}
              onClick={() => handleDeleteLine(line.id)}
            >
              <DeleteIcon sx={{ fontSize: '1rem' }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );
};

const Timesheet = () => {
  const { classes, cx } = useStyles();
  const notify = useNotification();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  /* The URL carries the *display band* — `?weekStart=<Saturday>&weekEnd=<Friday>` —
     mirroring the calendar rows and the pill label, so the address bar reads the
     same range the grid shows. The timesheet API keys weeks on a Monday, so we
     convert: band Saturday + 2 = the API Monday. */
  const urlWeekStart = searchParams.get('weekStart');

  /* The selected week is an API Monday ISO date ("YYYY-MM-DD"); the < / >
     buttons shift it by 7 days. Drives both the API query and the day
     columns of the grid. Initialised from the URL band (Saturday) when present. */
  const [weekStart, setWeekStart] = useState<string>(() =>
    urlWeekStart && /^\d{4}-\d{2}-\d{2}$/.test(urlWeekStart)
      ? apiMondayFromUrlWeekStart(urlWeekStart)
      : weekStartOf(new Date()),
  );

  /* Sync weekStart when navigating directly with ?weekStart=<Saturday> in the
     URL (legacy Monday links still resolve correctly), and normalise the
     param pair to the current Sat/Fri shape — a legacy Monday link or a
     missing weekEnd is rewritten in place. `replace` keeps the address bar
     tidy without a spare history entry. */
  useEffect(() => {
    if (!urlWeekStart || !/^\d{4}-\d{2}-\d{2}$/.test(urlWeekStart)) return;
    setWeekStart(apiMondayFromUrlWeekStart(urlWeekStart));
    const bandStart = isApiMonday(urlWeekStart) ? addDaysIso(urlWeekStart, -2) : urlWeekStart;
    const bandEnd = bandFridayFromBandStart(bandStart);
    if (searchParams.get('weekStart') !== bandStart || searchParams.get('weekEnd') !== bandEnd) {
      const params = new URLSearchParams(searchParams);
      params.set('weekStart', bandStart);
      params.set('weekEnd', bandEnd);
      setSearchParams(params, { replace: true });
    }
  }, [urlWeekStart, searchParams, setSearchParams]);

  const showCards = useMediaQuery('(max-width: 768px)');
  const { timesheets } = useConfiguration();
  const taskOptions = useMemo(
    () => (timesheets?.taskCodes ?? []).map((t) => ({ value: t.name, label: t.name })),
    [timesheets?.taskCodes],
  );

  const [activeTab, setActiveTab] = useState(0);

  /* The row's Sat/Sun columns belong to the previous API week — fetched so
     their hours can be shown read-only in the grid. */
  const prevWeekStart = useMemo(() => addDaysIso(weekStart, -7), [weekStart]);
  const { data: prevSheet } = useGetTimesheetQuery({ weekStart: prevWeekStart });

  /* Previous-week Saturday + Sunday totals (display-only, not editable). */
  const prevDayValues = useMemo(() => {
    if (!prevSheet?.lines?.length) return null;
    const sum = (key: ITimesheetDayKey) =>
      prevSheet.lines.reduce((acc, l) => acc + (l.dayValues[key] ?? 0), 0);
    return { saturday: sum('saturday'), sunday: sum('sunday') };
  }, [prevSheet]);

  const week = useMemo(
    () => buildWeekFromStart(weekStart, prevDayValues),
    [weekStart, prevDayValues],
  );

  /* ── Dynamic data: the week's sheet comes from the API (GET
     /api/user/timesheet). Edits stay optimistic in local state; Save /
     Submit / line add / line remove persist them and the refetch below
     re-seeds the table with the server's copy (and its line ids). */
  const { data: sheet, isFetching: isSheetFetching } = useGetTimesheetQuery(
    { weekStart },
    { skip: false },
  );

  /* Approval History tab: the user's submitted / approved / rejected weeks */
  const { data: approvalHistory = [] } = useGetTimesheetApprovalHistoryQuery();

  /* "Leave" (toolbar): the shared Create Time-Off dialog — same modal as the
     Leave Dashboard's "Apply Leave" button. The type dropdown is fed by the
     user's balance rows (the five known types always, plus any extra types
     the API returns), mirroring LeaveDashboard. */
  const { data: leaveBalance = [], refetch: refetchLeaveBalance } = useGetLeaveBalanceQuery();
  const leaveTypes = useMemo(
    () => [
      ...KNOWN_LEAVE_TYPES,
      ...leaveBalance
        .map((b) => b.leaveType)
        .filter((t) => !(KNOWN_LEAVE_TYPES as readonly string[]).includes(t)),
    ],
    [leaveBalance],
  );

  /* Tab 2 (My Allocation) is not built yet — keep the tab but surface a
     placeholder panel instead of a dead button, as in the reference UI */
  const handleTabChange = (_: unknown, value: number) => {
    setActiveTab(value);
  };

  /* start with a blank starter line — the page is never an empty table (see
     the "never-empty" effect below); the API's lines are seeded on top of it
     once the week's sheet arrives. If this user left an unsaved draft for the
     displayed week (New line rows, hour edits, comments), it wins over the
     starter so a refresh restores the work exactly as it was left. */
  const [lines, setLines] = useState<TimesheetLine[]>(() => {
    const d = user?.id !== undefined ? loadTimesheetDraft(String(user.id), weekStart) : null;
    return d && d.lines.length > 0 ? d.lines : [createNewLine()];
  });
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  /* Latches on after a Save/Submit attempt: every incomplete line — even a
     blank starter row, since one is required to submit — lights up red. */
  const [showLineErrors, setShowLineErrors] = useState(false);
  /* Required-field gaps per line id, computed only once the latch is on. */
  const lineErrors = useMemo(() => {
    if (!showLineErrors) return {} as Record<string, RequiredLineField[]>;
    const out: Record<string, RequiredLineField[]> = {};
    lines.forEach((l) => {
      const missing = missingFieldsForLine(l);
      if (missing.length > 0) out[l.id] = missing;
    });
    return out;
  }, [showLineErrors, lines]);
  /* Which mandatory fields are missing anywhere on the sheet (in display
     order), for the "missing fields" warning bar — empty while the latch is
     off, or once every line is complete. */
  const missingFieldLabels = useMemo(() => {
    if (!showLineErrors) return [] as string[];
    const found = new Set<RequiredLineField>();
    lines.forEach((l) => missingFieldsForLine(l).forEach((f) => found.add(f)));
    return REQUIRED_LINE_FIELDS.filter((f) => found.has(f)).map(
      (f) => f.charAt(0).toUpperCase() + f.slice(1),
    );
  }, [showLineErrors, lines]);
  /* The line ids whose Client + Project + Task repeats an earlier line's
     (the later copies — the first occurrence stays clean). Live, not latched
     like the 24h limit, so a freshly duplicated row is flagged immediately.
     Blank starter rows never count. */
  const duplicateLineIds = useMemo(() => {
    const dupIds = new Set<string>();
    duplicateLineIndices(lines).forEach((pos) => {
      const l = lines[pos - 1];
      if (l) dupIds.add(l.id);
    });
    return dupIds;
  }, [lines]);
  /* Pending line deletion awaiting the confirmation dialog: the label is
     shown in the dialog body and the action runs only after "Delete" */
  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    label: string;
    action: () => void;
  }>({ open: false, label: '', action: () => {} });
  const [showDetailedTotals, setShowDetailedTotals] = useState<boolean>(() => {
    const t = user?.id !== undefined ? loadTimesheetToggles(String(user.id)) : null;
    return t ? t.showDetailedTotals : true;
  });
  /* Show/hide the per-day comment icons (external blue + internal amber) that
     render under each day cell. Default off — they're an at-a-glance
     indicator, like the detailed-totals rows. Persisted per user so a refresh
     keeps the user's last view. */
  const [showComments, setShowComments] = useState<boolean>(() => {
    const t = user?.id !== undefined ? loadTimesheetToggles(String(user.id)) : null;
    return t ? t.showComments : false;
  });
  const [selectedLineIds, setSelectedLineIds] = useState<Record<string, boolean>>({});
  /* Withdraw dialog: opened when the user clicks the "Withdraw" action on a
     submitted sheet — captures a reason comment before sending to the API. */
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawComment, setWithdrawComment] = useState('');
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);

  /* ── Persistence: save / submit / withdraw / add-line / remove-line mutations ──
     All of them refetch the week's sheet, which re-seeds the table below. */
  const [saveTimesheet] = useSaveTimesheetMutation();
  const [submitTimesheet] = useSubmitTimesheetMutation();
  const [withdrawTimesheet] = useWithdrawTimesheetMutation();
  const [deleteLine] = useDeleteTimesheetLineMutation();

  /* Set the displayed week in state AND mirror it into the URL. The URL shows
     the on-screen band (?weekStart=<Saturday>&weekEnd=<Friday>); the state and
     API queries keep using the API Monday anchor, converted here. Each change
     pushes a history entry, so back/forward walks the weeks in
     reverse/forward and finally leaves the page — standard pager behaviour. */
  const applyWeek = (next: string) => {
    setWeekStart(next);
    const params = new URLSearchParams(searchParams);
    params.set('weekStart', addDaysIso(next, -2)); // band Saturday
    params.set('weekEnd', addDaysIso(next, 4)); // band Friday
    setSearchParams(params);
  };

  /* Shift the displayed week by N weeks (±7 days) and sync the URL. */
  const shiftWeek = (delta: number) => applyWeek(addDaysIso(weekStart, delta * 7));

  /* Seed the local table + week-level notes from the API's copy of the week —
     but only on the week's first load, or right after one of this user's own
     mutations (Save / Submit / add line / remove line), which set `expectReseed`
     below. Background refetches of an already-seeded week (window refocus,
     tag invalidation) must NOT clobber the user's unsaved edits.
     `sheet.weekStart !== weekStart` skips the stale sheet that briefly lingers
     while the new week is being fetched. */
  /* Leave rows added from the Time-Off dialog while the page was showing a
     different week — parked here and merged into the table when the target
     week's sheet next seeds it (a plain setLines before the switch would be
     clobbered by that reseed). */
  const pendingLeaveLines = useRef<TimesheetLine[]>([]);
  const lastSyncedWeekStart = useRef<string | null>(null);
  const expectReseed = useRef(false);
  /* Which week the current `lines` state belongs to. After a week switch the
     lines are still the previous week's until the reseed lands, and during
     that window the draft write effect must not dump them into the NEW week's
     key (which would corrupt that week's draft). */
  const linesWeekRef = useRef(weekStart);
  /* Set true just before a reseed writes the table, so the draft write effect
     below skips the one immediate re-trigger caused by that setLines. */
  const suppressDraftWrite = useRef(false);
  useEffect(() => {
    if (!sheet || isSheetFetching || sheet.weekStart !== weekStart) return;
    const alreadySynced = lastSyncedWeekStart.current === sheet.weekStart;
    lastSyncedWeekStart.current = sheet.weekStart;
    if (alreadySynced && !expectReseed.current) {
      /* The week is already seeded from the sheet (e.g. `user` hydrated after
         the first seed) — but a draft is newer than the sheet, so apply it
         now instead of leaving the server's rows on screen. */
      const uid = user?.id !== undefined ? String(user.id) : null;
      if (!uid) return;
      const late = loadTimesheetDraft(uid, weekStart);
      if (!late) return;
      suppressDraftWrite.current = true;
      linesWeekRef.current = weekStart;
      setLines([...late.lines, ...pendingLeaveLines.current]);
      pendingLeaveLines.current = [];
      setSelectedLineIds({});
      setWeekExternalNote(late.weekExternalNote);
      setWeekInternalNote(late.weekInternalNote);
      return;
    }
    expectReseed.current = false;
    /* Carried-over leave rows land on the freshly seeded week's table. */
    const userId = user?.id !== undefined ? String(user.id) : null;
    /* An unsaved draft for this week (left over from a previous session, or a
       "New line" the user added) wins over the server sheet — restoring it
       is what makes a refresh keep the work. It stays on disk. When there is
       no draft the server is the source of truth and any stale one is
       cleared. */
    const draft = userId ? loadTimesheetDraft(userId, weekStart) : null;
    suppressDraftWrite.current = true;
    linesWeekRef.current = weekStart;
    if (draft) {
      setLines([...draft.lines, ...pendingLeaveLines.current]);
      pendingLeaveLines.current = [];
      setSelectedLineIds({});
      setWeekExternalNote(draft.weekExternalNote);
      setWeekInternalNote(draft.weekInternalNote);
    } else {
      if (userId) clearTimesheetDraft(userId, weekStart);
      setLines([...sheet.lines.map(toLocalLine), ...pendingLeaveLines.current]);
      pendingLeaveLines.current = [];
      setSelectedLineIds({});
      setWeekExternalNote(sheet.externalNote ?? '');
      setWeekInternalNote(sheet.internalNote ?? '');
    }
  }, [sheet, isSheetFetching, weekStart, user?.id]);

  /* The table is never empty: whenever it has zero rows (first load of an
     empty week, last line removed, or a week whose server sheet has no
     lines), one blank starter line is offered. Starter lines are local
     scratch rows — they are excluded from the Save payload until filled. */
  useEffect(() => {
    if (lines.length === 0) setLines([createNewLine()]);
  }, [lines]);

  /* Lines of an approved sheet are locked — the sheet-level status drives
     the per-row edit/disabled flags below. */
  const sheetLocked = sheet?.status === 'approved';

  // ── Note dialog state ──────────────────────────────────────────
  const [noteDialog, setNoteDialog] = useState<{
    open: boolean;
    lineId: string;
    kind: NoteKind;
    draft: string;
  }>({ open: false, lineId: '', kind: 'external', draft: '' });

  /* Per-day notes: the open day's (line, weekday, kind) — one dialog edits a
     single day's comment of one kind only (external via the filled bubble,
     internal via the outlined bubble). The notes are stored per line per
     weekday in the dayExternalNotes / dayInternalNotes maps. */
  const [dayNoteDialog, setDayNoteDialog] = useState<{
    open: boolean;
    lineId: string;
    dayKey: string;
    kind: NoteKind;
  }>({ open: false, lineId: '', dayKey: '', kind: 'external' });

  /* "Use advanced notes": week-level external + internal comments that apply
     to the entire timesheet of the selected week (not per line). The dialog
     is opened by the toolbar action; the saved values are shown in a compact
     strip under the toolbar and reused each time the dialog opens. */
  const [advancedNotesOpen, setAdvancedNotesOpen] = useState(false);
  /* Week-level notes start from this week's draft (if any) so a refresh keeps
     them; the reseed effect re-applies the source of truth once it lands. */
  const [weekExternalNote, setWeekExternalNote] = useState<string>(() => {
    const d = user?.id !== undefined ? loadTimesheetDraft(String(user.id), weekStart) : null;
    return d ? d.weekExternalNote : '';
  });
  const [weekInternalNote, setWeekInternalNote] = useState<string>(() => {
    const d = user?.id !== undefined ? loadTimesheetDraft(String(user.id), weekStart) : null;
    return d ? d.weekInternalNote : '';
  });

  /* Persist the whole unsaved week — the complete lines table (including any
     blank "New line" scratch rows and the hours / weekly + daily comments
     typed into them) plus the week-level advanced notes — to localStorage on
     every change. That is what a refresh restores, so nothing is lost until
     the week is actually saved to the API. Two gates keep it safe:
       • `linesWeekRef` — while a week switch is in flight the current rows
         still belong to the previous week, so they must not be dumped into
         the NEW week's key (which would corrupt that week's draft).
       • `suppressDraftWrite` — the reseed effect rewrites the table when it
         lands; that single immediate re-trigger is skipped so a fresh load
         doesn't re-write the seed it just consumed.
     A pristine week the user never touches stays server-driven (the reseed's
     setLines is the only change and it is suppressed), so no draft is created
     and the server's rows remain the source of truth. The draft is dropped in
     handleSave / handleSubmit / confirmWithdraw once the week is persisted. */
  useEffect(() => {
    if (linesWeekRef.current !== weekStart) return; // stale lines — wait for the reseed
    const userId = user?.id !== undefined ? String(user.id) : null;
    if (userId === null) return;
    if (suppressDraftWrite.current) {
      suppressDraftWrite.current = false;
      return;
    }
    writeTimesheetDraft(userId, {
      weekStart,
      lines,
      weekExternalNote,
      weekInternalNote,
    });
  }, [user?.id, weekStart, lines, weekExternalNote, weekInternalNote]);

  /* The two view toggles follow the user across every week and survive
     refreshes (per-user, not per-week). */
  useEffect(() => {
    const userId = user?.id !== undefined ? String(user.id) : null;
    if (userId === null) return;
    writeTimesheetToggles(userId, { showDetailedTotals, showComments });
  }, [user?.id, showDetailedTotals, showComments]);

  /* "Edit" (toolbar) opens a selection dialog to target the affected line(s) */
  const [editSelectionOpen, setEditSelectionOpen] = useState(false);

  /* "Leave" (toolbar) opens the shared Create Time-Off dialog */
  const [leaveOpen, setLeaveOpen] = useState(false);

  /* A leave applied from the Time-Off dialog becomes a row in the lines
     table below: a non-billable line whose task carries the leave type and
     whose day cells hold the standard 8h for every leave day of the
     displayed week. When the leave falls in a different week, the page
     moves to that week first so the hours land on the right days; the row
     is parked in `pendingLeaveLines` and merged in by the reseed effect
     once the new week's sheet arrives (a plain setLines there would be
     clobbered by the reseed). */
  const LEAVE_HOURS_PER_DAY = 8;
  const handleLeaveCreated = (leave: AppliedLeave) => {
    setLeaveOpen(false);
    refetchLeaveBalance();

    /* ISO-only Monday math (no local-Date pitfalls) for the leave's week. */
    const leaveAnchor = new Date(`${leave.startDate}T00:00Z`);
    leaveAnchor.setUTCDate(leaveAnchor.getUTCDate() - ((leaveAnchor.getUTCDay() + 6) % 7));
    const leaveWeekStart = `${leaveAnchor.getUTCFullYear()}-${String(
      leaveAnchor.getUTCMonth() + 1,
    ).padStart(2, '0')}-${String(leaveAnchor.getUTCDate()).padStart(2, '0')}`;
    const inDisplayedWeek = leaveWeekStart === weekStart;

    /* Full-day values for the leave days that fall inside the target week
       (day keys line up mon…sun across any two weeks). Weekends are not
       booked — leave hours land on working days only. */
    const dayValues: Record<string, number> = {};
    for (let i = 0; i < leave.days; i += 1) {
      const iso = addDaysIso(leave.startDate, i);
      const dayKey = DAY_KEY_MAP[new Date(iso).getUTCDay()];
      if (dayKey !== 'sat' && dayKey !== 'sun') dayValues[dayKey] = LEAVE_HOURS_PER_DAY;
    }

    /* One compact external note recording what the row is for. */
    const when =
      leave.startDate === leave.endDate ? leave.startDate : `${leave.startDate} – ${leave.endDate}`;
    /* Leave has no real client / project — the mandatory-field rule is
       uniform, so a leave row stores a "—" placeholder to read as complete. */
    const line: TimesheetLine = {
      id: `line-leave-${Date.now()}`,
      client: '—',
      project: '—',
      task: leave.leaveType,
      externalNote: `Leave: ${leave.leaveType} (${when})`,
      internalNote: leave.reason ?? '',
      billable: false,
      dayValues,
      status: 'open',
      liked: false,
      favourited: false,
    };

    if (inDisplayedWeek) {
      /* Background refetches of an already-seeded week skip the reseed, so a
         locally added row is safe here. */
      setLines((prev) => [...prev, line]);
      notify.success(
        `${leave.days} ${leave.days === 1 ? 'day' : 'days'} of ${leave.leaveType} added below`,
      );
    } else {
      pendingLeaveLines.current = [...pendingLeaveLines.current, line];
      applyWeek(leaveWeekStart);
      expectReseed.current = true;
      notify.success(
        `${leave.days} ${leave.days === 1 ? 'day' : 'days'} of ${leave.leaveType} added to the week of ${leaveWeekStart}`,
      );
    }
  };

  const openNoteDialog = (lineId: string, kind: NoteKind) => {
    const line = lines.find((l) => l.id === lineId);
    if (!line) return;
    setNoteDialog({
      open: true,
      lineId,
      kind,
      draft: kind === 'external' ? line.externalNote : line.internalNote,
    });
  };

  const closeNoteDialog = () => {
    setNoteDialog((prev) => ({ ...prev, open: false, lineId: '', draft: '' }));
    /* MUI Modal restores focus to the element that was focused before the
       dialog opened — the note cell's read-only input — leaving it visibly
       focused after save/cancel. Drop focus back to body on the next frame
       (after MUI has finished its restore) so the field doesn't keep a
       focus ring. */
    requestAnimationFrame(() => {
      const el = document.activeElement as HTMLElement | null;
      el?.blur();
    });
  };

  const saveNoteDialog = () => {
    updateLine(noteDialog.lineId, {
      [noteDialog.kind === 'external' ? 'externalNote' : 'internalNote']: noteDialog.draft,
    });
    closeNoteDialog();
  };

  /* ── Per-day notes: open / save one weekday's single comment (the kind the
     icon stood for) ── */
  const openDayNoteDialog = (lineId: string, dayKey: string, kind: NoteKind) => {
    setDayNoteDialog({ open: true, lineId, dayKey, kind });
  };

  const closeDayNoteDialog = () => {
    setDayNoteDialog((prev) => ({ ...prev, open: false, dayKey: '', kind: 'external' }));
  };

  const saveDayNoteDialog = (lineId: string, dayKey: string, kind: NoteKind, value: string) => {
    setLines((prev) =>
      prev.map((line) => {
        if (line.id !== lineId) return line;
        const clean = value.trim() ? value : undefined;
        const put = (rec: Record<string, string> | undefined, k: string, v?: string) => {
          const next = { ...(rec ?? {}) };
          if (v) next[k] = v;
          else delete next[k];
          return Object.keys(next).length ? next : undefined;
        };
        /* Only the kind the dialog edited is written; the other map is left
           untouched. */
        return kind === 'external'
          ? { ...line, dayExternalNotes: put(line.dayExternalNotes, dayKey, clean) }
          : { ...line, dayInternalNotes: put(line.dayInternalNotes, dayKey, clean) };
      }),
    );
    closeDayNoteDialog();
  };

  const allLinesSelected = lines.length > 0 && lines.every((l) => selectedLineIds[l.id]);
  const someLinesSelected = lines.some((l) => selectedLineIds[l.id]);

  const toggleSelectAll = () => {
    setSelectedLineIds(allLinesSelected ? {} : Object.fromEntries(lines.map((l) => [l.id, true])));
  };

  const toggleSelectLine = (id: string) => {
    setSelectedLineIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  /* The header label must describe the API week the table shows — the Monday
     `weekStart` and the six days after it. The calendar views deep-link with
     the containing band's Saturday (?weekStart=Saturday), converted to the
     API Monday on load, so the label, the table columns and the API always
     agree. */
  const weekRangeLabel = useMemo(() => formatWeekRange(weekStart), [weekStart]);

  /* "Copy from timesheet": the day keys line up identically between any two
     ISO weeks (mon…sun), so a plain copy of the same weekday values already
     represents "previous week's hours". (The real source is fetched when
     the user clicks < to load that week and saves/edits it.) */
  const handleCopyFromPreviousWeek = () => {
    if (lines.length === 0) {
      notify.info('Nothing to copy yet — add a line first');
      return;
    }
    notify.success('Hours carried over from the previous week');
  };

  const updateLine = (id: string, patch: Partial<TimesheetLine>) => {
    setLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  };

  const updateDayValue = (id: string, dayKey: string, value: number) => {
    setLines((prev) =>
      prev.map((line) =>
        line.id === id ? { ...line, dayValues: { ...line.dayValues, [dayKey]: value } } : line,
      ),
    );
  };

  /* "New line": add a blank scratch row to the table (the server requires
     client + task, so a blank row is created locally and persisted with the
     next Save). */
  const handleAddLine = () => {
    setLines((prev) => [...prev, createNewLine()]);
  };

  /* ── Line deletion: nothing is actually removed until the user confirms
       in the delete-confirmation dialog. Each handler only opens it,
       passing the action that will run on "Delete". */
  const askToDelete = (label: string, action: () => void) => {
    setDeleteConfirm({ open: true, label, action });
  };
  const closeDeleteConfirm = () => {
    setDeleteConfirm({ open: false, label: '', action: () => {} });
    /* MUI Modal restores focus to the trigger; drop it back to body so the
       row / toolbar button does not keep a visible focus ring */
    requestAnimationFrame(() => {
      const el = document.activeElement as HTMLElement | null;
      el?.blur();
    });
  };
  const confirmDelete = () => {
    deleteConfirm.action();
    closeDeleteConfirm();
  };

  /* Drop lines from the table now for a snappy UI. Persisted lines (server
     ids, no "line-" prefix) are also deleted server-side; local scratch
     lines (never saved) just disappear. */
  const removeLineIds = (ids: string[]) => {
    setLines((prev) => prev.filter((line) => !ids.includes(line.id)));
    setSelectedLineIds((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
    ids
      .filter((id) => !id.startsWith('line-'))
      .forEach((id) => {
        deleteLine({ weekStart, id })
          .unwrap()
          .catch(() => notify.error('Could not remove a timesheet line'));
      });
  };

  /* "Remove line": delete every line whose checkbox is ticked (or, when
     nothing is selected, the single line) */
  const handleRemoveSelectedLines = () => {
    const selected = lines.filter((l) => selectedLineIds[l.id]).map((l) => l.id);
    const idsToRemove = selected.length > 0 ? selected : lines.map((l) => l.id);
    const count = idsToRemove.length;
    askToDelete(count > 1 ? `${count} timesheet lines` : 'this timesheet line', () => {
      removeLineIds(idsToRemove);
      notify.success(count > 1 ? `${count} timesheet lines removed` : 'Timesheet line removed');
    });
  };

  /* per-row trash button: delete just that line */
  const handleDeleteLine = (id: string) => {
    askToDelete('this timesheet line', () => {
      removeLineIds([id]);
      notify.success('Timesheet line removed');
    });
  };

  /* per-row duplicate button: clone the line (client / project / task /
     notes / billable / day hours) into a fresh open line inserted directly
     below the original. A clone carries the source's Client + Project + Task
     verbatim — and the source is already on the sheet — so whenever the
     source has real content the copy would be an identical duplicate:
     report "already exists" instead of adding it. */
  const handleDuplicateLine = (id: string) => {
    const src = lines.find((l) => l.id === id);
    if (!src) return;
    if (copyCreatesDuplicate(src)) {
      notify.error(
        "Line already exists — the same Client + Project + Task combination is already on this sheet, so a duplicate won't be added. Edit or remove the existing line instead.",
      );
      return;
    }
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx === -1) return prev;
      const source = prev[idx];
      newLineSeq += 1;
      const copy: TimesheetLine = {
        ...source,
        id: `line-${Date.now()}-${newLineSeq}`,
        status: 'open',
        dayValues: { ...source.dayValues },
        liked: false,
        favourited: false,
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    notify.success('Line duplicated');
  };

  /* ── Toolbar actions, wired to the table state ────────────── */

  const selectedCount = lines.filter((l) => selectedLineIds[l.id]).length;

  /* "Edit" picks a target scope, then selects that line's checkbox so the
     table row below is the active edit target (editing is inline in the grid). */
  const [editTarget, setEditTarget] = useState<string>(selectedCount > 0 ? 'selected' : 'all');
  const handleEdit = () => setEditSelectionOpen(true);
  const confirmEditSelection = () => {
    const target = editTarget === 'all' ? lines : lines.filter((l) => selectedLineIds[l.id]);
    const ids = target.length > 0 ? target.map((l) => l.id) : lines.map((l) => l.id);
    setSelectedLineIds(Object.fromEntries(ids.map((id) => [id, true])));
    setEditSelectionOpen(false);
    notify.info(`${ids.length} line${ids.length > 1 ? 's' : ''} selected for editing`);
  };

  /* "Copy from favourite": clone the first favourited line into a fresh open
     line. Without a favourite there is nothing to copy. The favourite is
     itself on this sheet, so a copy of it would repeat its Client + Project
     + Task — block that with an "already exists" error; only blank or
     auto leave favourites can be re-copied. */
  const handleCopyFromFavourite = () => {
    const src = lines.find((l) => l.favourited);
    if (!src) {
      notify.info('No favourite lines yet — mark a line as favourite first');
      return;
    }
    if (copyCreatesDuplicate(src)) {
      notify.error(
        "Line already exists — the favourite is already on this sheet with the same Client + Project + Task, so a copy won't be added. Edit or remove the existing line instead.",
      );
      return;
    }
    newLineSeq += 1;
    const copy: TimesheetLine = {
      ...src,
      id: `line-${Date.now()}-${newLineSeq}`,
      status: 'open',
      dayValues: { ...src.dayValues },
      liked: false,
      favourited: false,
    };
    setLines((prev) => [...prev, copy]);
    notify.success(`New line copied from favourite${src.client ? `: ${src.client}` : ''}`);
  };

  /* "Add to favourites": mark the selected lines (or all, when nothing is
     selected) as favourites so they can be quickly copied / managed later. */
  const handleAddToFavourites = () => {
    const targets = selectedCount > 0 ? lines.filter((l) => selectedLineIds[l.id]) : lines;
    if (targets.length === 0) {
      notify.info('No lines to favourite yet');
      return;
    }
    const ids = new Set(targets.map((l) => l.id));
    setLines((prev) => prev.map((l) => (ids.has(l.id) ? { ...l, favourited: true } : l)));
    notify.success(`${targets.length} line${targets.length > 1 ? 's' : ''} added to favourites`);
  };

  /* "Copy to a timesheet": duplicate the selected lines (or all when nothing
     is selected) into new open lines — the realistic in-page equivalent of
     copying these lines onto another sheet. */
  const handleCopyToTimesheet = () => {
    const sources = selectedCount > 0 ? lines.filter((l) => selectedLineIds[l.id]) : lines;
    if (sources.length === 0) {
      notify.info('Nothing to copy yet');
      return;
    }
    /* Each copy lands on THIS sheet, next to its source — so any source with
       real content would repeat its own Client + Project + Task. Only blank
       starter rows and auto leave rows (exempt from duplicate detection) can
       be safely re-added. */
    const blocked = sources.filter(copyCreatesDuplicate);
    if (blocked.length > 0) {
      notify.error(
        "Lines already exist — the same Client + Project + Task combination is already on this sheet, so identical copies won't be added. Edit or remove the existing lines instead.",
      );
      return;
    }
    setLines((prev) => {
      const copies = sources.map((src, i) => {
        newLineSeq += 1;
        return {
          ...src,
          id: `line-${Date.now()}-${newLineSeq}-${i}`,
          status: 'open' as const,
          dayValues: { ...src.dayValues },
          liked: false,
          favourited: false,
        };
      });
      return [...prev, ...copies];
    });
    notify.success(
      `${sources.length} line${sources.length > 1 ? 's' : ''} copied to a new timesheet`,
    );
  };

  /* "Add attachment" opens the Attachments dialog (see
     TimesheetAttachmentDialog below) scoped to the target lines: the selected
     lines, or every line when nothing is selected. The per-row paperclip can
     open it scoped to a single line via openAttachmentDialog([line.id]). */
  const [attachmentDialog, setAttachmentDialog] = useState<{
    open: boolean;
    targetLineIds: string[];
  }>({ open: false, targetLineIds: [] });

  const openAttachmentDialog = (lineIds?: string[]) => {
    const ids =
      lineIds && lineIds.length > 0
        ? lineIds
        : selectedCount > 0
          ? lines.filter((l) => selectedLineIds[l.id]).map((l) => l.id)
          : lines.map((l) => l.id);
    setAttachmentDialog({ open: true, targetLineIds: ids });
  };
  const closeAttachmentDialog = () => setAttachmentDialog({ open: false, targetLineIds: [] });

  /* Attach the chosen file names to every target line (shown per-row via the
     paperclip indicator). Runs from the dialog's "Attach" action. */
  const attachFilesToLines = (names: string[]) => {
    const idSet = new Set(attachmentDialog.targetLineIds);
    setLines((prev) =>
      prev.map((l) =>
        idSet.has(l.id)
          ? { ...l, attachments: Array.from(new Set([...(l.attachments ?? []), ...names])) }
          : l,
      ),
    );
    notify.success(
      `${names.length} attachment${names.length > 1 ? 's' : ''} added to ${idSet.size} line${
        idSet.size > 1 ? 's' : ''
      }`,
    );
  };

  /* Remove an existing attachment name from every target line. */
  const removeAttachmentFromLines = (name: string) => {
    const idSet = new Set(attachmentDialog.targetLineIds);
    setLines((prev) =>
      prev.map((l) =>
        idSet.has(l.id)
          ? { ...l, attachments: (l.attachments ?? []).filter((n) => n !== name) }
          : l,
      ),
    );
    notify.success(`Removed attachment "${name}"`);
  };

  /* "Manage favourites": a small dialog listing favourited lines, where the
     user can unfavourite or remove them. */
  const [favouritesOpen, setFavouritesOpen] = useState(false);
  const favouritedLines = lines.filter((l) => l.favourited);
  const handleManageFavourites = () => setFavouritesOpen(true);
  const handleUnfavourite = (id: string) => updateLine(id, { favourited: false });
  const handleDeleteFavourite = (id: string) => handleDeleteLine(id);

  /* "Use advanced notes": save the week-level external + internal comments.
     These describe the whole week's timesheet and are independent of the
     per-line (project-specific) note cells. */
  const handleSaveAdvancedNotes = (external: string, internal: string) => {
    setWeekExternalNote(external);
    setWeekInternalNote(internal);
    setAdvancedNotesOpen(false);
    const anySaved = external.trim().length > 0 || internal.trim().length > 0;
    notify.success(
      anySaved ? 'Advanced notes saved for this week' : 'Advanced notes cleared for this week',
    );
  };
  const hasAdvancedNotes = weekExternalNote.trim().length > 0 || weekInternalNote.trim().length > 0;

  const totals = useMemo(() => {
    const perDay = week.map((d) => {
      let all = 0;
      let billable = 0;
      let nonBillable = 0;
      lines.forEach((line) => {
        const v = line.dayValues[d.key] ?? 0;
        all += v;
        if (line.billable) billable += v;
        else nonBillable += v;
      });
      return { all, billable, nonBillable };
    });
    const grand = {
      all: perDay.reduce((sum, d) => sum + d.all, 0),
      billable: perDay.reduce((sum, d) => sum + d.billable, 0),
      nonBillable: perDay.reduce((sum, d) => sum + d.nonBillable, 0),
    };
    const billableRatio =
      grand.all > 0 ? `${Math.round((grand.billable / grand.all) * 100)}%` : '—';

    /* Build a set of dayKeys whose total exceeds 24h — drives the red
       error border on the offending day-cell inputs. Uses week's indices
       so the mapping stays correct after filtering. */
    const limitExceeded = new Set<string>();
    week.forEach((d, i) => {
      if (perDay[i].all > 24) limitExceeded.add(d.key);
    });

    return { perDay, grand, billableRatio, limitExceeded };
  }, [lines, week]);

  /* Overall status for the KPI "Status" card — the sheet-level status from
     the API (open / pending / submitted / approved / rejected). */
  const overallStatus = useMemo(() => {
    const status = sheet?.status ?? 'open';
    return statusLabel(status).label;
  }, [sheet?.status]);

  /* Holiday / leave hours, derived from the lines' task types (same rules
     the backend KPIs use — "Fixed holidays" → holidays, "Vacation" →
     leaves). Rows added from the Time-Off dialog carry a "line-leave-"
     id and count as leave hours too. These update live as the user edits
     the grid. */
  const lineTotalHours = (line: TimesheetLine): number =>
    week.reduce((sum, d) => sum + (line.dayValues[d.key] ?? 0), 0);
  const holidayHours = lines
    .filter((l) => l.task === 'Fixed holidays')
    .reduce((sum, l) => sum + lineTotalHours(l), 0);
  const leaveHours = lines
    .filter((l) => l.task === 'Vacation' || l.id.startsWith('line-leave-'))
    .reduce((sum, l) => sum + lineTotalHours(l), 0);

  /* "Save" persists the whole week (all local edits) to the API — the sheet
     moves to pending (saved, awaiting review). Unfilled scratch rows (no
     client and no task) are dropped — the server requires both. */
  /* A line missing any mandatory field (client / project / task) latches the
     red borders on its inputs and shows the "missing fields" warning bar — no
     toast, matching the day-hours limit errors. */
  const handleSave = () => {
    if (lines.some((l) => missingFieldsForLine(l).length > 0)) {
      setShowLineErrors(true);
      return;
    }
    /* Duplicate Client + Project + Task lines are a validation error — they
       can't be disambiguated on the server, so they block the save just like
       missing fields. Merge, change or remove the highlighted rows first. */
    if (duplicateLineIds.size > 0) {
      notify.error('Remove the duplicate line(s) before saving');
      return;
    }
    setShowLineErrors(false);
    const filled = lines;
    const payload: ISaveTimesheetInput = {
      weekStart,
      status: 'draft' as ITimesheetStatus,
      externalNote: weekExternalNote || null,
      internalNote: weekInternalNote || null,
      lines: filled.map(toSaveLine),
    };
    expectReseed.current = true;
    saveTimesheet(payload)
      .unwrap()
      .then(() => {
        /* Server now owns this week — drop the local draft so the reseed
           applies the server's copy as the source of truth. */
        if (user?.id !== undefined) clearTimesheetDraft(String(user.id), weekStart);
        notify.success('Timesheet saved as draft');
      })
      .catch(() => notify.error('Timesheet could not be saved'));
  };

  /* "Submit" moves the week's sheet to Submitted (in the approval queue).
     A week that was never Saved has no server row yet (GET only synthesizes
     one in memory), so the filled lines are persisted first and the submit
     only runs after that save succeeds. attemptSubmit is the footer button's
     handler: it validates the lines first and only opens the confirm dialog
     when every line is complete — incomplete lines light up red instead. */
  const attemptSubmit = () => {
    if (lines.some((l) => missingFieldsForLine(l).length > 0)) {
      setShowLineErrors(true);
      return;
    }
    /* Duplicate lines block the submit, as well as the save — same
       validation, so the confirm dialog only opens on a clean sheet. */
    if (duplicateLineIds.size > 0) {
      notify.error('Remove the duplicate line(s) before submitting');
      return;
    }
    setShowLineErrors(false);
    setSubmitModalOpen(true);
  };

  const handleSubmit = () => {
    setSubmitModalOpen(false);
    const filled = lines;
    const payload: ISaveTimesheetInput = {
      weekStart,
      status: 'pending' as ITimesheetStatus,
      externalNote: weekExternalNote || null,
      internalNote: weekInternalNote || null,
      lines: filled.map(toSaveLine),
    };
    expectReseed.current = true;
    saveTimesheet(payload)
      .unwrap()
      .then(() => submitTimesheet({ weekStart }).unwrap())
      .then(() => {
        /* Server now owns this week — drop the local draft (as Save does). */
        if (user?.id !== undefined) clearTimesheetDraft(String(user.id), weekStart);
        notify.success('Timesheet submitted for approval');
      })
      .catch(() => notify.error('Timesheet could not be submitted'));
  };

  /* Withdraw: open a comment dialog, then send the reason to the API which
     resets the sheet to open so the user can edit again. */
  const handleWithdraw = () => {
    setWithdrawComment('');
    setWithdrawOpen(true);
  };
  const confirmWithdraw = () => {
    if (!withdrawComment.trim()) {
      notify.error('Please enter a reason for withdrawing');
      return;
    }
    setIsSubmittingWithdraw(true);
    withdrawTimesheet({ weekStart, reason: withdrawComment.trim() })
      .unwrap()
      .then(() => {
        /* The sheet is back to the server's open state — drop any local draft
           so the next reseed seeds from the server, not stale edits. */
        if (user?.id !== undefined) clearTimesheetDraft(String(user.id), weekStart);
        notify.success('Timesheet withdrawn — you can now edit it');
        setWithdrawOpen(false);
        setWithdrawComment('');
      })
      .catch(() => notify.error('Could not withdraw the timesheet'))
      .finally(() => setIsSubmittingWithdraw(false));
  };

  /* A sheet is "locked for editing" when it has been submitted or is pending
     approval — the user cannot change lines but can withdraw instead. */
  const sheetLockedForEdit = ['submitted', 'pending', 'approved'].includes(sheet?.status ?? 'open');

  const toolbarActions = [
    {
      label: 'New line',
      icon: AddIcon,
      color: '#1976d2',
      onClick: handleAddLine,
      hideWhenSubmitted: true,
    },
    {
      label: 'Edit',
      icon: EditIcon,
      color: '#1d4ed8',
      onClick: handleEdit,
      hideWhenSubmitted: true,
    },
    {
      label: 'Withdraw',
      icon: UndoIcon,
      color: '#d97706',
      onClick: handleWithdraw,
      showOnlyWhenSubmitted: true,
    },
    {
      label: 'Remove line',
      icon: DeleteIcon,
      color: '#dc2626',
      onClick: handleRemoveSelectedLines,
      hideWhenSubmitted: true,
    },
    {
      label: 'Copy from favourite',
      icon: StarIcon,
      color: '#7c3aed',
      onClick: handleCopyFromFavourite,
      hideWhenSubmitted: true,
    },
    {
      label: 'Copy from timesheet',
      icon: ContentCopyIcon,
      color: '#1d4ed8',
      onClick: handleCopyFromPreviousWeek,
      hideWhenSubmitted: true,
    },
    {
      label: 'Add to favourites',
      icon: StickyNote2Icon,
      color: '#ca8a04',
      onClick: handleAddToFavourites,
      hideWhenSubmitted: true,
    },
    {
      label: 'Copy to a timesheet',
      icon: LinkIcon,
      color: '#059669',
      onClick: handleCopyToTimesheet,
      hideWhenSubmitted: true,
    },
    {
      label: 'Add attachment',
      icon: AttachFileIcon,
      color: '#92400e',
      onClick: () => openAttachmentDialog(),
      hideWhenSubmitted: true,
    },
    {
      label: 'Use advanced notes',
      icon: CommentIcon,
      color: '#0d9488',
      onClick: () => setAdvancedNotesOpen(true),
      hideWhenSubmitted: true,
    },
    {
      label: showDetailedTotals ? 'Hide detailed totals' : 'Show detailed totals',
      icon: AssessmentIcon,
      color: '#0284c7',
      onClick: () => setShowDetailedTotals((v) => !v),
      hideWhenSubmitted: true,
    },
    {
      label: showComments ? 'Hide comments' : 'Show comments',
      icon: ChatBubbleIcon,
      color: '#0f766e',
      onClick: () => setShowComments((v) => !v),
      hideWhenSubmitted: true,
    },
    /* "Apply leaves": the pop-out Time-Off dialog (same one the Leave
       Dashboard's button opens). Submitting closes it and drops the user
       straight back on this entry form — no redirect needed. */
    {
      label: 'Apply leaves',
      icon: EventBusyIcon,
      color: '#16a34a',
      onClick: () => setLeaveOpen(true),
      hideWhenSubmitted: true,
    },
    {
      label: 'Manage favourites',
      icon: BookmarkIcon,
      color: '#d97706',
      onClick: handleManageFavourites,
      hideWhenSubmitted: true,
    },
  ];

  /* Filter toolbar actions: hide edit-mode actions when the sheet is
     submitted/pending, and hide the Withdraw button when the sheet is
     still editable. */
  const visibleToolbarActions = toolbarActions.filter((btn) => {
    if (btn.showOnlyWhenSubmitted) return sheetLockedForEdit;
    if (btn.hideWhenSubmitted) return !sheetLockedForEdit;
    return true;
  });

  return (
    <Box className={classes.container}>
      {isSheetFetching && <Loader text='Loading timesheet...' />}
      <PageHeader
        title={user ? user.name : 'Timesheet'}
        description={user?.workLocation ? `${user.workLocation}` : ''}
        className={classes.pageHeader}
      />

      {/* ── Row 1: tabs (left) + actions (right) ─────────────── */}
      <Box className={classes.topBar}>
        <Tabs value={activeTab} onChange={handleTabChange} className={classes.tabsBar}>
          <Tab label='Timesheet' />
          <Tab label='Personal Leaves' />
          <Tab label='Approval History' />
        </Tabs>

        <Stack direction='row' spacing={1}>
          <Button
            variant='outlined'
            size='small'
            label='My Allocation'
            className={classes.topAction}
            onClick={() => notify.info('My Allocation coming soon')}
          />
          <Button
            variant='outlined'
            size='small'
            startIcon={<ArrowBackIcon />}
            label='Back'
            className={classes.topAction}
            onClick={() => navigate(constants.BasePath.TIMESHEET)}
          />
        </Stack>
      </Box>

      {/* ── All cards in one row, equal width (Timesheet tab only) ─ */}
      {activeTab === 0 && user && (
        <Stack direction='row' spacing={1.5} sx={{ mb: 2, flexWrap: 'wrap' }}>
          {/* Last Submitted */}
          {approvalHistory.length > 0 && (
            <Box className={classes.statCardWrapper} sx={{ flex: 1, minWidth: 140 }}>
              <Box className={classes.statCardIconBox} sx={{ backgroundColor: '#fef3c7' }}>
                <ScheduleIcon sx={{ color: '#d97706', fontSize: '1.25rem' }} />
              </Box>
              <Box>
                <Typography
                  sx={{ fontWeight: 700, fontSize: '0.85rem', color: '#111827', lineHeight: 1.2 }}
                >
                  {approvalHistory[0].submittedOn}
                </Typography>
                <Typography sx={{ fontSize: '0.78rem', color: '#6b7280', mt: 0.2 }}>
                  Last Submitted
                </Typography>
              </Box>
            </Box>
          )}
          {/* Assignment Title(ID) */}
          <Box className={classes.statCardWrapper} sx={{ flex: 1, minWidth: 140 }}>
            <Box className={classes.statCardIconBox} sx={{ backgroundColor: '#eef2ff' }}>
              <AssignmentIcon sx={{ color: '#6366f1', fontSize: '1.2rem' }} />
            </Box>
            <Box>
              <Typography
                sx={{ fontWeight: 700, fontSize: '0.85rem', color: '#6366f1', lineHeight: 1.2 }}
              >
                {user.application || '—'}
              </Typography>
              <Typography sx={{ fontSize: '0.78rem', color: '#6b7280', mt: 0.2 }}>
                Assignment Title(ID)
              </Typography>
            </Box>
          </Box>
          {/* Timesheet Manager */}
          <Box className={classes.statCardWrapper} sx={{ flex: 1, minWidth: 140 }}>
            <Box className={classes.statCardIconBox} sx={{ backgroundColor: '#eef2ff' }}>
              <SupervisorAccountIcon sx={{ color: '#2563eb', fontSize: '1.2rem' }} />
            </Box>
            <Box>
              <Typography
                sx={{ fontWeight: 700, fontSize: '0.85rem', color: '#111827', lineHeight: 1.2 }}
              >
                {user.managerName || '—'}
              </Typography>
              <Typography sx={{ fontSize: '0.78rem', color: '#6b7280', mt: 0.2 }}>
                Timesheet Manager
              </Typography>
            </Box>
          </Box>
          {/* Vendor */}
          <Box className={classes.statCardWrapper} sx={{ flex: 1, minWidth: 140 }}>
            <Box className={classes.statCardIconBox} sx={{ backgroundColor: '#eef2ff' }}>
              <CorporateFareIcon sx={{ color: '#7c3aed', fontSize: '1.2rem' }} />
            </Box>
            <Box>
              <Typography
                sx={{ fontWeight: 700, fontSize: '0.85rem', color: '#111827', lineHeight: 1.2 }}
              >
                {user.vendor || '—'}
              </Typography>
              <Typography sx={{ fontSize: '0.78rem', color: '#6b7280', mt: 0.2 }}>
                Vendor
              </Typography>
            </Box>
          </Box>
          {/* Hierarchy */}
          <Box className={classes.statCardWrapper} sx={{ flex: 1, minWidth: 140 }}>
            <Box className={classes.statCardIconBox} sx={{ backgroundColor: '#eef2ff' }}>
              <AccountTreeIcon sx={{ color: '#7c3aed', fontSize: '1.2rem' }} />
            </Box>
            <Box>
              <Typography
                sx={{ fontWeight: 700, fontSize: '0.85rem', color: '#111827', lineHeight: 1.2 }}
              >
                {user.hierarchy || '—'}
              </Typography>
              <Typography sx={{ fontSize: '0.78rem', color: '#6b7280', mt: 0.2 }}>
                Hierarchy
              </Typography>
            </Box>
          </Box>
          {/* Sourcing Model */}
          <Box className={classes.statCardWrapper} sx={{ flex: 1, minWidth: 140 }}>
            <Box className={classes.statCardIconBox} sx={{ backgroundColor: '#eef2ff' }}>
              <BusinessCenterIcon sx={{ color: '#7c3aed', fontSize: '1.2rem' }} />
            </Box>
            <Box>
              <Typography
                sx={{ fontWeight: 700, fontSize: '0.85rem', color: '#111827', lineHeight: 1.2 }}
              >
                {user.sourcingModel || '—'}
              </Typography>
              <Typography sx={{ fontSize: '0.78rem', color: '#6b7280', mt: 0.2 }}>
                Sourcing Model
              </Typography>
            </Box>
          </Box>
        </Stack>
      )}

      {/* ── Row 2: full-width period band (Timesheet tab only) ── */}
      {activeTab === 0 && (
        <Stack
          direction='row'
          spacing={1}
          alignItems='center'
          justifyContent='center'
          className={classes.periodPill}
        >
          <Tooltip title='Previous week' arrow>
            <span>
              <Button
                variant='contained'
                size='small'
                startIcon={<NavigateBeforeIcon />}
                className={classes.periodNav}
                onClick={() => shiftWeek(-1)}
              />
            </span>
          </Tooltip>
          <Typography variant='body2' className={classes.periodLabel}>
            {weekRangeLabel}
          </Typography>
          <Tooltip title='Next week' arrow>
            <span>
              <Button
                variant='contained'
                size='small'
                endIcon={<NavigateNextIcon />}
                className={classes.periodNav}
                onClick={() => shiftWeek(1)}
              />
            </span>
          </Tooltip>
        </Stack>
      )}

      {activeTab === 0 ? (
        <>
          {/* ── Stat cards: all in a single row ───────────────── */}
          <Box className={classes.statCardsRow}>
            <StatCard
              tone='green'
              icon={PaidIcon}
              value={`${totals.grand.all}h`}
              label='Total Hours'
              classes={classes}
            />
            <StatCard
              tone={
                overallStatus === 'Approved'
                  ? 'green'
                  : overallStatus === 'Pending'
                    ? 'amber'
                    : 'cyan' /* Open */
              }
              icon={LocalOfferIcon}
              value={overallStatus}
              label='Status'
              classes={classes}
            />
            <StatCard
              tone='cyan'
              icon={BeachAccessIcon}
              value={`${totals.grand.billable}h`}
              label='Billable Hours'
              classes={classes}
            />
            <StatCard
              tone='blue'
              icon={EventBusyIcon}
              value={`${totals.grand.nonBillable}h`}
              label='Non-Billable Hours'
              classes={classes}
            />
            <StatCard
              tone='teal'
              icon={BeachAccessIcon}
              value={`${holidayHours}h`}
              label='Holidays'
              classes={classes}
            />
            <StatCard
              tone='indigo'
              icon={ScheduleIcon}
              value={`${leaveHours}h`}
              label='Leaves'
              classes={classes}
            />
            <StatCard
              tone='purple'
              icon={PercentIcon}
              value={totals.billableRatio}
              label='Billable Ratio'
              classes={classes}
            />
          </Box>

          {/* ── Toolbar: icon-pill actions (hidden when sheet is submitted) ─ */}
          {!sheetLockedForEdit && (
            <Box className={classes.linesToolbar}>
              {visibleToolbarActions.map((btn) => (
                <Box
                  key={btn.label}
                  className={classes.timesheetActionButton}
                  onClick={btn.onClick}
                >
                  <TimesheetIconPill color={btn.color} classes={classes}>
                    <btn.icon sx={{ ...TIMESHEET_ICON_SX, color: btn.color }} />
                  </TimesheetIconPill>
                  <Typography className={classes.timesheetActionLabel}>{btn.label}</Typography>
                </Box>
              ))}
            </Box>
          )}

          {/* ── Rejection reason bar — shown when an approver rejected this
                 week, with the manager's reason when one was given ── */}
          {sheet?.status === 'rejected' && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 2,
                py: 1,
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                color: '#b91c1c',
                fontSize: '0.875rem',
                fontWeight: 500,
                mb: 1.5,
              }}
            >
              <Typography variant='body2' sx={{ color: '#b91c1c', fontWeight: 500 }}>
                {sheet.rejectionReason
                  ? `Rejected by ${sheet.rejectedBy ?? 'the approver'}: "${sheet.rejectionReason}" — Address the requested changes and resubmit the sheet.`
                  : 'This timesheet was rejected. Address the requested changes and resubmit the sheet.'}
              </Typography>
            </Box>
          )}

          {/* ── Missing required-fields warning bar (after a Save/Submit
                 attempt latches the errors, names the fields that are still
                 empty somewhere on the sheet) ─────────────────────── */}
          {missingFieldLabels.length > 0 && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 2,
                py: 1,
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                color: '#b91c1c',
                fontSize: '0.875rem',
                fontWeight: 500,
                mb: 1.5,
              }}
            >
              <Typography variant='body2' sx={{ color: '#b91c1c', fontWeight: 500 }}>
                Missing required field(s): {missingFieldLabels.join(', ')}. Please fill them in.
              </Typography>
            </Box>
          )}

          {/* ── Duplicate-line validation bar (live, like the 24h limit) —
                 any repeated Client + Project + Task combination blocks
                 Save/Submit until the highlighted rows are merged/changed ── */}
          {duplicateLineIds.size > 0 && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 2,
                py: 1,
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                color: '#b91c1c',
                fontSize: '0.875rem',
                fontWeight: 500,
                mb: 1.5,
              }}
            >
              <Typography variant='body2' sx={{ color: '#b91c1c', fontWeight: 500 }}>
                Duplicate line(s): {duplicateLineIds.size} line
                {duplicateLineIds.size > 1 ? 's' : ''} repeat the same Client + Project + Task.
                Merge or remove the highlighted rows — the sheet can't be saved or submitted while
                they exist.
              </Typography>
            </Box>
          )}

          {/* ── 24h limit warning bar ─────────────────────────── */}
          {totals.limitExceeded.size > 0 && (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 2,
                py: 1,
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                color: '#b91c1c',
                fontSize: '0.875rem',
                fontWeight: 500,
                mb: 1.5,
              }}
            >
              <Typography variant='body2' sx={{ color: '#b91c1c', fontWeight: 500 }}>
                The daily hours limit is 24h. Please review the highlighted day(s).
              </Typography>
            </Box>
          )}

          {/* ── Week-level advanced notes (view of the saved dialog values) ── */}
          {hasAdvancedNotes && (
            <AdvancedNotesSummary externalNote={weekExternalNote} internalNote={weekInternalNote} />
          )}

          {/* ── Timesheet lines section ───────────────────────── */}
          <Box className={classes.linesSection}>
            {lines.length === 0 ? (
              <Box className={classes.emptyState}>
                <AddIcon className={classes.emptyIcon} />
                <Typography variant='body1' color='text.secondary'>
                  No timesheet lines yet. Click &ldquo;New line&rdquo; to add one.
                </Typography>
              </Box>
            ) : showCards ? (
              /* ── Mobile: one card per line, same fields / handlers as
                 the desktop grid (the wide table is too cramped on a
                 phone) ───────────────────────────────────────── */
              <Box className={classes.mobileLineList}>
                {lines.map((line) => (
                  <MobileLineCard
                    key={line.id}
                    line={line}
                    week={week}
                    sheetLockedForEdit={sheetLockedForEdit}
                    selected={!!selectedLineIds[line.id]}
                    onToggleSelect={() => toggleSelectLine(line.id)}
                    updateLine={updateLine}
                    updateDayValue={updateDayValue}
                    openNoteDialog={openNoteDialog}
                    taskOptions={taskOptions}
                    handleDuplicateLine={handleDuplicateLine}
                    handleDeleteLine={handleDeleteLine}
                    openAttachmentDialog={openAttachmentDialog}
                    classes={classes}
                    cx={cx}
                    limitExceeded={totals.limitExceeded}
                    lineErrors={lineErrors}
                    isDuplicate={duplicateLineIds.has(line.id)}
                  />
                ))}

                {/* compact week totals for phones (the detailed per-day rows
                    stay on the desktop table) */}
                <Box className={classes.mobileTotalsGrid}>
                  <Box className={classes.mobileTotalsCell}>
                    <Typography className={classes.mobileTotalsCellLabel}>Total</Typography>
                    <Typography className={classes.mobileTotalsCellValue}>
                      {formatDayHours(totals.grand.all)}
                    </Typography>
                  </Box>
                  <Box className={classes.mobileTotalsCell}>
                    <Typography className={classes.mobileTotalsCellLabel}>Billable</Typography>
                    <Typography className={classes.mobileTotalsCellValue}>
                      {formatDayHours(totals.grand.billable)}
                    </Typography>
                  </Box>
                  <Box className={classes.mobileTotalsCell}>
                    <Typography className={classes.mobileTotalsCellLabel}>Non-Billable</Typography>
                    <Typography className={classes.mobileTotalsCellValue}>
                      {formatDayHours(totals.grand.nonBillable)}
                    </Typography>
                  </Box>
                  <Box className={classes.mobileTotalsCell}>
                    <Typography className={classes.mobileTotalsCellLabel}>Billable %</Typography>
                    <Typography className={classes.mobileTotalsCellValue}>
                      {totals.billableRatio}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            ) : (
              /* ── Desktop / tablet: Timesheet grid ───────────── */
              <TableContainer className={classes.tableContainer}>
                {/* table-layout: fixed at 100% of the container: the column
                    percentages in Timesheet.styles.shared.ts always sum to
                    100%, so the grid fits its parent at any screen size —
                    no horizontal scroll. Field text truncates inside the
                    inputs instead of stretching the table. */}
                <Table size='small' sx={{ tableLayout: 'fixed', width: '100%' }}>
                  <TableHead>
                    <TableRow>
                      <TableCell className={cx(classes.headerCell, classes.selectCell)}>
                        <CenteredCheckbox className={classes.selectCheckboxBox}>
                          <Checkbox
                            checked={allLinesSelected}
                            indeterminate={someLinesSelected && !allLinesSelected}
                            onChange={toggleSelectAll}
                            size='small'
                            className={classes.checkbox}
                          />
                        </CenteredCheckbox>
                      </TableCell>
                      <TableCell className={cx(classes.headerCell, classes.clientCell)}>
                        Client
                      </TableCell>
                      <TableCell className={cx(classes.headerCell, classes.cellSelectHeader)}>
                        Project
                      </TableCell>
                      <TableCell className={cx(classes.headerCell, classes.cellSelectHeader)}>
                        Task
                      </TableCell>
                      <TableCell className={cx(classes.headerCell, classes.noteCell)}>
                        External Note
                      </TableCell>
                      <TableCell className={cx(classes.headerCell, classes.noteCell)}>
                        Internal Note
                      </TableCell>
                      <TableCell className={cx(classes.headerCell, classes.billableColumn)}>
                        Billable
                      </TableCell>
                      {week.map((d) => (
                        <TableCell
                          key={d.key}
                          className={cx(classes.headerCell, classes.dayColumn)}
                        >
                          <Typography variant='body2' sx={{ fontWeight: 700 }}>
                            {d.day}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {d.date}
                          </Typography>
                        </TableCell>
                      ))}
                      <TableCell className={cx(classes.headerCell, classes.totalHoursCell)}>
                        Total Hours
                      </TableCell>
                      <TableCell className={cx(classes.headerCell, classes.statusCell)}>
                        Status
                      </TableCell>
                      <TableCell className={cx(classes.headerCell, classes.actionsCell)}>
                        Line actions
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {lines.map((line) => {
                      const lineTotal = week.reduce(
                        (sum, d) => sum + (line.dayValues[d.key] ?? 0),
                        0,
                      );
                      const isLocked = sheetLockedForEdit;
                      const missing = lineErrors[line.id];
                      const fieldErr = (f: RequiredLineField) => missing?.includes(f) ?? false;
                      /* Rows whose Client + Project + Task repeats an earlier
                         line get the red "already exists" highlight. */
                      const isDuplicate = duplicateLineIds.has(line.id);
                      return (
                        <React.Fragment key={line.id}>
                          <TableRow
                            className={cx(classes.dataRow, isDuplicate && classes.dataRowDuplicate)}
                          >
                            <TableCell className={classes.selectCell}>
                              <CenteredCheckbox className={classes.selectCheckboxBox}>
                                <Checkbox
                                  checked={!!selectedLineIds[line.id]}
                                  onChange={() => toggleSelectLine(line.id)}
                                  size='small'
                                  className={classes.checkbox}
                                />
                              </CenteredCheckbox>
                            </TableCell>
                            <TableCell className={cx(classes.clientCell, classes.cellField)}>
                              <ClientSearchField
                                value={line.client}
                                onChange={(client) => updateLine(line.id, { client })}
                                disabled={isLocked}
                                error={fieldErr('client')}
                              />
                            </TableCell>
                            <TableCell className={cx(classes.cellSelect, classes.cellField)}>
                              <ProjectSearchField
                                value={line.project ?? ''}
                                onChange={(project) => updateLine(line.id, { project })}
                                disabled={isLocked}
                                error={fieldErr('project')}
                              />
                            </TableCell>
                            <TableCell className={cx(classes.cellSelect, classes.cellField)}>
                              <OptionsSearchField
                                label='Task'
                                value={line.task}
                                options={taskOptions}
                                onChange={(task) => updateLine(line.id, { task })}
                                disabled={isLocked}
                                error={fieldErr('task')}
                              />
                            </TableCell>
                            <TableCell className={cx(classes.noteCell, classes.cellField)}>
                              <NoteCellButton
                                kind='external'
                                note={line.externalNote}
                                disabled={isLocked}
                                onOpen={() => openNoteDialog(line.id, 'external')}
                              />
                            </TableCell>
                            <TableCell className={cx(classes.noteCell, classes.cellField)}>
                              <NoteCellButton
                                kind='internal'
                                note={line.internalNote}
                                disabled={isLocked}
                                onOpen={() => openNoteDialog(line.id, 'internal')}
                              />
                            </TableCell>
                            <TableCell className={classes.billableColumn}>
                              <Toggle
                                checked={line.billable}
                                disabled={isLocked}
                                onChange={() => updateLine(line.id, { billable: !line.billable })}
                                size='small'
                                className={cx(classes.billableSwitch, classes.billableCell)}
                              />
                            </TableCell>
                            {week.map((d) => (
                              <TableCell key={d.key} className={classes.dayColumn}>
                                <DayCellField
                                  value={line.dayValues[d.key] ?? 0}
                                  onChange={(v) => updateDayValue(line.id, d.key, v)}
                                  disabled={isLocked}
                                  className={cx(
                                    classes.dayCellField,
                                    totals.limitExceeded.has(d.key) && classes.dayLimitError,
                                  )}
                                />
                              </TableCell>
                            ))}
                            <TableCell className={classes.totalHoursCell}>
                              <Typography variant='body2' sx={{ fontWeight: 600 }}>
                                {formatDayHours(lineTotal)}
                              </Typography>
                            </TableCell>
                            <TableCell className={classes.statusCell}>
                              <Stack
                                direction='row'
                                spacing={0.75}
                                alignItems='center'
                                justifyContent='center'
                                sx={{ width: '100%' }}
                              >
                                <Tooltip title={statusLabel(sheet?.status ?? 'open').label}>
                                  <Box sx={{ cursor: 'pointer', display: 'inline-flex' }}>
                                    <StatusDot
                                      style={{
                                        backgroundColor: statusColor(sheet?.status ?? 'open'),
                                      }}
                                    />
                                  </Box>
                                </Tooltip>
                                {(line.attachments?.length ?? 0) > 0 && (
                                  <Tooltip
                                    title={`${line.attachments!.length} attachment${
                                      line.attachments!.length > 1 ? 's' : ''
                                    }`}
                                    arrow
                                  >
                                    <Box
                                      sx={{ cursor: 'pointer', display: 'inline-flex' }}
                                      onClick={() => openAttachmentDialog([line.id])}
                                    >
                                      <AttachFileIcon
                                        sx={{ fontSize: '0.95rem', color: theme_warning }}
                                      />
                                    </Box>
                                  </Tooltip>
                                )}
                              </Stack>
                            </TableCell>
                            <TableCell className={classes.actionsCell}>
                              <Stack
                                direction='row'
                                spacing={0.5}
                                alignItems='center'
                                justifyContent='center'
                                sx={{ width: '100%' }}
                              >
                                {/* Duplicate: clone this line into a new open line
                                  inserted directly below it. */}
                                <Tooltip
                                  title={
                                    isLocked
                                      ? 'Sheet is locked — withdraw to edit'
                                      : 'Duplicate this line — copies client, project, task, notes and hours into a new line below'
                                  }
                                >
                                  <IconButton
                                    size='small'
                                    className={classes.actionIconButton}
                                    disabled={isLocked}
                                    onClick={() => handleDuplicateLine(line.id)}
                                  >
                                    <ContentCopyIcon sx={{ fontSize: '1rem' }} />
                                  </IconButton>
                                </Tooltip>

                                {/* Favourite: mark this line for quick copy /
                                  manage later (used by the toolbar favourite
                                  actions). */}
                                <Tooltip
                                  title={
                                    isLocked
                                      ? 'Sheet is locked — withdraw to edit'
                                      : line.favourited
                                        ? 'Remove this line from favourites'
                                        : 'Add this line to favourites'
                                  }
                                >
                                  <IconButton
                                    size='small'
                                    className={classes.actionIconButton}
                                    disabled={isLocked}
                                    onClick={() =>
                                      updateLine(line.id, { favourited: !line.favourited })
                                    }
                                  >
                                    <BookmarkIcon
                                      sx={{
                                        fontSize: '1rem',
                                        color: line.favourited ? theme_success : undefined,
                                      }}
                                    />
                                  </IconButton>
                                </Tooltip>

                                {/* Delete: remove just this line. Approved lines
                                  are locked, and the last remaining line is
                                  protected so the table can never be emptied
                                  via the row trash button. */}
                                <Tooltip
                                  title={
                                    isLocked
                                      ? 'This line is locked — withdraw the sheet to remove'
                                      : lines.length <= 1
                                        ? 'Keep at least one timesheet line'
                                        : 'Remove this line'
                                  }
                                >
                                  <IconButton
                                    size='small'
                                    className={classes.actionIconButton}
                                    disabled={isLocked || lines.length <= 1}
                                    onClick={() => handleDeleteLine(line.id)}
                                  >
                                    <DeleteIcon sx={{ fontSize: '1rem' }} />
                                  </IconButton>
                                </Tooltip>
                              </Stack>
                            </TableCell>
                          </TableRow>

                          {/* Comment indicators as their own row: one compact
                              row under the line's main row, spanning the day
                              columns — each day cell shows the external
                              (filled) + internal (outlined) message icons in
                              one green; clicking opens the matching note
                              dialog. Hidden by default, toggled by the
                              "Show comments" toolbar action. */}
                          {showComments && (
                            <TableRow className={classes.commentsRow}>
                              {/* leading columns (select → Billable) are blank */}
                              <TableCell colSpan={7} />
                              {week.map((d) => (
                                <TableCell key={d.key} className={classes.dayColumn}>
                                  <Box className={classes.dayComments}>
                                    {/* One icon per comment type for this
                                        weekday: the filled bubble edits the
                                        day's EXTERNAL comment, the outlined
                                        bubble its INTERNAL one — each opens
                                        its own single-field editor. */}
                                    <Tooltip title={NOTE_TYPE_CONFIG.external.tooltipText}>
                                      <ChatBubbleIcon
                                        sx={{
                                          fontSize: '0.9rem',
                                          color: COMMENT_ICON_COLOR,
                                          cursor: isLocked ? 'default' : 'pointer',
                                        }}
                                        onClick={() =>
                                          !isLocked && openDayNoteDialog(line.id, d.key, 'external')
                                        }
                                      />
                                    </Tooltip>
                                    <Tooltip title={NOTE_TYPE_CONFIG.internal.tooltipText}>
                                      <ChatBubbleOutlineIcon
                                        sx={{
                                          fontSize: '0.9rem',
                                          color: COMMENT_ICON_COLOR,
                                          cursor: isLocked ? 'default' : 'pointer',
                                        }}
                                        onClick={() =>
                                          !isLocked && openDayNoteDialog(line.id, d.key, 'internal')
                                        }
                                      />
                                    </Tooltip>
                                  </Box>
                                </TableCell>
                              ))}
                              {/* trailing columns (Total Hours → actions) blank */}
                              <TableCell colSpan={3} />
                            </TableRow>
                          )}
                        </React.Fragment>
                      );
                    })}

                    {/* ── Totals (Total Hours always shown) ─────────── */}
                    <TableRow className={classes.totalsRow}>
                      {/* label spans through the Internal Note column with the
                          text right-aligned under it; the empty Billable cell +
                          7 day figures keep those aligned under Mon–Sun */}
                      <TableCell colSpan={6} className={classes.totalsLabelCell}>
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', pr: 1.5 }}>
                          <Typography variant='body2' sx={{ fontWeight: 700 }}>
                            Total Hours
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell />
                      {totals.perDay.map((d, i) => (
                        <TableCell key={week[i].key} className={classes.dayColumn}>
                          <Typography
                            variant='body2'
                            sx={{
                              fontWeight: 700,
                              color: d.all > 24 ? '#ef4444' : undefined,
                            }}
                          >
                            {formatDayHours(d.all)}
                          </Typography>
                        </TableCell>
                      ))}
                      <TableCell className={classes.totalHoursCell}>
                        <Typography variant='body2' sx={{ fontWeight: 700 }}>
                          {formatDayHours(totals.grand.all)}
                        </Typography>
                      </TableCell>
                      <TableCell />
                      <TableCell />
                    </TableRow>

                    {showDetailedTotals && (
                      <>
                        <TableRow className={classes.totalsRow}>
                          <TableCell colSpan={6} className={classes.totalsLabelCell}>
                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', pr: 1.5 }}>
                              <Typography variant='body2' color='text.secondary'>
                                Total billable hours
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell />
                          {totals.perDay.map((d, i) => (
                            <TableCell key={week[i].key} className={classes.dayColumn}>
                              {formatDayHours(d.billable)}
                            </TableCell>
                          ))}
                          <TableCell className={classes.totalHoursCell}>
                            <Typography variant='body2' sx={{ fontWeight: 700 }}>
                              {formatDayHours(totals.grand.billable)}
                            </Typography>
                          </TableCell>
                          <TableCell />
                          <TableCell />
                        </TableRow>
                        <TableRow className={classes.totalsRow}>
                          <TableCell colSpan={6} className={classes.totalsLabelCell}>
                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', pr: 1.5 }}>
                              <Typography variant='body2' color='text.secondary'>
                                Total non-billable hours
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell />
                          {totals.perDay.map((d, i) => (
                            <TableCell key={week[i].key} className={classes.dayColumn}>
                              {formatDayHours(d.nonBillable)}
                            </TableCell>
                          ))}
                          <TableCell className={classes.totalHoursCell}>
                            <Typography variant='body2' sx={{ fontWeight: 700 }}>
                              {formatDayHours(totals.grand.nonBillable)}
                            </Typography>
                          </TableCell>
                          <TableCell />
                          <TableCell />
                        </TableRow>
                        <TableRow className={classes.totalsRow}>
                          <TableCell colSpan={6} className={classes.totalsLabelCell}>
                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', pr: 1.5 }}>
                              <Typography variant='body2' color='text.secondary'>
                                Billable hours ratio
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell />
                          {totals.perDay.map((d, i) => (
                            <TableCell key={week[i].key} className={classes.dayColumn}>
                              {d.all > 0 ? `${Math.round((d.billable / d.all) * 100)}%` : '0%'}
                            </TableCell>
                          ))}
                          <TableCell className={classes.totalHoursCell}>
                            {totals.billableRatio}
                          </TableCell>
                          <TableCell />
                          <TableCell />
                        </TableRow>
                      </>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            {/* ── Status legend ─────────────────────────────────── */}
            <Box className={classes.statusLegend}>
              {STATUS_LEGEND.map((item) => (
                <Stack
                  key={item.label}
                  direction='row'
                  spacing={0.75}
                  alignItems='center'
                  className={classes.statusLegendItem}
                >
                  <StatusDot style={{ backgroundColor: item.color }} />
                  <Typography variant='body2'>{item.label}</Typography>
                </Stack>
              ))}
            </Box>
          </Box>

          {/* Comments read-out: after the lines section — two cards (internal
              left, external right) showing every saved comment. Desktop
              grid only, and only when "Show comments" is on. */}
          {!showCards && showComments && (
            <CommentsCards
              weekStart={weekStart}
              week={week}
              lines={lines}
              weekExternalNote={weekExternalNote}
              weekInternalNote={weekInternalNote}
              classes={classes}
            />
          )}
        </>
      ) : activeTab === 1 ? (
        /* ── Personal Leaves tab — full LeaveDashboard without its header ── */
        <LeaveDashboard hideHeader />
      ) : activeTab === 2 ? (
        /* ── Approval History tab — fetched from the API (submitted /
           approved / rejected weeks, newest first) ─────────────── */
        <Box className={classes.linesSection}>
          <TableContainer className={classes.tableContainer}>
            <Table size='small'>
              <TableHead>
                <TableRow>
                  <TableCell className={classes.headerCell}>Period</TableCell>
                  <TableCell className={classes.headerCell}>Status</TableCell>
                  <TableCell className={classes.headerCell}>Submitted On</TableCell>
                  <TableCell className={classes.headerCell}>Submitted By</TableCell>
                  <TableCell className={classes.headerCell}>Approved By</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {approvalHistory.map((entry) => (
                  <TableRow key={entry.id || entry.period} hover className={classes.dataRow}>
                    <TableCell>{entry.period}</TableCell>
                    <TableCell>
                      <Stack direction='row' spacing={1} alignItems='center'>
                        <StatusDot style={{ backgroundColor: statusColor(entry.status) }} />
                        <Typography variant='body2' color='text.secondary'>
                          {statusLabel(entry.status).label}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>{entry.submittedOn}</TableCell>
                    <TableCell>{entry.submittedBy}</TableCell>
                    <TableCell>{entry.approvedBy}</TableCell>
                  </TableRow>
                ))}
                {approvalHistory.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <Typography
                        variant='body2'
                        color='text.secondary'
                        sx={{ textAlign: 'center', py: 3 }}
                      >
                        No submitted timesheets yet.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      ) : (
        /* ── My Allocation tab (placeholder for now) ─────────── */
        <Box className={classes.linesSection}>
          <Box className={classes.emptyState}>
            <Typography variant='body1' color='text.secondary'>
              My Allocation coming soon.
            </Typography>
          </Box>
        </Box>
      )}

      {/* ── Footer actions (stacks full-width on phones) ──────── */}
      <Stack
        direction={showCards ? 'column' : 'row'}
        spacing={showCards ? 1 : 2}
        justifyContent={showCards ? undefined : 'flex-end'}
        className={classes.footerActions}
      >
        {!sheetLockedForEdit && (
          <Button
            variant='outlined'
            color='primary'
            label='Close'
            onClick={() => notify.info('Timesheet closed')}
            sx={showCards ? { width: '100%' } : undefined}
          />
        )}
        {sheetLockedForEdit && sheet?.status !== 'approved' ? (
          /* Submitted or pending: Save and Submit are hidden; the user must
             withdraw the sheet first (with a comment) to re-enable editing. */
          <Button
            variant='outlined'
            color='warning'
            startIcon={<UndoIcon />}
            label='Withdraw'
            onClick={handleWithdraw}
            sx={showCards ? { width: '100%' } : undefined}
          />
        ) : (
          <>
            <Button
              variant='contained'
              label='Save'
              onClick={handleSave}
              sx={showCards ? { width: '100%' } : undefined}
            />
            <Button
              variant='contained'
              label='Submit'
              onClick={attemptSubmit}
              sx={showCards ? { width: '100%' } : undefined}
            />
          </>
        )}
      </Stack>

      {/* ── Submit confirmation dialog (ConfigFormDialog, matching the
          "Add Approved Estimate" dialog pattern) ── */}
      <ConfigFormDialog
        open={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        onSubmit={handleSubmit}
        isEdit={false}
        icon={<SendIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
        accent={APPROVED_ESTIMATES_ACCENT}
        title='Timesheet'
        newTitle='Submit Timesheet'
        subtitle='Send this timesheet for approval'
        submitLabel='Submit'
        submitDisabled={false}
        maxWidth='sm'
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <Typography variant='body2' color='text.secondary' sx={{ textAlign: 'center' }}>
            Are you sure you want to submit the timesheet for{' '}
            <Typography component='span' fontWeight={700} color='text.primary' variant='body2'>
              {weekRangeLabel}
            </Typography>
            ? It will be sent to your approver for review, and you will need to withdraw it before
            making further changes.
          </Typography>
        </Box>
      </ConfigFormDialog>

      {/* ── Withdraw comment dialog (ConfigFormDialog + RichTextEditor, matching
          the ApprovedEstimateFormDialog pattern) ── */}
      <ConfigFormDialog
        open={withdrawOpen}
        onClose={() => !isSubmittingWithdraw && setWithdrawOpen(false)}
        onSubmit={confirmWithdraw}
        isEdit={false}
        icon={<UndoIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
        accent={APPROVED_ESTIMATES_ACCENT}
        title='Timesheet'
        newTitle='Withdraw Timesheet'
        subtitle='Provide a reason for withdrawing this timesheet'
        submitLabel='Withdraw'
        submitDisabled={isSubmittingWithdraw || !withdrawComment.trim()}
        maxWidth='sm'
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <RichTextEditor
            value={{ segments: parseRichText(withdrawComment).segments }}
            onChange={(value) => setWithdrawComment(serializeRichText(value.segments))}
            showFooterActions={false}
            title='Withdraw Reason'
            description='Please provide a reason for withdrawing this timesheet. This will be sent for approval and the sheet will be returned to editable status.'
            required
          />
        </Box>
      </ConfigFormDialog>

      {/* ── Delete-confirmation dialog (ConfigFormDialog with red accent, matching
          the ApprovedEstimateFormDialog pattern) ── */}
      <ConfigFormDialog
        open={deleteConfirm.open}
        onClose={closeDeleteConfirm}
        onSubmit={confirmDelete}
        isEdit={false}
        icon={<DeleteOutlineIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
        accent='#dc2626'
        title='Timesheet line'
        newTitle='Delete'
        subtitle='This action cannot be undone'
        submitLabel='Delete'
        submitColor='#dc2626'
        submitDisabled={false}
        maxWidth='xs'
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <Typography variant='body2' color='text.secondary' sx={{ textAlign: 'center' }}>
            Are you sure you want to delete{' '}
            <Typography component='span' fontWeight={700} color='text.primary' variant='body2'>
              {deleteConfirm.label}
            </Typography>{' '}
            from the current week&rsquo;s timesheet? This action cannot be undone.
          </Typography>
        </Box>
      </ConfigFormDialog>

      {/* ── Note (external / internal) dialog — type-differentiated ── */}
      {noteDialog.open && (
        <NoteDialog
          kind={noteDialog.kind}
          draft={noteDialog.draft}
          onClose={closeNoteDialog}
          onDraftChange={(d) => setNoteDialog((prev) => ({ ...prev, draft: d }))}
          onSave={saveNoteDialog}
        />
      )}

      {/* ── Day comment dialog: that weekday's external + internal comments
          for the clicked line, opened from the per-day comment icons. ── */}
      {dayNoteDialog.open &&
        (() => {
          const dl = lines.find((l) => l.id === dayNoteDialog.lineId);
          if (!dl) return null;
          const day = dayNoteDialog.dayKey;
          const { kind } = dayNoteDialog;
          const value =
            kind === 'external'
              ? (dl.dayExternalNotes?.[day] ?? '')
              : (dl.dayInternalNotes?.[day] ?? '');
          return (
            <DayNoteDialog
              dayKey={day}
              kind={kind}
              value={value}
              onClose={closeDayNoteDialog}
              onSave={(v) => saveDayNoteDialog(dayNoteDialog.lineId, day, kind, v)}
            />
          );
        })()}

      {/* ── Advanced notes dialog: week-level external + internal comments ── */}
      {advancedNotesOpen && (
        <AdvancedNotesDialog
          open={advancedNotesOpen}
          externalNote={weekExternalNote}
          internalNote={weekInternalNote}
          onClose={() => setAdvancedNotesOpen(false)}
          onSave={handleSaveAdvancedNotes}
        />
      )}

      {/* ── Create Time-Off dialog (toolbar "Leave" — same modal as the
          Leave Dashboard's "Apply Leave" button) ── */}
      <CreateLeaveModal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        onSuccess={handleLeaveCreated}
        leaveTypes={leaveTypes}
      />

      {/* ── Attachments dialog (toolbar "Add attachment" / per-row paperclip) ── */}
      <TimesheetAttachmentDialog
        open={attachmentDialog.open}
        targetCount={attachmentDialog.targetLineIds.length}
        existing={Array.from(
          new Set(
            lines
              .filter((l) => attachmentDialog.targetLineIds.includes(l.id))
              .flatMap((l) => l.attachments ?? []),
          ),
        )}
        onClose={closeAttachmentDialog}
        onAttach={attachFilesToLines}
        onRemove={removeAttachmentFromLines}
      />

      {/* ── Edit target selection (toolbar "Edit") ── */}
      <Modal
        open={editSelectionOpen}
        onClose={() => setEditSelectionOpen(false)}
        title='Edit timesheet'
        headerBackground='linear-gradient(135deg, #1d4ed822 0%, #1d4ed844 100%)'
        headerTextColor='#1d4ed8'
        maxWidth='xs'
        footer={
          <Stack
            direction='row'
            spacing={1}
            justifyContent='center'
            className={classes.modalFooter}
          >
            <Button
              variant='outlined'
              size='small'
              label='Cancel'
              onClick={() => setEditSelectionOpen(false)}
            />
            <Button
              variant='contained'
              size='small'
              label='Select lines'
              onClick={confirmEditSelection}
              sx={{ bgcolor: '#1d4ed8', '&:hover': { bgcolor: '#1d4ed8dd' } }}
            />
          </Stack>
        }
      >
        <Box sx={{ p: 1 }}>
          <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
            Editing is done inline in the table. Pick which lines to target:
          </Typography>
          <RadioGroup value={editTarget} onChange={(e) => setEditTarget(e.target.value)}>
            <FormControlLabel
              value='all'
              control={<Radio size='small' color='primary' />}
              label={<Typography variant='body2'>All lines ({lines.length})</Typography>}
            />
            <FormControlLabel
              value='selected'
              control={<Radio size='small' color='primary' />}
              label={<Typography variant='body2'>Only selected lines ({selectedCount})</Typography>}
            />
          </RadioGroup>
        </Box>
      </Modal>

      {/* ── Manage favourites (toolbar "Manage favourites") ── */}
      <Modal
        open={favouritesOpen}
        onClose={() => setFavouritesOpen(false)}
        title='Manage favourites'
        headerBackground='linear-gradient(135deg, #d9770622 0%, #d9770644 100%)'
        headerTextColor='#d97706'
        maxWidth='sm'
        footer={
          <Stack
            direction='row'
            spacing={1}
            justifyContent='center'
            className={classes.modalFooter}
          >
            <Button
              variant='outlined'
              size='small'
              label='Close'
              onClick={() => setFavouritesOpen(false)}
            />
          </Stack>
        }
      >
        <Box sx={{ p: 1 }}>
          {favouritedLines.length === 0 ? (
            <Typography variant='body2' color='text.secondary' sx={{ textAlign: 'center', py: 3 }}>
              No favourite lines yet. Use &ldquo;Add to favourites&rdquo; to pin a line.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {favouritedLines.map((line) => {
                const label =
                  [line.client, line.project, line.task].filter(Boolean).join(' · ') ||
                  'Untitled line';
                return (
                  <Box
                    key={line.id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                      px: 1.5,
                      py: 1,
                      border: '1px solid #fde68a',
                      borderRadius: 1.5,
                      backgroundColor: '#fffbeb',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                      <BookmarkIcon
                        sx={{ fontSize: '1rem', color: theme_success, flexShrink: 0 }}
                      />
                      <Typography
                        variant='body2'
                        sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                      >
                        {label}
                      </Typography>
                    </Box>
                    <Stack direction='row' spacing={0.5}>
                      <Button
                        variant='outlined'
                        size='small'
                        label='Unfavourite'
                        onClick={() => handleUnfavourite(line.id)}
                      />
                      <Button
                        variant='outlined'
                        size='small'
                        color='error'
                        label='Remove'
                        onClick={() => handleDeleteFavourite(line.id)}
                      />
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Box>
      </Modal>
    </Box>
  );
};

export default Timesheet;
