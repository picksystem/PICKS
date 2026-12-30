import {
  TIMESHEET_START_WEEK,
  addDaysIso,
  bandPeriodLabel,
  buildMissedEntries,
  weekStartOf,
  workingHoursOf,
  type TimesheetWeekSheet,
} from '../missedEntries';

/** Build a sheet with one line carrying the given Mon–Fri hours.
 *  Defaults to a settled ("approved") status — a filed, closed week. */
const sheet = (
  weekStart: string,
  monFri: [number, number, number, number, number] = [8, 8, 8, 8, 8],
  status: TimesheetWeekSheet['status'] = 'approved',
): TimesheetWeekSheet => ({
  weekStart,
  status,
  lines: [
    {
      monday: monFri[0],
      tuesday: monFri[1],
      wednesday: monFri[2],
      thursday: monFri[3],
      friday: monFri[4],
    },
  ],
});

describe('missedEntries helpers', () => {
  describe('weekStartOf', () => {
    it('returns the Monday of the local week, YYYY-MM-DD', () => {
      expect(weekStartOf(new Date(2026, 11, 27))).toBe('2026-12-21'); // Sunday
      expect(weekStartOf(new Date(2026, 11, 21))).toBe('2026-12-21'); // Monday
      expect(weekStartOf(new Date(2026, 9, 1))).toBe('2026-09-28'); // Thursday
    });

    it('crosses a month/year boundary correctly', () => {
      expect(weekStartOf(new Date(2027, 0, 1))).toBe('2026-12-28'); // Friday
      expect(weekStartOf(new Date(2026, 11, 31))).toBe('2026-12-28'); // Thursday
    });
  });

  describe('addDaysIso', () => {
    it('adds/subtracts days without drifting across months', () => {
      expect(addDaysIso('2026-10-05', 7)).toBe('2026-10-12');
      expect(addDaysIso('2026-10-05', -2)).toBe('2026-10-03');
      expect(addDaysIso('2026-12-28', 7)).toBe('2027-01-04');
      expect(addDaysIso('2026-03-01', -1)).toBe('2026-02-28');
    });
  });

  describe('bandPeriodLabel', () => {
    it('prints the week as a Saturday-to-Friday band (bandStart = Monday - 2, bandEnd = Monday + 4)', () => {
      // Week keyed by Monday 05 Oct 2026 → the owning band is Sat 03 to Fri 09 Oct.
      expect(bandPeriodLabel('2026-10-05')).toBe('03 Oct 2026  -  09 Oct 2026');
      // Week keyed by Monday 07 Dec 2026 → band Sat 05 to Fri 11 Dec (never Mon–Sun 07–13 Dec).
      expect(bandPeriodLabel('2026-12-07')).toBe('05 Dec 2026  -  11 Dec 2026');
      // Week keyed by Monday 09 Nov 2026 → band Sat 07 to Fri 13 Nov.
      expect(bandPeriodLabel('2026-11-09')).toBe('07 Nov 2026  -  13 Nov 2026');
    });

    it('crosses the month boundary for bands whose Saturday/Sunday fall in the previous month', () => {
      // Monday 07 Sep 2026 → band Sat 05 to Fri 11 Sep (within the month).
      expect(bandPeriodLabel('2026-09-07')).toBe('05 Sept 2026  -  11 Sept 2026');
      // Monday 28 Dec 2026 → band Sat 26 Dec to Fri 01 Jan (crosses the year).
      expect(bandPeriodLabel('2026-12-28')).toBe('26 Dec 2026  -  01 Jan 2027');
      // Monday 02 Nov 2026 → band Sat 31 Oct to Fri 06 Nov.
      expect(bandPeriodLabel('2026-11-02')).toBe('31 Oct 2026  -  06 Nov 2026');
      // Monday 05 Jan 2027 → band Sat 03 to Fri 09 Jan.
      expect(bandPeriodLabel('2027-01-05')).toBe('03 Jan 2027  -  09 Jan 2027');
      // Monday 04 Jan 2027 → band Sat 02 to Fri 08 Jan.
      expect(bandPeriodLabel('2027-01-04')).toBe('02 Jan 2027  -  08 Jan 2027');
      // Monday 05 Jan 2026 → band Sat 03 to Fri 09 Jan (year start).
      expect(bandPeriodLabel('2026-01-05')).toBe('03 Jan 2026  -  09 Jan 2026');
    });

    it('matches the approval-period style: en-GB "DD Mon YYYY" dates with two spaces around the dash', () => {
      // Same dates as the missed-entry subtitle "(03 Oct 2026 to 09 Oct 2026)",
      // but in the periodLabel formatting used by the approval tables.
      expect(bandPeriodLabel('2026-10-05')).toBe('03 Oct 2026  -  09 Oct 2026');
      expect(bandPeriodLabel('2026-10-05')).not.toContain('05 Oct 2026'); // not Monday-to-Sunday
      expect(bandPeriodLabel('2026-10-05')).not.toContain('11 Oct');
    });
  });

  describe('workingHoursOf', () => {
    it('sums all seven days (the weekend fields belong to the week)', () => {
      const line = {
        monday: 8,
        tuesday: 0,
        wednesday: 4,
        thursday: 0,
        friday: 2,
        saturday: 8,
        sunday: 8,
      } as unknown as Parameters<typeof workingHoursOf>[0][number];
      expect(workingHoursOf([line])).toBe(30);
    });

    it('treats absent weekend fields as zero', () => {
      const line: Parameters<typeof workingHoursOf>[0][number] = {
        monday: 8,
        tuesday: 0,
        wednesday: 0,
        thursday: 0,
        friday: 0,
      };
      expect(workingHoursOf([line])).toBe(8);
    });

    it('is 0 for no lines', () => {
      expect(workingHoursOf([])).toBe(0);
    });
  });

  describe('buildMissedEntries', () => {
    it('flags nothing before the timesheet start week (Oct 2026)', () => {
      // Today Mon 05 Oct 2026 → the week of 05 Oct is the CURRENT week, and
      // it is listed even when still empty (missed — to be filled in).
      const atStart = buildMissedEntries([], new Date(2026, 9, 5));
      expect(atStart.map((r) => [r.weekStart, r.kind])).toEqual([['2026-10-05', 'missed']]);
      // Today 30 Aug 2026 → the current week (23 Aug) is BEFORE the start.
      expect(buildMissedEntries([], new Date(2026, 7, 30))).toEqual([]);
    });

    it('lists the EMPTY current week as missed (it still needs filling in)', () => {
      // Today Mon 12 Oct 2026 → 05 Oct missed + the current week of 12 Oct,
      // empty, is ALSO listed as missed.
      const result = buildMissedEntries([], new Date(2026, 9, 12));
      expect(result.map((r) => [r.weekStart, r.kind])).toEqual([
        ['2026-10-05', 'missed'],
        ['2026-10-12', 'missed'],
      ]);
      expect(result[0].title).toBe('Missed Timesheet Entry');
      expect(result[0].weekEnd).toBe('2026-10-05');
      expect(result[0].weekCount).toBe(1);
      expect(result[0].dayCount).toBe(5);
      expect(result[0].expectedHours).toBe(40);
    });

    it('lists the current week as draft when it has hours, rejected when rejected', () => {
      // Today Mon 02 Nov 2026 → the week of 02 Nov is the current week.
      const withHours = sheet('2026-11-02', [8, 8, 8, 8, 8], 'draft');
      const result = buildMissedEntries([withHours], new Date(2026, 10, 2));
      // 05, 12, 19, 26 Oct missed + 02 Nov draft (current week, hours logged).
      expect(result.map((r) => [r.weekStart, r.kind])).toEqual([
        ['2026-10-05', 'missed'],
        ['2026-10-12', 'missed'],
        ['2026-10-19', 'missed'],
        ['2026-10-26', 'missed'],
        ['2026-11-02', 'draft'],
      ]);

      const rejectedNow = sheet('2026-11-02', [8, 8, 8, 8, 8], 'rejected');
      const rejected = buildMissedEntries([rejectedNow], new Date(2026, 10, 2));
      expect(rejected[rejected.length - 1]).toMatchObject({
        weekStart: '2026-11-02',
        kind: 'rejected',
      });

      // A settled current week (submitted / pending / approved) is NOT listed.
      const approvedNow = sheet('2026-11-02', [8, 8, 8, 8, 8], 'approved');
      const settled = buildMissedEntries([approvedNow], new Date(2026, 10, 2));
      expect(settled.map((r) => r.weekStart)).toEqual([
        '2026-10-05',
        '2026-10-12',
        '2026-10-19',
        '2026-10-26',
      ]);
    });

    it('returns ONE entry per flagged week, never merging consecutive weeks', () => {
      // Today Mon 02 Nov 2026 → completed weeks: 05, 12, 19, 26 Oct plus
      // the current week of 02 Nov. Only 12 Oct was filed (approved → settled).
      const sheets = [sheet('2026-10-12')];
      const result = buildMissedEntries(sheets, new Date(2026, 10, 2));

      expect(result.map((r) => [r.weekStart, r.weekEnd, r.weekCount, r.kind])).toEqual([
        ['2026-10-05', '2026-10-05', 1, 'missed'],
        ['2026-10-19', '2026-10-19', 1, 'missed'],
        ['2026-10-26', '2026-10-26', 1, 'missed'],
        ['2026-11-02', '2026-11-02', 1, 'missed'], // current week, still empty
      ]);
      // Each entry carries its own week's Sat–Fri band.
      expect(result[0].subtitle).toBe('(03 Oct 2026 to 09 Oct 2026)');
      expect(result[1].subtitle).toBe('(17 Oct 2026 to 23 Oct 2026)');
      expect(result[2].subtitle).toBe('(24 Oct 2026 to 30 Oct 2026)');
      expect(result[3].subtitle).toBe('(31 Oct 2026 to 06 Nov 2026)');
      expect(result[0].dayCount).toBe(5);
      expect(result[0].expectedHours).toBe(40);
    });

    it('flags an open/draft sheet with logged hours as kind "draft"', () => {
      // Today Mon 12 Oct 2026 → 05 Oct is completed; the current week
      // (12 Oct) is also listed, as missed (still empty).
      const openWithHours = sheet('2026-10-05', [8, 8, 8, 8, 8], 'open');
      const result = buildMissedEntries([openWithHours], new Date(2026, 9, 12));
      expect(result.map((r) => [r.weekStart, r.kind])).toEqual([
        ['2026-10-05', 'draft'],
        ['2026-10-12', 'missed'],
      ]);
      expect(result[0].title).toBe('Draft Timesheet Entry');

      // "draft" status behaves the same (case-insensitive status compare).
      const draftSheet = sheet('2026-10-05', [8, 8, 8, 8, 8], 'DRAFT');
      expect(buildMissedEntries([draftSheet], new Date(2026, 9, 12))[0].kind).toBe('draft');
    });

    it('flags a rejected sheet with hours as kind "rejected" (its own row label)', () => {
      // Today Mon 12 Oct 2026 → 05 Oct rejected + current week 12 Oct missed.
      const rejected = sheet('2026-10-05', [8, 8, 8, 8, 8], 'rejected');
      const result = buildMissedEntries([rejected], new Date(2026, 9, 12));
      expect(result.map((r) => [r.weekStart, r.kind])).toEqual([
        ['2026-10-05', 'rejected'],
        ['2026-10-12', 'missed'],
      ]);
      expect(result[0].title).toBe('Rejected Timesheet Entry');

      // Case-insensitive status compare.
      const upper = sheet('2026-10-05', [8, 8, 8, 8, 8], 'REJECTED');
      expect(buildMissedEntries([upper], new Date(2026, 9, 12))[0].kind).toBe('rejected');

      // A rejected sheet with zero hours is still "missed" (hours matter
      // first, status second).
      const emptyRejected = sheet('2026-10-05', [0, 0, 0, 0, 0], 'rejected');
      expect(buildMissedEntries([emptyRejected], new Date(2026, 9, 12))[0].kind).toBe('missed');
    });

    it('keeps rejected weeks separate from missed and draft weeks', () => {
      // Today Mon 02 Nov 2026 → 05 Oct rejected, 12 Oct missed (no sheet),
      // 19 Oct draft, 26 Oct missed, 02 Nov current week missed (empty).
      const sheets = [
        sheet('2026-10-05', [8, 8, 8, 8, 8], 'rejected'),
        sheet('2026-10-19', [8, 8, 8, 8, 8], 'open'),
      ];
      const result = buildMissedEntries(sheets, new Date(2026, 10, 2));
      expect(result.map((r) => [r.weekStart, r.kind])).toEqual([
        ['2026-10-05', 'rejected'],
        ['2026-10-12', 'missed'],
        ['2026-10-19', 'draft'],
        ['2026-10-26', 'missed'],
        ['2026-11-02', 'missed'],
      ]);
      expect(result[0].subtitle).toBe('(03 Oct 2026 to 09 Oct 2026)');
    });

    it('does not flag a settled week, but still lists the empty current week', () => {
      // Today Mon 12 Oct 2026 → a settled 05 Oct week adds no row, but the
      // current week (12 Oct, empty) IS listed as missed.
      const submitted = sheet('2026-10-05', [8, 8, 8, 8, 8], 'submitted');
      expect(
        buildMissedEntries([submitted], new Date(2026, 9, 12)).map((r) => r.weekStart),
      ).toEqual(['2026-10-12']);
      const approved = sheet('2026-10-05', [8, 8, 8, 8, 8], 'approved');
      expect(buildMissedEntries([approved], new Date(2026, 9, 12)).map((r) => r.weekStart)).toEqual(
        ['2026-10-12'],
      );
      const pending = sheet('2026-10-05', [8, 8, 8, 8, 8], 'PENDING');
      expect(buildMissedEntries([pending], new Date(2026, 9, 12)).map((r) => r.weekStart)).toEqual([
        '2026-10-12',
      ]);
    });

    it('keeps each week separate even when kinds alternate between weeks', () => {
      // Today Mon 02 Nov 2026 → 05 Oct draft (open, hours), 12 Oct missed,
      // 19 + 26 Oct draft, and the current week of 02 Nov (empty → missed).
      const sheets = [
        sheet('2026-10-05', [8, 8, 8, 8, 8], 'open'),
        sheet('2026-10-19', [8, 8, 8, 8, 8], 'open'),
        sheet('2026-10-26', [8, 8, 8, 8, 8], 'draft'),
      ];
      const result = buildMissedEntries(sheets, new Date(2026, 10, 2));
      expect(result.map((r) => [r.weekStart, r.weekEnd, r.kind, r.weekCount])).toEqual([
        ['2026-10-05', '2026-10-05', 'draft', 1],
        ['2026-10-12', '2026-10-12', 'missed', 1],
        ['2026-10-19', '2026-10-19', 'draft', 1],
        ['2026-10-26', '2026-10-26', 'draft', 1],
        ['2026-11-02', '2026-11-02', 'missed', 1], // current week
      ]);
      // Each entry keeps its own week's Sat–Fri band subtitle.
      expect(result[0].subtitle).toBe('(03 Oct 2026 to 09 Oct 2026)');
      expect(result[1].subtitle).toBe('(10 Oct 2026 to 16 Oct 2026)');
      expect(result[2].subtitle).toBe('(17 Oct 2026 to 23 Oct 2026)');
      expect(result[3].subtitle).toBe('(24 Oct 2026 to 30 Oct 2026)');
      expect(result[4].subtitle).toBe('(31 Oct 2026 to 06 Nov 2026)');
    });

    it('skips settled weeks but still lists each flagged week on its own', () => {
      // Today Mon 02 Nov 2026 → 05 Oct missed, 12 Oct approved (settled),
      // 19 + 26 Oct draft, current week 02 Nov missed (empty).
      const sheets = [
        sheet('2026-10-12'),
        sheet('2026-10-19', [8, 8, 8, 8, 8], 'open'),
        sheet('2026-10-26', [8, 8, 8, 8, 8], 'open'),
      ];
      const result = buildMissedEntries(sheets, new Date(2026, 10, 2));
      expect(result.map((r) => [r.weekStart, r.weekEnd, r.kind, r.weekCount])).toEqual([
        ['2026-10-05', '2026-10-05', 'missed', 1],
        ['2026-10-19', '2026-10-19', 'draft', 1],
        ['2026-10-26', '2026-10-26', 'draft', 1],
        ['2026-11-02', '2026-11-02', 'missed', 1], // current week
      ]);
    });

    it('counts weekend-only hours as logged (band-owned Sat/Sun fields)', () => {
      // A sheet whose ONLY hours are on the owning band's Saturday/Sunday
      // still needs its week listed as a draft — not "missed".
      const weekendOnly = sheet('2026-10-05', [0, 0, 0, 0, 0], 'open');
      weekendOnly.lines[0] = {
        ...weekendOnly.lines[0],
        saturday: 8,
        sunday: 8,
      } as (typeof weekendOnly.lines)[number];
      const result = buildMissedEntries([weekendOnly], new Date(2026, 9, 12));
      // 05 Oct draft (weekend hours count) + the current week 12 Oct missed.
      expect(result.map((r) => [r.weekStart, r.kind])).toEqual([
        ['2026-10-05', 'draft'],
        ['2026-10-12', 'missed'],
      ]);
      expect(result[0].title).toBe('Draft Timesheet Entry');
    });

    it('flags a sheet that exists with no lines as missed', () => {
      // Today Mon 12 Oct 2026 → empty 05 Oct sheet missed + current week
      // (12 Oct, no sheet) missed too.
      const empty: TimesheetWeekSheet = { weekStart: '2026-10-05', status: 'open', lines: [] };
      const result = buildMissedEntries([empty], new Date(2026, 9, 12));
      expect(result.map((r) => [r.weekStart, r.kind])).toEqual([
        ['2026-10-05', 'missed'],
        ['2026-10-12', 'missed'],
      ]);
    });

    it('returns one entry per completed week when nothing was filed', () => {
      // Today Mon 02 Nov 2026 → 4 completed weeks (05, 12, 19, 26 Oct) plus
      // the current week of 02 Nov, each its own row with its own Sat–Fri band.
      const result = buildMissedEntries([], new Date(2026, 10, 2));
      expect(result.map((r) => r.weekStart)).toEqual([
        '2026-10-05',
        '2026-10-12',
        '2026-10-19',
        '2026-10-26',
        '2026-11-02',
      ]);
      expect(result.map((r) => r.subtitle)).toEqual([
        '(03 Oct 2026 to 09 Oct 2026)',
        '(10 Oct 2026 to 16 Oct 2026)',
        '(17 Oct 2026 to 23 Oct 2026)',
        '(24 Oct 2026 to 30 Oct 2026)',
        '(31 Oct 2026 to 06 Nov 2026)',
      ]);
    });

    it('lists only the current week when every past week was settled', () => {
      // Today Mon 02 Nov 2026 → all past weeks filed and approved; the
      // current week (02 Nov, empty) is the only row.
      const sheets = [
        sheet('2026-10-05'),
        sheet('2026-10-12'),
        sheet('2026-10-19'),
        sheet('2026-10-26'),
      ];
      const result = buildMissedEntries(sheets, new Date(2026, 10, 2));
      expect(result.map((r) => [r.weekStart, r.kind])).toEqual([['2026-11-02', 'missed']]);
      // …but when the CURRENT week is settled too, there is nothing at all.
      const settledNow = sheets.concat(sheet('2026-11-02'));
      expect(buildMissedEntries(settledNow, new Date(2026, 10, 2))).toEqual([]);
    });

    it('ignores sheets from weeks before the start or in the future', () => {
      const result = buildMissedEntries(
        [sheet('2026-09-28'), sheet('2026-11-02'), sheet('2026-10-05')],
        new Date(2026, 10, 2),
      );
      // 05 Oct is filed; 12, 19, 26 Oct are missed (three separate rows);
      // 28 Sep predates the start; 02 Nov is the current week but its sheet
      // is settled (approved → default), so it adds no row.
      expect(result.map((r) => r.weekStart)).toEqual(['2026-10-12', '2026-10-19', '2026-10-26']);
    });

    it('flags a sheet with hours but a zero-hour draft sheet differently', () => {
      // Today Mon 12 Oct 2026 → 05 Oct completed; the current week
      // (12 Oct, empty) is also listed. An "open" sheet with no hours is
      // still missed (hours matter, not status).
      const result = buildMissedEntries(
        [sheet('2026-10-05', [0, 0, 0, 0, 0], 'open')],
        new Date(2026, 9, 12),
      );
      expect(result.map((r) => [r.weekStart, r.kind])).toEqual([
        ['2026-10-05', 'missed'],
        ['2026-10-12', 'missed'],
      ]);
      expect(result[0].title).toBe('Missed Timesheet Entry');
    });

    it('starts scanning at the exported TIMESHEET_START_WEEK', () => {
      expect(TIMESHEET_START_WEEK).toBe('2026-10-05');
      const result = buildMissedEntries([], new Date(2026, 9, 12));
      expect(result[0].weekStart).toBe(TIMESHEET_START_WEEK);
    });
  });
});
