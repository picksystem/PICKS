import { TimesheetLine } from '../types/timesheet.types';
import {
  activeMissingFields,
  copyCreatesDuplicate,
  duplicateLineIndices,
  isLeaveLine,
  lineDuplicateKey,
  lineHasContent,
  missingFieldsForLine,
} from '../lineValidation';

/* Minimal line factory: blank starter row, fields overridden per test. */
const line = (over: Partial<TimesheetLine> = {}): TimesheetLine => ({
  id: 'l1',
  client: '',
  project: '',
  task: '',
  externalNote: '',
  internalNote: '',
  billable: true,
  dayValues: {},
  status: 'open',
  ...over,
});

const dev = (id: string, client = 'sai', project = 'Ticket Info', task = 'Development') =>
  line({ id, client, project, task });

describe('missingFieldsForLine / lineHasContent / activeMissingFields', () => {
  it('reports all three fields on a blank starter row', () => {
    expect(missingFieldsForLine(line())).toEqual(['client', 'project', 'task']);
  });

  it('reports only the absent fields on a partially filled row', () => {
    expect(missingFieldsForLine(line({ client: 'sai', task: 'Development' }))).toEqual(['project']);
  });

  it('reads whitespace-only values as missing', () => {
    expect(missingFieldsForLine(line({ client: '   ', project: 'p', task: 't' }))).toEqual([
      'client',
    ]);
  });

  it('counts a row with any field as content', () => {
    expect(lineHasContent(line())).toBe(false);
    expect(lineHasContent(line({ task: 'Development' }))).toBe(true);
    expect(lineHasContent(line({ client: 'x', project: '', task: '' }))).toBe(true);
  });

  it('only flags missing fields on rows that carry content', () => {
    expect(activeMissingFields(line())).toEqual([]);
    expect(activeMissingFields(line({ client: 'sai' }))).toEqual(['project', 'task']);
    expect(activeMissingFields(line({ client: 'sai', project: 'p', task: 't' }))).toEqual([]);
  });
});

describe('lineDuplicateKey', () => {
  it('is case/whitespace-insensitive and includes project', () => {
    expect(lineDuplicateKey(line({ client: '  Sai ', project: ' Ticket ', task: 'DEV' }))).toBe(
      lineDuplicateKey(line({ client: 'sai', project: 'ticket', task: 'dev' })),
    );
  });

  it('separates keys by project', () => {
    expect(lineDuplicateKey(dev('a', 'sai', 'Alpha', 'Development'))).not.toBe(
      lineDuplicateKey(dev('b', 'sai', 'Beta', 'Development')),
    );
  });

  it('keeps a quiet key for a blank starter row', () => {
    expect(lineDuplicateKey(line())).toBe('\u0000\u0000');
  });
});

describe('isLeaveLine / copyCreatesDuplicate', () => {
  it('treats the em-dash placeholder as a leave row', () => {
    expect(isLeaveLine(line({ client: '—', project: '—', task: 'Vacation' }))).toBe(true);
    expect(isLeaveLine(line({ client: 'sai', project: '—', task: 'Vacation' }))).toBe(true);
  });

  it('blocks copying content-bearing lines (a copy always collides with its source)', () => {
    expect(copyCreatesDuplicate(dev('a'))).toBe(true);
  });

  it('allows re-adding blank starter rows and leave rows', () => {
    expect(copyCreatesDuplicate(line())).toBe(false);
    expect(copyCreatesDuplicate(line({ client: '—', project: '—', task: 'Vacation' }))).toBe(false);
  });
});

describe('duplicateLineIndices', () => {
  it('returns empty when every combination is unique', () => {
    expect(
      duplicateLineIndices([
        dev('a', 'sai', 'A', 'Dev'),
        dev('b', 'sai', 'B', 'Dev'),
        dev('c', 'sdsd', 'A', 'Dev'),
      ]),
    ).toEqual([]);
  });

  it('reports the LATER copies (1-based) of a repeated combination', () => {
    /* a and b already share the default combination, so b (pos 2) is a
       duplicate too, and c (pos 3) repeats it a third time. */
    expect(
      duplicateLineIndices([dev('a'), dev('b'), dev('c', 'sai', 'Ticket Info', 'Development')]),
    ).toEqual([2, 3]);
  });

  it('flags a single repeat exactly once', () => {
    expect(duplicateLineIndices([dev('a'), dev('b', 'sdsd', 'Other', 'Development')])).toEqual([]);
    expect(
      duplicateLineIndices([dev('a'), dev('b', 'sdsd', 'Other', 'Development'), dev('c')]),
    ).toEqual([3]);
  });

  it('flags every repeated case-insensitive copy after the first', () => {
    expect(
      duplicateLineIndices([
        dev('a'),
        dev('b', 'sai', 'Ticket Info', 'Development'),
        dev('c', ' SAI ', 'ticket info', 'development'),
      ]),
    ).toEqual([2, 3]);
  });

  it('ignores blank starter rows and leave rows', () => {
    expect(
      duplicateLineIndices([
        line(),
        line(),
        line({ client: '—', project: '—', task: 'Vacation' }),
        line({ client: '—', project: '—', task: 'Vacation' }),
      ]),
    ).toEqual([]);
  });

  it('never counts the first occurrence of a combination', () => {
    expect(duplicateLineIndices([dev('a'), dev('b')])).toEqual([2]);
  });
});
