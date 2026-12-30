import type { ILeaveRequest, IMissedTimesheetEntry } from '@serviceops/interfaces';
import { buildMyActionItems } from '../data/myActionItems';

const missed = (over: Partial<IMissedTimesheetEntry> = {}): IMissedTimesheetEntry => ({
  id: 'missed-0',
  kind: 'missed',
  title: 'Missed Timesheet Entry',
  subtitle: '(03 Oct 2026 to 09 Oct 2026)',
  weekStart: '2026-10-05',
  weekEnd: '2026-10-05',
  weekCount: 1,
  dayCount: 5,
  expectedHours: 40,
  ...over,
});

const leave = (over: Partial<ILeaveRequest> = {}): ILeaveRequest => ({
  id: 'leave-1',
  leaveType: 'Privilege Leave',
  period: '08 Sep 2026 to 08 Sep 2026',
  startDate: '2026-09-08',
  endDate: '2026-09-08',
  days: 1,
  reason: null,
  status: 'rejected',
  submittedOn: '01 Sep 2026',
  note: '—',
  approvedBy: null,
  ...over,
});

describe('buildMyActionItems', () => {
  const noop = () => undefined;

  it('returns no rows when nothing is missed and nothing was rejected', () => {
    const items = buildMyActionItems({
      missedEntries: [],
      leaveRequests: [],
      onOpenWeek: noop,
      onOpenLeave: noop,
    });
    expect(items).toEqual([]);
  });

  it('adds one row per missed-timesheet range and opens its first week', () => {
    const onOpenWeek = jest.fn();
    const items = buildMyActionItems({
      missedEntries: [
        missed(),
        missed({
          id: 'missed-1',
          weekStart: '2026-10-19',
          subtitle: '(17 Oct 2026 to 30 Oct 2026)',
        }),
      ],
      leaveRequests: [],
      onOpenWeek,
      onOpenLeave: noop,
    });

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      id: 'act-missed-0',
      title: 'Missed Timesheet Entry',
      subtitle: '(03 Oct 2026 to 09 Oct 2026)',
    });
    items[0].onClick?.();
    expect(onOpenWeek).toHaveBeenLastCalledWith('2026-10-05');
    items[1].onClick?.();
    expect(onOpenWeek).toHaveBeenLastCalledWith('2026-10-19');
  });

  it('adds a row for a draft entry and opens that draft week', () => {
    const onOpenWeek = jest.fn();
    const items = buildMyActionItems({
      missedEntries: [
        missed({
          id: 'draft-0',
          kind: 'draft',
          title: 'Draft Timesheet Entry',
          subtitle: '(10 Oct 2026 to 16 Oct 2026)',
          weekStart: '2026-10-12',
        }),
      ],
      leaveRequests: [],
      onOpenWeek,
      onOpenLeave: noop,
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: 'act-draft-0',
      title: 'Draft Timesheet Entry',
      subtitle: '(10 Oct 2026 to 16 Oct 2026)',
    });
    items[0].onClick?.();
    expect(onOpenWeek).toHaveBeenLastCalledWith('2026-10-12');
  });

  it('adds a row for a rejected entry and opens that rejected week', () => {
    const onOpenWeek = jest.fn();
    const items = buildMyActionItems({
      missedEntries: [
        missed({
          id: 'rejected-0',
          kind: 'rejected',
          title: 'Rejected Timesheet Entry',
          subtitle: '(10 Nov 2026 to 16 Nov 2026)',
          weekStart: '2026-11-09',
        }),
      ],
      leaveRequests: [],
      onOpenWeek,
      onOpenLeave: noop,
    });

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: 'act-rejected-0',
      title: 'Rejected Timesheet Entry',
      subtitle: '(10 Nov 2026 to 16 Nov 2026)',
    });
    items[0].onClick?.();
    expect(onOpenWeek).toHaveBeenLastCalledWith('2026-11-09');
  });

  it('keeps mixed missed, draft and rejected entries in input order', () => {
    const items = buildMyActionItems({
      missedEntries: [
        missed(),
        missed({
          id: 'draft-1',
          kind: 'draft',
          title: 'Draft Timesheet Entry',
          subtitle: '(17 Oct 2026 to 23 Oct 2026)',
          weekStart: '2026-10-19',
        }),
        missed({
          id: 'rejected-1',
          kind: 'rejected',
          title: 'Rejected Timesheet Entry',
          subtitle: '(24 Oct 2026 to 30 Oct 2026)',
          weekStart: '2026-10-26',
        }),
      ],
      leaveRequests: [],
      onOpenWeek: noop,
      onOpenLeave: noop,
    });

    expect(items).toHaveLength(3);
    expect(items.map((i) => i.title)).toEqual([
      'Missed Timesheet Entry',
      'Draft Timesheet Entry',
      'Rejected Timesheet Entry',
    ]);
  });

  it('adds a row only for rejected leave requests and opens the leave page', () => {
    const onOpenLeave = jest.fn();
    const items = buildMyActionItems({
      missedEntries: [],
      leaveRequests: [
        leave({ id: 'a', status: 'rejected' }),
        leave({ id: 'b', status: 'submitted' }),
        leave({ id: 'c', status: 'approved' }),
        leave({ id: 'd', status: 'cancelled' }),
        leave({ id: 'e', status: 'rejected', period: '09 Sep 2026 to 09 Sep 2026' }),
      ],
      onOpenWeek: noop,
      onOpenLeave,
    });

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      id: 'act-leave-a',
      title: 'Time-Off Rejected',
      subtitle: '(08 Sep 2026 to 08 Sep 2026)',
    });
    expect(items[1]).toMatchObject({ id: 'act-leave-e' });
    items[0].onClick?.();
    expect(onOpenLeave).toHaveBeenCalledTimes(1);
  });

  it('returns only rows that carry live data (no hardcoded fake ranges)', () => {
    const items = buildMyActionItems({
      missedEntries: [],
      leaveRequests: [],
      onOpenWeek: noop,
      onOpenLeave: noop,
    });
    expect(items.some((i) => i.title === 'Timesheet Info Required')).toBe(false);
    expect(items.some((i) => i.title === 'Time-Off Rejected')).toBe(false);
  });
});
