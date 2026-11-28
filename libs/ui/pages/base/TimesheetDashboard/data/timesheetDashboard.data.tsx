import MoreTimeIcon from '@mui/icons-material/MoreTime';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import AssignmentIcon from '@mui/icons-material/Assignment';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import ReceiptIcon from '@mui/icons-material/Receipt';
import PeopleIcon from '@mui/icons-material/People';
import BadgeIcon from '@mui/icons-material/Badge';
import {
  ActionItem,
  ApprovalItem,
  DayStatus,
  HolidayItem,
  LeaveRow,
  TimeOffBalance,
  TimesheetDay,
} from '../types/timesheetDashboard.types';
import { approvalCounts } from '../../TimesheetApprovals/timesheetApprovals.config';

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

/** Key used to look up a month's status map: `2026-9` (monthIndex is 0-based). */
export const monthKey = (year: number, monthIndex: number): string => `${year}-${monthIndex}`;

/** Statuses are keyed per month, so every view can look up any month it spans. */
export type StatusByMonth = Record<string, Record<number, DayStatus>>;

export const OCTOBER_2026_STATUS: Record<number, DayStatus> = {
  1: 'draft',
  2: 'draft',
  3: 'holiday',
  4: 'draft',
  5: 'approved',
  6: 'draft',
  7: 'missed',
  8: 'draft',
  9: 'approved',
  10: 'rejected',
  11: 'draft',
  12: 'approved',
  13: 'pending',
  14: 'approved',
  15: 'draft',
  16: 'approved',
  17: 'holiday',
  18: 'missed',
  19: 'draft',
  20: 'draft',
  21: 'holiday', // public holiday (Ayutha Pooja) — purple full-day
  22: 'pto',
  23: 'pto',
  24: 'pto',
  25: 'pto',
  26: 'approved',
  27: 'approved',
  28: 'holiday', // public holiday (Ayutha Pooja) — purple full-day
  29: 'pto',
  30: 'pto',
  31: 'pto',
};

/* Statuses the app actually holds. Months without an entry here render as
   'none' rather than inventing data — wire the real feed in per month. */
export const STATUS_BY_MONTH: StatusByMonth = {
  [monthKey(2026, 9)]: OCTOBER_2026_STATUS,
};

export const OCTOBER_2026 = { year: 2026, monthIndex: 9 };

/** Starting date the calendar opens on — today's date so the user always
    lands on the current month. */
const _today = new Date();
export const DEFAULT_VIEW_DATE = {
  year: _today.getFullYear(),
  monthIndex: _today.getMonth(),
  day: _today.getDate(),
};

export const statusFor = (
  statusByMonth: StatusByMonth,
  year: number,
  monthIndex: number,
  day: number,
): DayStatus => statusByMonth[monthKey(year, monthIndex)]?.[day] ?? 'none';

/** Tracked time is only shown on timesheet days. Holidays and PTO are
 *   full-day (no hours), and a rejected leave application drops back to
 *   the empty state — the user must re-fill and re-submit before hours
 *   show again. */
export const timesFor = (status: DayStatus): string[] => {
  if (status !== 'draft' && status !== 'pending' && status !== 'approved' && status !== 'missed') {
    return [];
  }
  return [];
};

