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
  totals: TimesheetTotalsResponseDto;
  lines: TimesheetLineResponseDto[];
}

export interface TimesheetApprovalHistoryItemDto {
  id: string;
  period: string;
  status: TimesheetLineStatus;
  submittedOn: string;
  submittedBy: string;
  approvedBy: string;
}

/** One missed-entry range returned to the frontend. */
export interface MissedEntryResponseDto {
  id: string;
  /** e.g. "Missed Timesheet Entry" */
  title: string;
  /** e.g. "(10 Sep 2026 to 16 Sep 2026)" */
  subtitle: string;
  /** The Monday of the missed week, "YYYY-MM-DD" */
  weekStart: string;
  /** Number of consecutive missed working days in this range */
  dayCount: number;
  /** Total hours that should have been logged */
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

export const CreateTimesheetLineSchema = yup.object({
  client: yup.string().required('Client is required').max(200),
  project: yup.string().max(200).nullable(),
  task: yup.string().required('Task is required').max(200),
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
  status: yup.string().oneOf(['open', 'draft', 'pending', 'submitted', 'approved', 'rejected']).required(),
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
