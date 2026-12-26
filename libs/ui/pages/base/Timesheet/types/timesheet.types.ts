export type TimesheetStatus = 'open' | 'draft' | 'pending' | 'approved' | 'rejected' | 'submitted';

export interface DayEntry {
  key: string;
  day: string;
  date: string;
  hours: number;
}

export interface TimesheetLine {
  id: string;
  client: string;
  project?: string;
  task: string;
  externalNote: string;
  internalNote: string;
  billable: boolean;
  dayValues: Record<string, number>;
  /** Per-day external notes keyed by the local short day key ("mon"…"sun"). */
  dayExternalNotes?: Record<string, string>;
  /** Per-day internal notes keyed by the local short day key ("mon"…"sun"). */
  dayInternalNotes?: Record<string, string>;
  status: TimesheetStatus;
  liked?: boolean;
  favourited?: boolean;
  attachments?: string[];
}

export interface ApprovalEntry {
  id: string;
  period: string;
  status: TimesheetStatus;
  submittedOn: string;
  submittedBy: string;
  approvedBy: string;
}
