import { DayStatus, TimesheetDay, CalendarDetailViewMode } from '../types/timesheetCalendar.types';
/* Tracked times come from the dashboard's single source of truth so the
   page and the card never disagree about what a status means. */
import { timesFor } from '../../TimesheetDashboard/data/timesheetDashboard.data';

/**
 * The Calendar Details page shows a whole year as twelve month blocks laid
 * out six across, then two rows — every day of the year at a glance, with
 * each day's status tinted the same way the dashboard's cards are.
 */

/** Sunday-first weekday initials for the compact header row. */
export const WEEKDAY_INITIALS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** Full weekday names for the wide header row on larger screens. */
export const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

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

/** Tint + readable foreground per status, matching the dashboard palette. */
export const STATUS_COLORS: Record<DayStatus, string> = {
  draft: '#2563eb',
  approved: '#008a00',
  missed: '#d97706',
  holiday: '#6b7280',
  rejected: '#d32029',
  none: '#e2e8f0',
};

export const STATUS_LABELS: Record<DayStatus, string> = {
  draft: 'Draft',
  approved: 'Approved',
  missed: 'Missed Entry',
  holiday: 'Holiday',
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
  /** Padded Sunday-first cells; `null` before the 1st. */
  cells: (TimesheetDay | null)[];
}

const statusFor = (
  statusByMonth: Record<string, Record<number, DayStatus>>,
  year: number,
  monthIndex: number,
  day: number,
): DayStatus => statusByMonth[`${year}-${monthIndex}`]?.[day] ?? 'none';

/** Build one month block, padded to whole weeks, Sunday first. */
export const buildCalendarMonth = (
  year: number,
  monthIndex: number,
  statusByMonth: Record<string, Record<number, DayStatus>>,
): CalendarMonth => {
  const first = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const statusCounts: Partial<Record<DayStatus, number>> = {};
  let entryCount = 0;

  const cells: (TimesheetDay | null)[] = Array.from({ length: first.getDay() }, () => null);

  for (let d = 1; d <= daysInMonth; d++) {
    const status = statusFor(statusByMonth, year, monthIndex, d);
    if (status !== 'none') {
      entryCount += 1;
      statusCounts[status] = (statusCounts[status] ?? 0) + 1;
    }
    cells.push({
      day: d,
      year,
      inMonth: true,
      status,
      monthIndex,
      dayOfWeek: (first.getDay() + d - 1) % 7,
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

/** A single, wider month block: the same day grid as a year-view card, but
 * sized to fill the month view and with the tracked time under each day. */
export const buildCalendarWideMonth = (
  year: number,
  monthIndex: number,
  statusByMonth: Record<string, Record<number, DayStatus>>,
): CalendarMonth => {
  const block = buildCalendarMonth(year, monthIndex, statusByMonth);
  block.cells = block.cells.map((cell) =>
    cell ? { ...cell, times: timesFor(cell.status) } : cell,
  );
  return block;
};

/** Seven days (Sunday-first) around `day`, spanning months when the week
 * crosses a boundary. Out-of-week days carry no status. */
export const buildCalendarWeek = (
  year: number,
  monthIndex: number,
  day: number,
  statusByMonth: Record<string, Record<number, DayStatus>>,
): TimesheetDay[] => {
  const anchor = new Date(year, monthIndex, day);
  const start = new Date(year, monthIndex, day - anchor.getDay());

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
      dayOfWeek: d.getDay(),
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

/** Days in a month block that match the (case-insensitive) query. Empty
 * query matches everything. */
export const filterMonthCells = (month: CalendarMonth, query: string): number[] =>
  month.cells.filter((c) => c && matchesSearch(c, query)).map((c) => c!.day);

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

/** The six rows of the legend shown under the calendar. */
export const CALENDAR_LEGEND: { label: string; status: DayStatus }[] = [
  { label: 'Draft', status: 'draft' },
  { label: 'Approved', status: 'approved' },
  { label: 'Missed Entry', status: 'missed' },
  { label: 'Holiday', status: 'holiday' },
  { label: 'Rejected', status: 'rejected' },
];
