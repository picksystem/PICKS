/* The demo dataset's "today" lives here so the dashboard card and the
   Calendar Details page mark the same cell. Both read status data from the
   dashboard's data module — this file only pins the anchor date and
   exposes it in the shape each consumer needs. */
import { DEFAULT_VIEW_DATE } from '../../TimesheetDashboard/data/timesheetDashboard.data';

/** The calendar's anchor date — the cell the "today" ring sits on. */
export const TODAY = DEFAULT_VIEW_DATE;

export const isToday = (y: number, m: number, d: number) =>
  y === TODAY.year && m === TODAY.monthIndex && d === TODAY.day;
