/**
 * My Timesheet API shapes.
 *
 * Mirror the backend Timesheet DTOs (gateways/api/user/Timesheet):
 * - a week sheet (one per user per weekStart)
 * - its lines (per-day decimal hours, billable flag, notes, attachments)
 * - the computed totals the KPI cards / totals rows render
 */

export type ITimesheetStatus = 'open' | 'draft' | 'pending' | 'approved' | 'rejected' | 'submitted';

export type ITimesheetDayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface ITimesheetLine {
  id: string;
  client: string;
  project: string | null;
  task: string;
  externalNote: string | null;
  internalNote: string | null;
  billable: boolean;
  dayValues: Record<ITimesheetDayKey, number>;
  totalHours: number;
  favourited: boolean;
  liked: boolean;
  attachments: string[] | null;
  status: ITimesheetStatus;
  /** Per-day external notes: dayKey ("monday"…"sunday") → note. */
  dayExternalNotes: Partial<Record<ITimesheetDayKey, string>> | null;
  /** Per-day internal notes: dayKey ("monday"…"sunday") → note. */
  dayInternalNotes: Partial<Record<ITimesheetDayKey, string>> | null;
}

export interface ITimesheetTotals {
  /** Mon–Sun, in that order */
  perDay: { all: number; billable: number; nonBillable: number }[];
  grand: { all: number; billable: number; nonBillable: number };
  /** 0–100, null when the sheet has no hours */
  billableRatio: number | null;
  /** Hours logged on "Fixed holidays" lines */
  holidayHours: number;
  /** Hours logged on "Vacation" lines */
  leaveHours: number;
}

export interface ITimesheet {
  /** Empty string when the week has no sheet yet (auto-created on first save) */
  id: string;
  /** Monday of the week, "YYYY-MM-DD" */
  weekStart: string;
  status: ITimesheetStatus;
  externalNote: string | null;
  internalNote: string | null;
  /** Present when the sheet is rejected - who decided and the reason the owner sees. */
  rejectedBy: string | null;
  rejectionReason: string | null;
  totals: ITimesheetTotals;
  lines: ITimesheetLine[];
}

/** Params for GET /api/user/timesheet */
export interface ITimesheetWeekParams {
  weekStart?: string;
}

export interface ITimesheetApprovalHistoryItem {
  id: string;
  /** Monday of the week, "YYYY-MM-DD" */
  weekStart: string;
  /** The week's Saturday–Friday display band, e.g. "07 Nov 2026  -  13 Nov 2026"
   *  for the week keyed by Monday 09 Nov 2026 (bandStart = Monday − 2, bandEnd = Monday + 4). */
  period: string;
  status: ITimesheetStatus;
  submittedOn: string;
  submittedBy: string;
  approvedBy: string;
  /** The sheet owner's identity for the queue's Employee / Emp Id columns. */
  ownerName: string;
  ownerEmployeeId: string;
  /** Present when the sheet is rejected — who decided and the reason. */
  rejectedBy: string | null;
  rejectionReason: string | null;
  /* Manager-review queue extras — the sheet's hours, notes, and lines so the
     approvals table and view dialog render from this one fetch. */
  totalHours: number;
  billableHours: number;
  nonBillableHours: number;
  externalNote: string | null;
  internalNote: string | null;
  lines: ITimesheetLine[];
}

/** One week that needs attention — never filed, still a draft, or rejected
 *  (GET /api/user/timesheet/missed-entries) — one entry per flagged week,
 *  never a multi-week range. Feeds the "My Action" card. */
export interface IMissedTimesheetEntry {
  id: string;
  /** "missed" = no timesheet filed; "draft" = hours logged but not
   *  submitted; "rejected" = the sheet was rejected and must be re-worked */
  kind: 'missed' | 'draft' | 'rejected';
  /** e.g. "Missed Timesheet Entry" / "Draft Timesheet Entry" /
   *  "Rejected Timesheet Entry" */
  title: string;
  /** e.g. "(03 Oct 2026 to 09 Oct 2026)" — the week's Saturday–Friday band */
  subtitle: string;
  /** Monday of the flagged week, "YYYY-MM-DD" (same as weekEnd) */
  weekStart: string;
  /** Kept for API shape stability — equals weekStart (single-week entry) */
  weekEnd: string;
  /** Always 1 — one entry per week */
  weekCount: number;
  /** Always 5 — the week's Mon–Fri working days */
  dayCount: number;
  /** Always 40 — 8h × 5 days */
  expectedHours: number;
}

/** Payload for POST /api/user/timesheet/save */
export interface ISaveTimesheetInput {
  weekStart: string;
  status: ITimesheetStatus;
  externalNote?: string | null;
  internalNote?: string | null;
  lines: ISaveTimesheetLineInput[];
}

export interface ISaveTimesheetLineInput {
  client: string;
  project?: string | null;
  task: string;
  externalNote?: string | null;
  internalNote?: string | null;
  billable: boolean;
  /** Per-day external notes: dayKey ("monday"…"sunday") → note. */
  dayExternalNotes?: Partial<Record<ITimesheetDayKey, string>> | null;
  /** Per-day internal notes: dayKey ("monday"…"sunday") → note. */
  dayInternalNotes?: Partial<Record<ITimesheetDayKey, string>> | null;
  monday: number;
  tuesday: number;
  wednesday: number;
  thursday: number;
  friday: number;
  saturday: number;
  sunday: number;
}

/** Payload for POST /api/user/timesheet/lines */
export interface ICreateTimesheetLineInput extends ISaveTimesheetLineInput {}

/** Payload for PATCH /api/user/timesheet/lines/:id (all fields optional) */
export interface IUpdateTimesheetLineInput extends Partial<ISaveTimesheetLineInput> {}

/** Payload for POST /api/user/timesheet/withdraw */
export interface IWithdrawTimesheetInput {
  comment?: string | null;
}

/** Payload for POST /api/user/timesheet/approvals/:id/reject */
export interface IRejectTimesheetInput {
  id: string;
  reason: string;
}

/** Result of a manager decision (POST /approvals/:id/approve | reject) */
export interface ITimesheetDecisionResult {
  id: string;
  weekStart: string;
  status: ITimesheetStatus;
  decidedBy: string;
  decidedAt: string;
  rejectionReason: string | null;
}

/** Response envelope used across the user API */
export interface ITimesheetApiResponse<T> {
  message: string;
  data: T;
}
