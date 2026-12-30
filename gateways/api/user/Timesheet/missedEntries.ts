/**
 * Missed / draft timesheet-entry computation.
 *
 * Lives in its own module (rather than private methods on TimesheetService)
 * so the week-walking and per-week classification rules are plain functions
 * that can be unit tested directly — no Prisma repository involved.
 */
import type { MissedEntryKind, MissedEntryResponseDto } from './Timesheet.dto';

/** First API week (Monday) that can carry a timesheet — timesheet data
 *  starts in October 2026 (the earliest editable week, Mon 05 Oct 2026). */
export const TIMESHEET_START_WEEK = '2026-10-05';

/** Add days to a "YYYY-MM-DD" ISO date (UTC-safe — no local-time drift). */
export const addDaysIso = (iso: string, days: number): string => {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(
    date.getUTCDate(),
  ).padStart(2, '0')}`;
};

/** "YYYY-MM-DD" Monday of the local week that contains `d`. */
export const weekStartOf = (d: Date): string => {
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, '0');
  const day = String(monday.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/** The hour fields of a timesheet line. Saturday/Sunday are OPTIONAL —
 *  hours entered on the owning band's Sat/Sun cells live in the week's
 *  saturday/sunday fields ("band owns its weekend"), and a week whose only
 *  hours are weekend hours still counts as logged, not missed. */
export interface TimesheetLineHours {
  monday: number;
  tuesday: number;
  wednesday: number;
  thursday: number;
  friday: number;
  saturday?: number;
  sunday?: number;
}

/** A week's sheet as the scan needs it (id does not matter, but the status
 *  does — it decides whether a week with logged hours is a "draft"/"rejected"
 *  or is settled and must not be flagged at all). */
export interface TimesheetWeekSheet {
  weekStart: string;
  status: string;
  lines: TimesheetLineHours[];
}

/** Hours logged across ALL seven days (Mon–Sun) of a week's lines — the
 *  weekend fields belong to the week, so weekend-only sheets still count
 *  as having logged hours. */
export const workingHoursOf = (lines: TimesheetLineHours[]): number =>
  lines.reduce(
    (sum, line) =>
      sum +
      (line.monday ?? 0) +
      (line.tuesday ?? 0) +
      (line.wednesday ?? 0) +
      (line.thursday ?? 0) +
      (line.friday ?? 0) +
      (line.saturday ?? 0) +
      (line.sunday ?? 0),
    0,
  );

/** "03 Oct 2026" — the date style the entry subtitles use. */
const fmtDate = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

/** "03 Oct 2026  -  09 Oct 2026" — a week's Saturday–Friday band in the
 *  approval-period style (en-GB dates, two spaces around the dash). The
 *  week is keyed by its Monday (`weekStart`); the band runs from the
 *  Saturday before that Monday ("band owns its weekend") through the
 *  following Friday — the same band the dashboard calendar and the
 *  missed-entry subtitles print. */
export const bandPeriodLabel = (weekStart: string): string =>
  `${fmtDate(addDaysIso(weekStart, -2))}  -  ${fmtDate(addDaysIso(weekStart, 4))}`;

/* Sheet statuses that mean the week is settled — never flagged. */
const SETTLED_STATUSES = new Set(['submitted', 'pending', 'approved']);

/** "rejected" — a rejected sheet is a distinct kind of action item: its
 *  hours were not final, so the week still needs attention, and the My
 *  Action card labels it as rejected (not as a plain draft). */
const REJECTED_STATUS = 'rejected';

/**
 * Classify one completed week:
 * - "missed"   — no sheet, no lines, or zero hours across all seven days.
 * - "draft"    — hours were logged (weekend included) but the sheet is not
 *   settled yet ("open" / "draft" statuses, case-insensitive).
 * - "rejected" — the sheet was rejected; the week must be re-worked.
 * - null       — the sheet is settled (submitted / pending / approved):
 *   nothing to action.
 */
const classifyWeek = (sheet: TimesheetWeekSheet | undefined): MissedEntryKind | null => {
  const hours = sheet ? workingHoursOf(sheet.lines) : 0;
  if (!sheet || hours === 0) return 'missed';
  const status = sheet.status.trim().toLowerCase();
  if (SETTLED_STATUSES.has(status)) return null;
  return status === REJECTED_STATUS ? 'rejected' : 'draft';
};

/**
 * Scan every week from the timesheet start (Oct 2026) THROUGH the week
 * containing today, and return ONE entry per week that needs attention —
 * missed (no sheet, no lines, or zero hours across all seven days,
 * INCLUDING an empty current week that still has days left), saved as a
 * draft (hours logged but the sheet not submitted), or rejected (the sheet
 * was sent back and must be re-worked). Consecutive flagged weeks are NOT
 * merged: every week gets its own row so the dashboard lists
 * "03 Oct to 09 Oct", "10 Oct to 16 Oct", … one band at a time.
 *
 * The current week is listed too: empty → "missed" (still to be filled in),
 * hours logged → "draft", sent back → "rejected". Only settled weeks
 * (submitted / pending / approved) are skipped.
 *
 * Each entry's subtitle is that single week's Saturday–Friday calendar band
 * (Sat before the Monday → Friday of the same week). Nothing is flagged
 * before the Oct 2026 start either: those weeks predate timesheets.
 */
export const buildMissedEntries = (
  sheets: TimesheetWeekSheet[],
  today: Date = new Date(),
): MissedEntryResponseDto[] => {
  /* The walk ends at the week containing today, which is always listed
     unless it is settled (an empty week is "missed" — still to fill in). */
  const currentWeekStart = weekStartOf(today);
  if (currentWeekStart < TIMESHEET_START_WEEK) return [];

  /* One lookup by weekStart — the caller fetches the sheets in one query. */
  const byWeek = new Map(sheets.map((sheet) => [sheet.weekStart, sheet]));

  const TITLES: Record<MissedEntryKind, string> = {
    missed: 'Missed Timesheet Entry',
    draft: 'Draft Timesheet Entry',
    rejected: 'Rejected Timesheet Entry',
  };

  const entries: MissedEntryResponseDto[] = [];
  for (let ws = TIMESHEET_START_WEEK; ws <= currentWeekStart; ws = addDaysIso(ws, 7)) {
    const kind = classifyWeek(byWeek.get(ws));
    if (kind === null) continue; // settled week — nothing to action
    /* The current week is listed here too — an empty one is "missed"
       (still to be filled in), one with hours is "draft". */
    entries.push({
      id: `missed-${entries.length}`,
      kind,
      title: TITLES[kind],
      /* The week's own calendar band: Saturday before its Monday through
         its Friday. */
      subtitle: `(${fmtDate(addDaysIso(ws, -2))} to ${fmtDate(addDaysIso(ws, 4))})`,
      weekStart: ws,
      weekEnd: ws,
      weekCount: 1,
      dayCount: 5,
      expectedHours: 40,
    });
  }
  return entries;
};
