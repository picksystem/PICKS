/** Shared ISO-week helpers for the timesheet pages.
 *
 *  The submit page's URL carries the *display* band as `?weekStart=<Sat>&weekEnd=<Fri>`
 *  (the same Saturday–Friday range the calendar rows and the pill label show),
 *  while the timesheet API keys weeks on a Monday. Convert between the two here
 *  so the submit page (reader) and the calendar / dashboard (deep-link
 *  producers) always agree on the URL shape. */

/** Add days to a "YYYY-MM-DD" ISO string (returns the same format). */
export const addDaysIso = (iso: string, days: number): string => {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  const ey = date.getUTCFullYear();
  const em = String(date.getUTCMonth() + 1).padStart(2, '0');
  const ed = String(date.getUTCDate()).padStart(2, '0');
  return `${ey}-${em}-${ed}`;
};

/** The API Monday (ISO) of the band whose Saturday start is `bandStart`. */
export const apiWeekMondayFromBandStart = (bandStart: string): string => addDaysIso(bandStart, 2);

/** The band's Friday (ISO) for a band whose Saturday start is `bandStart`. */
export const bandFridayFromBandStart = (bandStart: string): string => addDaysIso(bandStart, 6);

/** True when an ISO date lands on a Monday. Current-format `weekStart`
 *  values are always the band's Saturday, so a Monday unambiguously marks a
 *  legacy URL written by the pre-band deep links (which used the API Monday). */
export const isApiMonday = (iso: string): boolean => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 1;
};

/** Resolve a URL `weekStart` value to the API Monday it refers to:
 *  current links carry the band Saturday (+2), legacy links already
 *  carry the API Monday. */
export const apiMondayFromUrlWeekStart = (urlWeekStart: string): string =>
  isApiMonday(urlWeekStart) ? urlWeekStart : apiWeekMondayFromBandStart(urlWeekStart);

/**
 * The calendar date an API week's (Monday-anchored) day-key lands on, under
 * the "band owns its weekend" rule the submit page stores with: monday…friday
 * sit on the week's own Mon–Fri, while saturday/sunday — entered in the
 * owning band's Sat/Sun cells two days EARLIER — map back onto that band's
 * Sat/Sun (the week's Monday minus 2 / minus 1). `dayKeyIndex` is the index
 * into [monday, tuesday, …, saturday, sunday]. */
export const apiWeekDayDate = (apiMonday: string, dayKeyIndex: number): string =>
  dayKeyIndex <= 4 ? addDaysIso(apiMonday, dayKeyIndex) : addDaysIso(apiMonday, dayKeyIndex - 7);

/** "YYYY-MM-DD" ISO string from a local Date (no timezone shifting). */
export const toIsoDate = (d: Date): string => {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

/**
 *  The API week's Monday + band Saturday for a calendar day, under the
 *  "band owns its weekend" rule: Sat and Sun OPEN their band (no back-jump),
 *  and Mon–Fri reach back to that band's Saturday (their Monday minus 2).
 *  Returns `{ monday, bandStart }` ISO strings. */
export const apiWeekForDate = (d: Date): { monday: string; bandStart: string } => {
  const w = d.getDay();
  const diff = w === 6 ? 0 : w + 1;
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate() - diff);
  const bandStart = toIsoDate(date);
  return { bandStart, monday: addDaysIso(bandStart, 2) };
};
