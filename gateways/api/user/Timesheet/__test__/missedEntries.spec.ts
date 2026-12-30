import {
  TIMESHEET_START_WEEK,
  addDaysIso,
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
      // Mon 05 Oct 2026 — the previous week (28 Sep) is before the start.
      expect(buildMissedEntries([], new Date(2026, 9, 5))).toEqual([]);
      expect(buildMissedEntries([], new Date(2026, 8, 30))).toEqual([]);
    });

    it('treats the current week as in-progress (not missed)', () => {
      // Today Mon 12 Oct 2026 → only the week of 05 Oct is completed.
      const result = buildMissedEntries([], new Date(2026, 9, 12));
      expect(result).toHaveLength(1);
      expect(result[0].kind).toBe('missed');
      expect(result[0].title).toBe('Missed Timesheet Entry');
      expect(result[0].weekStart).toBe('2026-10-05');
      expect(result[0].weekEnd).toBe('2026-10-05');
      expect(result[0].weekCount).toBe(1);
      expect(result[0].dayCount).toBe(5);
      expect(result[0].expectedHours).toBe(40);
    });

    it('returns ONE entry per flagged week, never merging consecutive weeks', () => {
      // Today Mon 02 Nov 2026 → completed weeks: 05 Oct, 12 Oct, 19 Oct, 26 Oct.
      // Only the week of 12 Oct was filed with hours (approved → settled).
      const sheets = [sheet('2026-10-12')];
      const result = buildMissedEntries(sheets, new Date(2026, 10, 2));

      expect(result.map((r) => [r.weekStart, r.weekEnd, r.weekCount, r.kind])).toEqual([
        ['2026-10-05', '2026-10-05', 1, 'missed'],
        ['2026-10-19', '2026-10-19', 1, 'missed'],
        ['2026-10-26', '2026-10-26', 1, 'missed'],
      ]);
      // Each entry carries its own week's Sat–Fri band.
      expect(result[0].subtitle).toBe('(03 Oct 2026 to 09 Oct 2026)');
      expect(result[1].subtitle).toBe('(17 Oct 2026 to 23 Oct 2026)');
      expect(result[2].subtitle).toBe('(24 Oct 2026 to 30 Oct 2026)');
      expect(result[0].dayCount).toBe(5);
      expect(result[0].expectedHours).toBe(40);
    });

    it('flags an open/draft sheet with logged hours as kind "draft"', () => {
      // Today Mon 12 Oct 2026 → only the week of 05 Oct is completed.
      const openWithHours = sheet('2026-10-05', [8, 8, 8, 8, 8], 'open');
      const result = buildMissedEntries([openWithHours], new Date(2026, 9, 12));
      expect(result).toHaveLength(1);
      expect(result[0].kind).toBe('draft');
      expect(result[0].title).toBe('Draft Timesheet Entry');
      expect(result[0].weekStart).toBe('2026-10-05');

      // "draft" status behaves the same (case-insensitive status compare).
      const draftSheet = sheet('2026-10-05', [8, 8, 8, 8, 8], 'DRAFT');
      expect(buildMissedEntries([draftSheet], new Date(2026, 9, 12))[0].kind).toBe('draft');
    });

    it('flags a rejected sheet with hours as kind "rejected" (its own row label)', () => {
      // Today Mon 12 Oct 2026 → only the week of 05 Oct is completed.
      const rejected = sheet('2026-10-05', [8, 8, 8, 8, 8], 'rejected');
      const result = buildMissedEntries([rejected], new Date(2026, 9, 12));
      expect(result).toHaveLength(1);
      expect(result[0].kind).toBe('rejected');
      expect(result[0].title).toBe('Rejected Timesheet Entry');
      expect(result[0].weekStart).toBe('2026-10-05');

      // Case-insensitive status compare.
      const upper = sheet('2026-10-05', [8, 8, 8, 8, 8], 'REJECTED');
      expect(buildMissedEntries([upper], new Date(2026, 9, 12))[0].kind).toBe('rejected');

      // A rejected sheet with zero Mon–Fri hours is still "missed" (hours
      // matter first, status second).
      const emptyRejected = sheet('2026-10-05', [0, 0, 0, 0, 0], 'rejected');
      expect(buildMissedEntries([emptyRejected], new Date(2026, 9, 12))[0].kind).toBe('missed');
    });

    it('keeps rejected weeks separate from missed and draft weeks', () => {
      // Today Mon 02 Nov 2026 → completed weeks: 05, 12, 19, 26 Oct.
      // 05 Oct rejected, 12 Oct missed (no sheet), 19 Oct draft, 26 Oct missed.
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
      ]);
      expect(result[0].subtitle).toBe('(03 Oct 2026 to 09 Oct 2026)');
    });

    it('does not flag a submitted or approved sheet with hours', () => {
      // Today Mon 12 Oct 2026 → only the week of 05 Oct is completed.
      const submitted = sheet('2026-10-05', [8, 8, 8, 8, 8], 'submitted');
      expect(buildMissedEntries([submitted], new Date(2026, 9, 12))).toEqual([]);
      const approved = sheet('2026-10-05', [8, 8, 8, 8, 8], 'approved');
      expect(buildMissedEntries([approved], new Date(2026, 9, 12))).toEqual([]);
      const pending = sheet('2026-10-05', [8, 8, 8, 8, 8], 'PENDING');
      expect(buildMissedEntries([pending], new Date(2026, 9, 12))).toEqual([]);
    });

    it('keeps each week separate even when kinds alternate between weeks', () => {
      // Today Mon 02 Nov 2026 → completed weeks: 05, 12, 19, 26 Oct.
      // 05 Oct draft (open, hours), 12 Oct missed (no sheet),
      // 19 + 26 Oct draft (open, hours).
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
      ]);
      // Each entry keeps its own week's Sat–Fri band subtitle.
      expect(result[0].subtitle).toBe('(03 Oct 2026 to 09 Oct 2026)');
      expect(result[1].subtitle).toBe('(10 Oct 2026 to 16 Oct 2026)');
      expect(result[2].subtitle).toBe('(17 Oct 2026 to 23 Oct 2026)');
      expect(result[3].subtitle).toBe('(24 Oct 2026 to 30 Oct 2026)');
    });

    it('skips settled weeks but still lists each flagged week on its own', () => {
      // Today Mon 02 Nov 2026 → completed weeks: 05, 12, 19, 26 Oct.
      // 05 Oct missed, 12 Oct approved with hours (settled), 19 + 26 Oct draft.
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
      expect(result).toHaveLength(1);
      expect(result[0].weekStart).toBe('2026-10-05');
      expect(result[0].kind).toBe('draft');
      expect(result[0].title).toBe('Draft Timesheet Entry');
    });

    it('flags a sheet that exists with no lines as missed', () => {
      const empty: TimesheetWeekSheet = { weekStart: '2026-10-05', status: 'open', lines: [] };
      const result = buildMissedEntries([empty], new Date(2026, 9, 12));
      expect(result).toHaveLength(1);
      expect(result[0].weekStart).toBe('2026-10-05');
    });

    it('returns one entry per completed week when nothing was filed', () => {
      // Today Mon 02 Nov 2026 → 4 completed weeks (05, 12, 19, 26 Oct),
      // each listed as its own row with its own Sat–Fri band.
      const result = buildMissedEntries([], new Date(2026, 10, 2));
      expect(result.map((r) => r.weekStart)).toEqual([
        '2026-10-05',
        '2026-10-12',
        '2026-10-19',
        '2026-10-26',
      ]);
      expect(result.map((r) => r.subtitle)).toEqual([
        '(03 Oct 2026 to 09 Oct 2026)',
        '(10 Oct 2026 to 16 Oct 2026)',
        '(17 Oct 2026 to 23 Oct 2026)',
        '(24 Oct 2026 to 30 Oct 2026)',
      ]);
    });

    it('returns no entries when every completed week was filed', () => {
      const sheets = [
        sheet('2026-10-05'),
        sheet('2026-10-12'),
        sheet('2026-10-19'),
        sheet('2026-10-26'),
      ];
      expect(buildMissedEntries(sheets, new Date(2026, 10, 2))).toEqual([]);
    });

    it('ignores sheets from weeks before the start or in the future', () => {
      const result = buildMissedEntries(
        [sheet('2026-09-28'), sheet('2026-11-02'), sheet('2026-10-05')],
        new Date(2026, 10, 2),
      );
      // 05 Oct is filed; 12, 19, 26 Oct are missed (three separate rows);
      // 28 Sep / 02 Nov untouched.
      expect(result.map((r) => r.weekStart)).toEqual(['2026-10-12', '2026-10-19', '2026-10-26']);
    });

    it('flags a sheet with hours but a zero-hour draft sheet differently', () => {
      // Today Mon 12 Oct 2026 → only the week of 05 Oct is completed.
      // An "open" sheet with no hours is still missed (hours matter, not status).
      const result = buildMissedEntries(
        [sheet('2026-10-05', [0, 0, 0, 0, 0], 'open')],
        new Date(2026, 9, 12),
      );
      expect(result).toHaveLength(1);
      expect(result[0].kind).toBe('missed');
      expect(result[0].title).toBe('Missed Timesheet Entry');
    });

    it('starts scanning at the exported TIMESHEET_START_WEEK', () => {
      expect(TIMESHEET_START_WEEK).toBe('2026-10-05');
      const result = buildMissedEntries([], new Date(2026, 9, 12));
      expect(result[0].weekStart).toBe(TIMESHEET_START_WEEK);
    });
  });
});
