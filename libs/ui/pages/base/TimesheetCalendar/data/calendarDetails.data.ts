import { DayStatus, TimesheetDay, CalendarDetailViewMode } from '../types/timesheetCalendar.types';
/* Tracked times come from the dashboard's single source of truth so the
   page and the card never disagree about what a status means. */
import {
  timesFor,
  buildMonthDays,
} from '../../TimesheetDashboard/data/timesheetDashboard.data';

/**
 * The Calendar Details page shows a whole year as twelve month blocks laid
 * out six across, then two rows — every day of the year at a glance, with
 * each day's status tinted the same way the dashboard's cards are.
 */

/** Saturday-first weekday initials for the compact header row (matches the
    dashboard card and the timesheet submit page). */
export const WEEKDAY_INITIALS = ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr'];

/** Full weekday names for the wide header row on larger screens. */
export const WEEKDAY_NAMES = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

/** Month names, indexed 0-11. */
export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Colour rule (shared with the dashboard card):
 * - timesheet days (draft / pending / approved / missed) use the line-level
 *   colour — draft light blue, pending orange, approved green, missed red
 * - PTO and public holidays paint the FULL day (green and purple)
 * - a rejected leave application reverts to the colourless "no entry" state
 */
export const STATUS_COLORS: Record<DayStatus, string> = {
  draft: '#2563eb',
  pending: '#d97706',
  submitted: '#d97706',
  approved: '#008a00',
  missed: '#d32029',
  pto: '#008a00',
  holiday: '#7c3aed',
  rejected: '#e2e8f0',
  none: '#e2e8f0',
};

/** Statuses that tint the whole day instead of drawing the status line. */
export const FULL_DAY_STATUSES: Record<string, boolean> = { pto: true, holiday: true };

export const STATUS_LABELS: Record<DayStatus, string> = {
  draft: 'Draft',
  pending: 'Pending for Approval',
  submitted: 'Submitted',
  approved: 'Approved',
  missed: 'Missed Entry',
  pto: 'PTO',
  holiday: 'Public Holiday',
  rejected: 'Rejected',
  none: 'No Entry',
};

/** One month block: its title, roll-up counts and padded day cells. */
export interface CalendarMonth {
  year: number;
  monthIndex: number;
  label: string;
  /** Days that carry any status other than 'none'. */
  entryCount: number;
  statusCounts: Partial<Record<DayStatus, number>>;
  /** Padded Saturday-first cells (rows run Sat → Fri); `null` before the 1st. */
  cells: (TimesheetDay | null)[];
}

const statusFor = (
  statusByMonth: Record<string, Record<number, DayStatus>>,
  year: number,
  monthIndex: number,
  day: number,
): DayStatus => statusByMonth[`${year}-${monthIndex}`]?.[day] ?? 'none';

/** Build one month block, padded to whole weeks, Saturday first (rows run
    Sat → Fri, matching the dashboard card and the timesheet submit page). */
export const buildCalendarMonth = (
  year: number,
  monthIndex: number,
  statusByMonth: Record<string, Record<number, DayStatus>>,
): CalendarMonth => {
  const first = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const statusCounts: Partial<Record<DayStatus, number>> = {};
  let entryCount = 0;

  /* Cells before the 1st to reach its Saturday (0 = the 1st is a Saturday). */
  const leadingCells = (first.getDay() + 1) % 7;
  const cells: (TimesheetDay | null)[] = Array.from({ length: leadingCells }, () => null);

  for (let d = 1; d <= daysInMonth; d++) {
    const status = statusFor(statusByMonth, year, monthIndex, d);
    /* 'none' and 'rejected' both render colourless — neither is a recorded
       entry, so neither counts. */
    if (status !== 'none' && status !== 'rejected') {
      entryCount += 1;
      statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    }
    cells.push({
      day: d,
      year,
      inMonth: true,
      status,
      monthIndex,
      dayOfWeek: (new Date(year, monthIndex, d).getDay() + 1) % 7,
    });
  }

  /* Pad the tail so every block is a whole number of weeks — keeps the
     rows of month blocks visually aligned. */
  while (cells.length % 7 !== 0) cells.push(null);

  return {
    year,
    monthIndex,
    label: `${MONTH_NAMES[monthIndex]} ${year}`,
    entryCount,
    statusCounts,
    cells,
  };
};

/** All twelve month blocks for a year, in calendar order. */
export const buildCalendarYear = (
  year: number,
  statusByMonth: Record<string, Record<number, DayStatus>>,
): CalendarMonth[] =>
  Array.from({ length: 12 }, (_, m) => buildCalendarMonth(year, m, statusByMonth));

