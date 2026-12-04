/* The status vocabulary lives on the dashboard so both surfaces read the
   same enum. */
import type { DayStatus } from '../../TimesheetDashboard/types/timesheetDashboard.types';

export type { DayStatus };

/** The renderings the Calendar Details page can switch between. */
export type CalendarDetailViewMode = 'week' | 'month' | 'year';

/** One day cell in a month block. */
export interface TimesheetDay {
  day: number;
  year: number;
  inMonth: boolean;
  status: DayStatus;
  /** tracked times for the day, e.g. ["08:00"] — undefined when nothing is logged */
  times?: string[];
  /** 0-indexed month (0-11) */
  monthIndex: number;
  /** 0 = Saturday (column index in the Saturday-first grid) */
  dayOfWeek: number;
}
