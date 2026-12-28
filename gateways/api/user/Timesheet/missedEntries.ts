/**
 * Missed / draft timesheet-entry computation.
 *
 * Lives in its own module (rather than private methods on TimesheetService)
 * so the week-walking and range-grouping rules are plain functions that can
 * be unit tested directly — no Prisma repository involved.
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

/** The Mon–Fri hour fields of a timesheet line. */
export interface TimesheetLineHours {
  monday: number;
  tuesday: number;
  wednesday: number;
  thursday: number;
  friday: number;
}

/** A week's sheet as the scan needs it (id does not matter, but the status
 *  does — it decides whether a week with logged hours is a "draft" or is
 *  settled and must not be flagged at all). */
export interface TimesheetWeekSheet {
  weekStart: string;
  status: string;
  lines: TimesheetLineHours[];
}

/** Hours logged on the working days (Mon–Fri) of a week's lines. */
export const workingHoursOf = (lines: TimesheetLineHours[]): number =>
  lines.reduce(
    (sum, line) =>
      sum +
      (line.monday ?? 0) +
      (line.tuesday ?? 0) +
      (line.wednesday ?? 0) +
      (line.thursday ?? 0) +
      (line.friday ?? 0),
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

/* Sheet statuses that mean the week is settled — never flagged. */
const SETTLED_STATUSES = new Set(['submitted', 'pending', 'approved']);

/**
 * Classify one completed week:
 * - "missed" — no sheet, no lines, or zero Mon–Fri hours.
 * - "draft"  — hours were logged but the sheet is not settled yet
 *   ("open" / "draft" statuses, case-insensitive; a "rejected" sheet also
 *   counts, its hours are not final, so the week still needs attention).
 * - null     — the sheet is settled (submitted / pending / approved):
 *   nothing to action.
 */
const classifyWeek = (sheet: TimesheetWeekSheet | undefined): MissedEntryKind | null => {
  const hours = sheet ? workingHoursOf(sheet.lines) : 0;
  if (!sheet || hours === 0) return 'missed';
  const status = sheet.status.trim().toLowerCase();
  return SETTLED_STATUSES.has(status) ? null : 'draft';
};

/**
 * Scan every completed week from the timesheet start (Oct 2026) through
 * last week and return ranges of consecutive weeks that need attention:
 * either missed entirely (no sheet, no lines, or zero hours Mon–Fri) or
 * saved as a draft (hours logged but the sheet not submitted). Consecutive
 * flagged weeks are grouped into one entry only while they share the same
 * kind — a kind change or a settled week splits the range. Each entry's
 * subtitle is the Saturday–Friday calendar band the dashboard draws (Sat
 * before the first Monday → Fri of the last week).
 *
 * The current week is never flagged — it is still in progress. Nothing is
 * flagged before the Oct 2026 start either: those weeks predate timesheets.
 */
export const buildMissedEntries = (
  sheets: TimesheetWeekSheet[],
  today: Date = new Date(),
): MissedEntryResponseDto[] => {
  const lastWeekStart = addDaysIso(weekStartOf(today), -7);
  if (lastWeekStart < TIMESHEET_START_WEEK) return [];

  /* One lookup by weekStart — the caller fetches the sheets in one query. */
  const byWeek = new Map(sheets.map((sheet) => [sheet.weekStart, sheet]));

  const weeks: string[] = [];
  for (let ws = TIMESHEET_START_WEEK; ws <= lastWeekStart; ws = addDaysIso(ws, 7)) {
    weeks.push(ws);
  }

  /* Group consecutive flagged weeks into ranges; a week that is not
     flagged, or whose kind differs from the open range, closes it. */
  const ranges: { from: string; to: string; weekCount: number; kind: MissedEntryKind }[] = [];
  let rangeStart = -1;
  let rangeKind: MissedEntryKind | null = null;
  for (let i = 0; i <= weeks.length; i++) {
    const kind = i < weeks.length ? classifyWeek(byWeek.get(weeks[i])) : null;
    if (kind !== null && rangeStart === -1) {
      rangeStart = i;
      rangeKind = kind;
    } else if (kind !== rangeKind) {
      if (rangeStart !== -1) {
        /* rangeStart !== -1 implies an open range, so its kind is set. */
        ranges.push({
          from: weeks[rangeStart],
          to: weeks[i - 1],
          weekCount: i - rangeStart,
          kind: rangeKind as MissedEntryKind,
        });
      }
      rangeStart = kind !== null ? i : -1;
      rangeKind = kind;
    }
  }

  return ranges.map((r, idx) => ({
    id: `missed-${idx}`,
    kind: r.kind,
    title: r.kind === 'draft' ? 'Draft Timesheet Entry' : 'Missed Timesheet Entry',
    /* The calendar band for the range: Saturday before the first Monday
       through the Friday of the last week. */
    subtitle: `(${fmtDate(addDaysIso(r.from, -2))} to ${fmtDate(addDaysIso(r.to, 4))})`,
    weekStart: r.from,
    weekEnd: r.to,
    weekCount: r.weekCount,
    dayCount: r.weekCount * 5,
    expectedHours: r.weekCount * 40,
  }));
};