/** Build a month grid (Sunday-first). `monthIndex` is 0-based. */
export const buildMonthDays = (
  year: number,
  monthIndex: number,
  statusByMonth: StatusByMonth,
): TimesheetDay[] => {
  const first = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const startWeekday = first.getDay();

  // Leading days from previous month
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();
  const prevMonthIndex = monthIndex === 0 ? 11 : monthIndex - 1;
  const prevYear = monthIndex === 0 ? year - 1 : year;

  const days: TimesheetDay[] = [];

  // Previous month tail (only up to the first week needed)
  for (let i = startWeekday - 1; i >= 0; i--) {
    days.push({
      day: prevMonthDays - i,
      year: prevYear,
      inMonth: false,
      status: 'none',
      monthIndex: prevMonthIndex,
      dayOfWeek: startWeekday - 1 - i,
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const status = statusFor(statusByMonth, year, monthIndex, d);
    days.push({
      day: d,
      year,
      inMonth: true,
      status,
      times: timesFor(status),
      monthIndex,
      dayOfWeek: (first.getDay() + d - 1) % 7,
    });
  }

  // Next month head (fill to complete the final week)
  const nextMonthIndex = monthIndex === 11 ? 0 : monthIndex + 1;
  const nextYear = monthIndex === 11 ? year + 1 : year;
  let next = 1;
  while (days.length % 7 !== 0) {
    days.push({
      day: next++,
      year: nextYear,
      inMonth: false,
      status: 'none',
      monthIndex: nextMonthIndex,
      dayOfWeek: days.length % 7,
    });
  }

  return days;
};

export const timeOffBalance: TimeOffBalance[] = [
  { label: 'Privilege Leave', value: '10.5' },
  { label: 'Casual Leave', value: '0' },
  { label: 'Sick Leave', value: '0.5' },
  { label: 'Optional Holiday', value: '1' },
];

export const leaveRows: LeaveRow[] = [
  {
    id: 'lv-1',
    period: '01 Oct 2026 to 01 Oct 2026',
    type: 'Privilege Leave',
    note: 'Srinivas Penumalla',
    status: 'approved',
  },
  {
    id: 'lv-2',
    period: '30 Sep 2026 to 30 Sep 2026',
    type: 'Privilege Leave',
    note: 'Srinivas Penumalla',
    status: 'approved',
  },
  {
    id: 'lv-3',
    period: '31 Jul 2026 to 31 Jul 2026',
    type: 'Privilege Leave',
    note: 'Srinivas Penumalla',
    status: 'submitted',
  },
];

export const actionItems: ActionItem[] = [
  {
    id: 'act-1',
    title: 'Employee Privacy Policy',
    subtitle: 'Click to view the Policy',
  },
  {
    id: 'act-2',
    title: 'Missed Timesheet Entry',
    subtitle: '(10-Sep-2023 to 16-Sep-2023)',
    disabled: true,
  },
  {
    id: 'act-3',
    title: 'Timesheet Info Required',
    subtitle: '(10-May-2026 to 16-May-2026)',
    disabled: true,
  },
  {
    id: 'act-4',
    title: 'Time-Off Rejected',
    subtitle: '(08-Sep-2025 to 08-Sep-2025)',
    disabled: true,
  },
  {
    id: 'act-5',
    title: 'Time-Off Rejected',
    subtitle: '(09-Sep-2025 to 09-Sep-2025)',
    disabled: true,
  },
];

/* Each row deep-links a tab on the shared TimesheetApprovals page. The badge
   counts come from that page's config so the card and the tables never
   diverge. */
export const approvalItems: ApprovalItem[] = [
  {
    id: 'app-1',
    icon: <MoreTimeIcon sx={{ fontSize: 18 }} />,
    label: 'Timesheet Approval',
    approvalType: 'timesheet',
    count: approvalCounts.timesheet,
  },
  {
    id: 'app-2',
    icon: <RestartAltIcon sx={{ fontSize: 18 }} />,
    label: 'Reopen Timesheet Approval',
    approvalType: 'reopenTimesheet',
    count: approvalCounts.reopenTimesheet,
  },
  {
    id: 'app-3',
    icon: <EventBusyIcon sx={{ fontSize: 18 }} />,
    label: 'Time-Off Approval',
    approvalType: 'timeOff',
    count: approvalCounts.timeOff,
  },
  {
    id: 'app-4',
    icon: <AssignmentIcon sx={{ fontSize: 18 }} />,
    label: 'Project Approval',
    approvalType: 'project',
    count: approvalCounts.project,
  },
  {
    id: 'app-5',
    icon: <SupportAgentIcon sx={{ fontSize: 18 }} />,
    label: 'Customer Approval',
    approvalType: 'customer',
    count: approvalCounts.customer,
  },
  {
    id: 'app-6',
    icon: <BadgeIcon sx={{ fontSize: 18 }} />,
    label: 'Exti Approval',
    approvalType: 'exti',
    count: approvalCounts.exti,
  },
  {
    id: 'app-7',
    icon: <ReceiptIcon sx={{ fontSize: 18 }} />,
    label: 'Expense Approval',
    approvalType: 'expense',
    count: approvalCounts.expense,
  },
  {
    id: 'app-8',
    icon: <PeopleIcon sx={{ fontSize: 18 }} />,
    label: 'Employee Self Service Approval',
    approvalType: 'employeeSelfService',
    count: approvalCounts.employeeSelfService,
  },
];

export const holidays: HolidayItem[] = [
  {
    id: 'hol-1',
    month: 'OCT',
    day: '21',
    title: 'Ayutha Pooja',
  },
  { id: 'hol-2', month: 'OCT', day: '28', title: 'Ayutha Pooja' },
  { id: 'hol-3', month: 'NOV', day: '9', title: 'Day after Deepavali' },
];

export const events = [
  {
    id: 'ev-1',
    day: '21',
    month: 'OCT',
    title: 'Heartfulness at work',
    subtitle: 'We invite you to join the session of Heartfulness...',
  },
  {
    id: 'ev-2',
    day: '28',
    month: 'OCT',
    title: 'Heartfulness at work',
    subtitle: 'We invite you to join the session of Heartfulness...',
  },
];
