import { TimesheetLine } from './types/timesheet.types';

/* The three mandatory fields on a timesheet line, in display order. A line
 *  only counts as complete when all three carry a value — leave rows save
 *  with a "—" placeholder for their inapplicable Client / Project, so they
 *  satisfy the rule too. */
export const REQUIRED_LINE_FIELDS = ['client', 'project', 'task'] as const;

export type RequiredLineField = (typeof REQUIRED_LINE_FIELDS)[number];

/** The mandatory fields a line is still missing. A leave row keeps "—" in its
 *  Client / Project, so it reads as complete once its Task is set. */
export const missingFieldsForLine = (line: TimesheetLine): RequiredLineField[] =>
  REQUIRED_LINE_FIELDS.filter((field) => (line[field] ?? '').trim() === '');

/** True when a row carries any content — a fully blank "New line" starter
 *  stays quiet until something is entered. */
export const lineHasContent = (line: TimesheetLine): boolean =>
  REQUIRED_LINE_FIELDS.some((field) => (line[field] ?? '').trim() !== '');

/** The required fields missing on a row worth flagging: only rows that have
 *  content are called out, so a blank starter line doesn't light up red. */
export const activeMissingFields = (line: TimesheetLine): RequiredLineField[] =>
  lineHasContent(line) ? missingFieldsForLine(line) : [];
