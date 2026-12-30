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

/* ── Duplicate-line validation ───────────────────────────────────
   Two lines that carry the same Client + Project + Task combination are
   duplicates (e.g. a line duplicated from the per-row copy action, or a
   favourited line re-added by "Copy from favourite"). A row with no
   fields entered at all keeps a quiet key, so the blank starter row
   never counts as a duplicate. */
export const lineDuplicateKey = (line: TimesheetLine): string =>
  [line.client, line.project ?? '', line.task]
    .map((field) => (field ?? '').trim().toLowerCase())
    .join('\u0000');

/** True when a line is an auto-generated leave row: the Time-Off dialog
 *  stores "—" placeholders in its inapplicable Client / Project fields. Two
 *  same-type leave rows in one week are legitimate, so they must never be
 *  flagged as user duplicates. */
export const isLeaveLine = (line: TimesheetLine): boolean =>
  line.client.trim() === '—' || (line.project ?? '').trim() === '—';

/** Whether adding a COPY of `line` would create a duplicate Client +
 *  Project + Task combination on the sheet. A copy carries `line`'s
 *  combination verbatim, and `line` itself is already on the sheet — so the
 *  copy always collides with it. Blank starter rows (nothing entered yet)
 *  and auto leave rows ("—" placeholders) are exempt: they have no real
 *  combination to collide on. Used to block the copy / duplicate actions so
 *  a second identical line can't be created. */
export const copyCreatesDuplicate = (line: TimesheetLine): boolean =>
  lineHasContent(line) && !isLeaveLine(line);

/** The 1-based positions of every line that duplicates an EARLIER line's
 *  Client + Project + Task — empty when each combination appears once. The
 *  first occurrence is kept quiet; only the later copies are reported. A
 *  fully blank starter row (no content at all) and auto leave rows never
 *  count, so two empty "New line" rows don't flag each other. */
export const duplicateLineIndices = (lines: TimesheetLine[]): number[] => {
  const seen = new Set<string>();
  return lines.flatMap((line, i) => {
    if (!lineHasContent(line) || isLeaveLine(line)) return [];
    const key = lineDuplicateKey(line);
    const dup = seen.has(key);
    if (!dup) seen.add(key);
    return dup ? [i + 1] : [];
  });
};