/* ── Dashboard-identical month grid ─────────────────────────────────────
   The month and year views render the calendar the same way the
   timesheet dashboard card does, so they build their days with the
   dashboard's own `buildMonthDays` (leading/trailing out-of-month days
   included, as the reference shows 28-29-30 before the 1st). */
export type CalendarMonthDay = TimesheetDay & { times: string[] };

/** All the days a month grid shows — in-month plus surrounding months'
 * spillover, with each day's tracked times attached. */
export const buildCalendarMonthDays = (
  year: number,
  monthIndex: number,
  statusByMonth: Record<string, Record<number, DayStatus>>,
): CalendarMonthDay[] =>
  buildMonthDays(year, monthIndex, statusByMonth).map((d) => ({
    ...d,
    times: timesFor(d.status),
  }));

/** Split the flat day grid into week rows (Sat → Fri), one per calendar
 * row, so each row can carry its own edit/add marker strip. */
export const buildCalendarMonthWeeks = (
  year: number,
  monthIndex: number,
  statusByMonth: Record<string, Record<number, DayStatus>>,
): CalendarMonthDay[][] => {
  const days = buildCalendarMonthDays(year, monthIndex, statusByMonth);
  const weeks: CalendarMonthDay[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return weeks;
};

/** Seven days (Saturday-first, Sat → Fri) around `day`, spanning months
 * when the week crosses a boundary. Out-of-week days carry no status. */
export const buildCalendarWeek = (
  year: number,
  monthIndex: number,
  day: number,
  statusByMonth: Record<string, Record<number, DayStatus>>,
): TimesheetDay[] => {
  const anchor = new Date(year, monthIndex, day);
  /* Back to the row's Saturday: (getDay() + 1) % 7 is the offset of the
     day from its Saturday (0 = the day itself is a Saturday). */
  const start = new Date(year, monthIndex, day - ((anchor.getDay() + 1) % 7));

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const dYear = d.getFullYear();
    const dMonth = d.getMonth();
    const dDay = d.getDate();
    const status = statusFor(statusByMonth, dYear, dMonth, dDay);
    return {
      day: dDay,
      year: dYear,
      inMonth: dMonth === monthIndex && dYear === year,
      status,
      times: timesFor(status),
      monthIndex: dMonth,
      dayOfWeek: (d.getDay() + 1) % 7,
    };
  });
};

/** The view options for the segment control, in display order. */
export const CALENDAR_VIEW_OPTIONS: { value: CalendarDetailViewMode; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

/** A searchable day: "20 October 2026" plus a human status, for matching
 * against the search box. */
export const daySearchText = (d: TimesheetDay): string =>
  `${String(d.day).padStart(2, '0')} ${MONTH_NAMES[d.monthIndex]} ${d.year}`;

/** Does a day match the query? The query is split on whitespace; every word
 * must hit some facet of the day (day number, month name, status label or
 * the full "20 October 2026" form). Empty query matches everything. */
export const matchesSearch = (d: TimesheetDay, query: string): boolean => {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const facets = [
    String(d.day),
    String(d.day).padStart(2, '0'),
    String(d.year),
    MONTH_NAMES[d.monthIndex].toLowerCase(),
    MONTH_NAMES[d.monthIndex].toLowerCase().slice(0, 3),
    STATUS_LABELS[d.status].toLowerCase(),
    daySearchText(d).toLowerCase(),
  ];

  return q.split(/\s+/).every((word) => facets.some((f) => f.includes(word)));
};

/** Legend rows — one per status. The dashboard legend draws every row with
 * a thin line swatch (even the full-day tints), so this list carries no
 * shape of its own. Rejected is deliberately absent — it renders
 * colourless, so a legend swatch would be a lie. */
export const CALENDAR_LEGEND: { label: string; status: DayStatus }[] = [
  { label: 'Draft', status: 'draft' },
  { label: 'Pending for Approval', status: 'pending' },
  { label: 'Approved', status: 'approved' },
  { label: 'Missed Entry', status: 'missed' },
  { label: 'PTO', status: 'pto' },
  { label: 'Public Holiday', status: 'holiday' },
];

/** KPI strip ordering — the five statuses the calendar actually counts
 * (rejected days are colourless and are NOT recorded entries, so they are
 * deliberately excluded — the same reason CALENDAR_LEGEND omits them). */
export const KPI_STATUSES: DayStatus[] = [
  'draft',
  'pending',
  'approved',
  'missed',
  'pto',
  'holiday',
];
