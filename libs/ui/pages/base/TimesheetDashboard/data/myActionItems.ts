import type { ILeaveRequest, IMissedTimesheetEntry } from '@serviceops/interfaces';
import type { ActionItem } from '../types/timesheetDashboard.types';

export interface BuildMyActionItemsInput {
  /** Missed-week ranges from GET /api/user/timesheet/missed-entries */
  missedEntries: IMissedTimesheetEntry[];
  /** Every leave request of the user — the rejected ones become action rows */
  leaveRequests: ILeaveRequest[];
  /** Open the timesheet submit page for the week (Monday, "YYYY-MM-DD") */
  onOpenWeek: (weekStart: string) => void;
  /** Open the personal-leave page */
  onOpenLeave: () => void;
}

/**
 * The My Action card's rows, built only from live data:
 * - one row per flagged timesheet WEEK (the API returns one entry per week —
 *   "03 Oct to 09 Oct", "10 Oct to 16 Oct", … — never a merged multi-week range)
 * - one row per rejected time-off request
 */
export const buildMyActionItems = ({
  missedEntries,
  leaveRequests,
  onOpenWeek,
  onOpenLeave,
}: BuildMyActionItemsInput): ActionItem[] => {
  const missedItems: ActionItem[] = missedEntries.map((entry) => ({
    id: `act-${entry.id}`,
    title: entry.title,
    subtitle: entry.subtitle,
    onClick: () => onOpenWeek(entry.weekStart),
  }));

  const rejectedItems: ActionItem[] = leaveRequests
    .filter((request) => request.status === 'rejected')
    .map((request) => ({
      id: `act-leave-${request.id}`,
      title: 'Time-Off Rejected',
      subtitle: `(${request.period})`,
      onClick: onOpenLeave,
    }));

  return [...missedItems, ...rejectedItems];
};
