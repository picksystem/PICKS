import {
  addDaysIso,
  apiWeekDayDate,
  apiWeekForDate,
  apiWeekMondayFromBandStart,
  bandFridayFromBandStart,
  isApiMonday,
} from '../timesheetWeeks';

/* 26 Dec 2026 is a Saturday; the owning API week (Monday-anchored) of that
   band is 28 Dec 2026. */
describe('addDaysIso', () => {
  it('adds days across a month boundary', () => {
    expect(addDaysIso('2026-12-28', 3)).toBe('2026-12-31');
    expect(addDaysIso('2026-12-28', 4)).toBe('2027-01-01');
    expect(addDaysIso('2027-01-01', -1)).toBe('2026-12-31');
  });
});

describe('band ⇄ API-week conversions', () => {
  it('converts a band Saturday to its API Monday and back', () => {
    expect(apiWeekMondayFromBandStart('2026-12-26')).toBe('2026-12-28');
    expect(bandFridayFromBandStart('2026-12-26')).toBe('2027-01-01');
    expect(isApiMonday('2026-12-28')).toBe(true);
    expect(isApiMonday('2026-12-26')).toBe(false);
  });

  it('resolves the containing band for each weekday', () => {
    /* "Band owns its weekend": Dec 26 (Sat) and Dec 27 (Sun) OPEN the 26 Dec
       band — no back-jump to the 19 Dec band — and Mon 28 lands there too. */
    expect(apiWeekForDate(new Date(2026, 11, 26)).bandStart).toBe('2026-12-26');
    expect(apiWeekForDate(new Date(2026, 11, 26)).monday).toBe('2026-12-28');
    expect(apiWeekForDate(new Date(2026, 11, 27)).bandStart).toBe('2026-12-26');
    expect(apiWeekForDate(new Date(2026, 11, 27)).monday).toBe('2026-12-28');
    expect(apiWeekForDate(new Date(2026, 11, 28)).bandStart).toBe('2026-12-26');
    expect(apiWeekForDate(new Date(2026, 11, 28)).monday).toBe('2026-12-28');
  });
});

describe('apiWeekDayDate — "band owns its weekend" day-key → calendar date', () => {
  const MONDAY = '2026-12-28';

  it('maps monday…friday onto the week\'s own Mon–Fri', () => {
    expect(apiWeekDayDate(MONDAY, 0)).toBe('2026-12-28');
    expect(apiWeekDayDate(MONDAY, 1)).toBe('2026-12-29');
    expect(apiWeekDayDate(MONDAY, 2)).toBe('2026-12-30');
    expect(apiWeekDayDate(MONDAY, 3)).toBe('2026-12-31');
    expect(apiWeekDayDate(MONDAY, 4)).toBe('2027-01-01');
  });

  it('maps saturday/sunday back onto the OWNING BAND\'s Sat/Sun (Monday − 2 / − 1)', () => {
    /* These are the values the submit page stores in the "26 Dec – 1 Jan"
       band's Sat/Sun columns — they must land on Dec 26/27, NOT Jan 2/3. */
    expect(apiWeekDayDate(MONDAY, 5)).toBe('2026-12-26');
    expect(apiWeekDayDate(MONDAY, 6)).toBe('2026-12-27');
  });

  it('holds across a later band in a new month', () => {
    const janMonday = '2027-01-04';
    expect(apiWeekDayDate(janMonday, 5)).toBe('2027-01-02');
    expect(apiWeekDayDate(janMonday, 6)).toBe('2027-01-03');
  });
});
