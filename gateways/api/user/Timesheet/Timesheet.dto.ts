import * as yup from 'yup';

/* ── Response types (mirror the frontend TimesheetLine / ApprovalEntry shapes) ── */

export type TimesheetLineDayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export type TimesheetLineStatus =
  | 'open'
  | 'draft'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'submitted';

export interface TimesheetLineResponseDto {
  id: string;
  client: string;
  project: string | null;
  task: string;
  externalNote: string | null;
  internalNote: string | null;
  billable: boolean;
  dayValues: Record<TimesheetLineDayKey, number>;
  totalHours: number;
  favourited: boolean;
  liked: boolean;
  attachments: string[] | null;
  /** Per-day external notes: dayKey ("monday"…"sunday") → note. */
  dayExternalNotes: Partial<Record<TimesheetLineDayKey, string>> | null;
  /** Per-day internal notes: dayKey ("monday"…"sunday") → note. */
  dayInternalNotes: Partial<Record<TimesheetLineDayKey, string>> | null;
}

export interface TimesheetTotalsResponseDto {
  perDay: {
    all: number;
    billable: number;
    nonBillable: number;
  }[];
  grand: {
    all: number;
    billable: number;
    nonBillable: number;
  };
  billableRatio: number | null;
  /** Hours logged on "Fixed holidays" task lines (KPI card) */
  holidayHours: number;
  /** Hours logged on "Vacation" task lines (KPI card) */
  leaveHours: number;
}

export interface TimesheetResponseDto {
  id: string;
  weekStart: string;
  status: TimesheetLineStatus;
  externalNote: string | null;
  internalNote: string | null;
  /** Present when the sheet is rejected — who decided and the reason the
   *  owner sees on the sheet so they can re-work and resubmit it. */
  rejectedBy: string | null;
  rejectionReason: string | null;
  totals: TimesheetTotalsResponseDto;
  lines: TimesheetLineResponseDto[];
}

export interface TimesheetApprovalHistoryItemDto {
  id: string;
  /** Monday of the week, "YYYY-MM-DD" */
  weekStart: string;
  /** The week's Saturday-to-Friday display band, e.g. "03 Oct 2026  -  09 Oct 2026"
   *  for weekStart "2026-10-05" (bandStart = Monday − 2, bandEnd = Monday + 4). */
  period: string;
  status: TimesheetLineStatus;
  submittedOn: string;
  submittedBy: string;
  approvedBy: string;
  /** The sheet owner's display name + employee id (queue's Employee/Emp Id
   *  columns; em-dash when the user row predates the field). */
  ownerName: string;
  ownerEmployeeId: string;
  /** Present on rejected sheets — who decided and the reason the owner sees. */
  rejectedBy: string | null;
  rejectionReason: string | null;
  /** Manager-review queue extras: the sheet's hours, notes, and lines so
   *  the approvals table + view dialog render from this one fetch. */
  totalHours: number;
  billableHours: number;
  nonBillableHours: number;
  externalNote: string | null;
  internalNote: string | null;
  lines: TimesheetLineResponseDto[];
}

/** Why a week is flagged: it was never filed, it was saved as a draft
 *  (hours logged, not submitted), or its sheet was rejected (must be
 *  re-worked). */
export type MissedEntryKind = 'missed' | 'draft' | 'rejected';

/** One flagged WEEK returned to the frontend (one entry per flagged week —
 *  consecutive weeks are never merged into a range). */
export interface MissedEntryResponseDto {
  id: string;
  /** "missed" — no sheet, no lines, or zero hours; "draft" — hours logged
   *  but the sheet was not submitted; "rejected" — the sheet was rejected
   *  and must be re-worked. */
  kind: MissedEntryKind;
  /** e.g. "Missed Timesheet Entry" / "Draft Timesheet Entry" /
   *  "Rejected Timesheet Entry" */
  title: string;
  /** e.g. "(03 Oct 2026 to 09 Oct 2026)" — the week's Saturday–Friday band */
  subtitle: string;
  /** The Monday of the flagged week, "YYYY-MM-DD" (same as weekEnd) */
  weekStart: string;
  /** Kept for API shape stability — equals weekStart (single-week entry) */
  weekEnd: string;
  /** Always 1 — one entry per week */
  weekCount: number;
  /** Always 5 (Mon–Fri working days of the week) */
  dayCount: number;
  /** Always 40 (8h × 5 days) */
  expectedHours: number;
}

/* ── Week parameter ── */

/** "YYYY-MM-DD" (ISO, day-1 = Monday) */
const WEEK_START_SCHEMA = yup
  .string()
  .matches(/^\d{4}-\d{2}-\d{2}$/, 'weekStart must be an ISO date in YYYY-MM-DD format');

export const GetTimesheetParamsSchema = yup.object({
  weekStart: WEEK_START_SCHEMA,
});

export type GetTimesheetParamsDto = yup.InferType<typeof GetTimesheetParamsSchema>;

/* ── Line create / update ── */

