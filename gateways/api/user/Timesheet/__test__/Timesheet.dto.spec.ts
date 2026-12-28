import { CreateTimesheetLineSchema } from '../Timesheet.dto';

/** A valid, complete timesheet line (all day values zero is fine — the rule
 *  under test is the mandatory Client / Project / Task trio, not the hours). */
const validLine = () => ({
  client: 'Acme',
  project: 'Portal',
  task: 'Development',
  externalNote: null,
  internalNote: null,
  billable: true,
  dayExternalNotes: null,
  dayInternalNotes: null,
  monday: 0,
  tuesday: 0,
  wednesday: 0,
  thursday: 0,
  friday: 0,
  saturday: 0,
  sunday: 0,
});

describe('CreateTimesheetLineSchema mandatory fields', () => {
  it('accepts a complete line', () => {
    expect(CreateTimesheetLineSchema.isValidSync(validLine())).toBe(true);
  });

  it('accepts the "—" placeholder used by leave rows', () => {
    const line = validLine();
    line.client = '—';
    line.project = '—';
    expect(CreateTimesheetLineSchema.isValidSync(line)).toBe(true);
  });

  it.each(['client', 'project', 'task'] as const)('rejects when %s is absent', (field) => {
    const line = validLine();
    delete line[field];
    expect(CreateTimesheetLineSchema.isValidSync(line)).toBe(false);
  });

  it.each(['client', 'project', 'task'] as const)(
    'rejects when %s is whitespace-only',
    (field) => {
      const line = validLine();
      line[field] = '   ';
      expect(CreateTimesheetLineSchema.isValidSync(line)).toBe(false);
    },
  );
});
