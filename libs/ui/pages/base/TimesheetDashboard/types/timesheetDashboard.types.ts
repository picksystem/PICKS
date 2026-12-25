/**
 * A day's timesheet/leave state:
 * - draft / pending / approved / missed  → timesheet days, drawn as a
 *   line-level colour under the day
 * - pto / holiday                        → full-day colour (personal time
 *   off and public holidays paint the whole cell)
 * - rejected                             → a leave application that was
 *   rejected; the day drops back to the no-colour "no entry" state until it
 *   is re-filled and re-submitted
 * - none                                 → nothing recorded
 */
export type DayStatus =
  | 'draft'
  | 'pending'
  | 'submitted'
  | 'approved'
  | 'missed'
  | 'pto'
  | 'holiday'
  | 'rejected'
  | 'none';

export interface TimesheetDay {
  day: number;
  /** calendar year the day belongs to — needed once the grid spans months */
  year: number;
  inMonth: boolean;
  status: DayStatus;
  times?: string[];
  /** 0-indexed month (0-11) the day belongs to */
  monthIndex: number;
  dayOfWeek: number; // column index in the Saturday-first grid (0 = Sat … 6 = Fri)
}

export interface DayMenu {
  anchorEl: HTMLElement | null;
  day: number;
  open: boolean;
  /** which side of the anchor the menu pops out — day cells open it to the
      left (default), the week edit mark opens it to the right */
  side: 'left' | 'right';
  /** The week's days, used to compute the Monday when navigating to submit */
  week?: TimesheetDay[];
}

export interface TimeOffBalance {
  label: string;
  value: string;
}

export interface LeaveRow {
  id: string;
  period: string;
  type: string;
  note: string;
  status: 'submitted' | 'approved' | 'rejected';
}

export interface ActionItem {
  id: string;
  title: string;
  subtitle: string;
  disabled?: boolean;
  onClick?: () => void;
}

export interface ApprovalItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  count: number;
  /** Tab key on the shared TimesheetApprovals page this row deep-links to */
  approvalType?: string;
}

export interface HolidayItem {
  id: string;
  month: string;
  day: string;
  title: string;
  leaveStatus?: 'public' | 'approved' | 'submitted';
}

export interface EventItem {
  id: string;
  day: string;
  month: string;
  title: string;
  subtitle: string;
}