const DAY_HOURS = (label: string) =>
  yup
    .number()
    .min(0, `${label} hours must be non-negative`)
    .max(24, `${label} hours must be 24 or less`)
    .default(0);

const DAY_KEYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

/** Per-day note maps: dayKey ("monday"…"sunday") → free-text note. The
 *  client sends a plain object; the repository stores it as a JSON string
 *  (the DB column is TEXT, matching the `attachments` convention). */
export type DayNoteMap = Record<string, string | null>;

const DAY_NOTES = (label: string) =>
  yup
    .object()
    .nullable()
    .test('dayNotes', `${label} notes must be a flat object of day → string`, (value, ctx) => {
      if (value === null || value === undefined) return true;
      if (typeof value !== 'object' || Array.isArray(value)) {
        return ctx.createError({ message: `${label} notes must be an object` });
      }
      for (const [k, v] of Object.entries(value)) {
        if (!(DAY_KEYS as readonly string[]).includes(k)) {
          return ctx.createError({
            message: `${label} notes may only use the day keys monday..sunday`,
          });
        }
        if (v !== null && v !== undefined && typeof v !== 'string') {
          return ctx.createError({ message: `${label} notes must be strings` });
        }
      }
      return true;
    }) as unknown as yup.MixedSchema<DayNoteMap | null>;

/* All three identifiers are mandatory on a persisted line: the UI enforces
 *  this per-line, and leave rows store a "—" placeholder for the inapplicable
 *  Client / Project so they satisfy the rule too. .trim() + .required() means
 *  whitespace-only values are rejected, not just absent. */
export const CreateTimesheetLineSchema = yup.object({
  client: yup.string().trim().required('Client is required').max(200),
  project: yup.string().trim().required('Project is required').max(200),
  task: yup.string().trim().required('Task is required').max(200),
  externalNote: yup.string().max(50_000).nullable(),
  internalNote: yup.string().max(50_000).nullable(),
  billable: yup.boolean().default(true),
  dayExternalNotes: DAY_NOTES('External'),
  dayInternalNotes: DAY_NOTES('Internal'),
  monday: DAY_HOURS('Monday'),
  tuesday: DAY_HOURS('Tuesday'),
  wednesday: DAY_HOURS('Wednesday'),
  thursday: DAY_HOURS('Thursday'),
  friday: DAY_HOURS('Friday'),
  saturday: DAY_HOURS('Saturday'),
  sunday: DAY_HOURS('Sunday'),
});

export type CreateTimesheetLineDto = yup.InferType<typeof CreateTimesheetLineSchema>;

export const UpdateTimesheetLineSchema = yup.object({
  client: yup.string().max(200),
  project: yup.string().max(200).nullable(),
  task: yup.string().max(200),
  externalNote: yup.string().max(50_000).nullable(),
  internalNote: yup.string().max(50_000).nullable(),
  billable: yup.boolean(),
  dayExternalNotes: DAY_NOTES('External'),
  dayInternalNotes: DAY_NOTES('Internal'),
  monday: DAY_HOURS('Monday'),
  tuesday: DAY_HOURS('Tuesday'),
  wednesday: DAY_HOURS('Wednesday'),
  thursday: DAY_HOURS('Thursday'),
  friday: DAY_HOURS('Friday'),
  saturday: DAY_HOURS('Saturday'),
  sunday: DAY_HOURS('Sunday'),
});

export type UpdateTimesheetLineDto = yup.InferType<typeof UpdateTimesheetLineSchema>;

/* ── Save / submit the whole sheet ── */

export const SaveTimesheetSchema = yup.object({
  weekStart: WEEK_START_SCHEMA.required(),
  status: yup
    .string()
    .oneOf(['open', 'draft', 'pending', 'submitted', 'approved', 'rejected'])
    .required(),
  externalNote: yup.string().max(50_000).nullable(),
  internalNote: yup.string().max(50_000).nullable(),
  lines: yup.array(CreateTimesheetLineSchema).min(0).required('Lines are required'),
});

export type SaveTimesheetDto = yup.InferType<typeof SaveTimesheetSchema>;

export const WithdrawTimesheetSchema = yup.object({
  weekStart: WEEK_START_SCHEMA.required(),
  reason: yup.string().required('Withdraw reason is required').max(1000),
});

export interface WithdrawTimesheetDto {
  weekStart: string;
  reason: string;
}

/* ── Manager decision on a sheet (approve / reject) ── */

/** POST /api/user/timesheet/approvals/:id/reject — a manager rejection always
 *  carries the reason the employee sees back on the sheet. */
export const RejectTimesheetSchema = yup.object({
  reason: yup
    .string()
    .required('Rejection reason is required')
    .max(50_000, 'Rejection reason is too long'),
});

export type RejectTimesheetDto = yup.InferType<typeof RejectTimesheetSchema>;

/** What the decision endpoints return: the sheet's new state plus the stamp. */
export interface TimesheetDecisionResponseDto {
  id: string;
  weekStart: string;
  status: TimesheetLineStatus;
  decidedBy: string;
  decidedAt: string;
  rejectionReason: string | null;
}
