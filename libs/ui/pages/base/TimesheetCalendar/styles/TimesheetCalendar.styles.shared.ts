import { Theme } from '@mui/material/styles';
import { CSSObject } from 'tss-react';

const NAVY = '#1e2a5e';
const TODAY_GRAY = '#94a3b8';

export const getBaseStyles = (theme: Theme): Record<string, CSSObject> => ({
  container: {
    padding: theme.spacing(3),
    [theme.breakpoints.down('sm')]: { padding: theme.spacing(1.5) },
    [theme.breakpoints.between('sm', 'md')]: { padding: theme.spacing(2) },
  },

  /* The page header block, matching the other base pages: white card with a
     blue accent bar down its left edge. */
  pageHeader: {
    marginBottom: theme.spacing(2.5),
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: theme.spacing(2.5, 3),
    position: 'relative' as const,
    border: '1px solid #e5e7eb',
    overflow: 'hidden' as const,
    '&::before': {
      content: '""',
      position: 'absolute' as const,
      left: 0,
      top: 0,
      bottom: 0,
      width: 4,
      backgroundColor: '#2563eb',
      borderTopLeftRadius: 12,
      borderBottomLeftRadius: 12,
    },
    [theme.breakpoints.down('sm')]: {
      padding: theme.spacing(2),
      borderRadius: 8,
    },
  },

  /* ── KPI strip: six stat cards above the calendar, reflowing to the
     available width (auto-fit instead of a fixed 6-col grid) ── */
  kpisGrid: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(1.5),
  },

  kpiCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    padding: theme.spacing(1.5, 2),
    position: 'relative' as const,
    overflow: 'hidden' as const,
  },

  /* the 4px accent bar down the card's left edge — the page header's
     accent-bar language, recoloured per status so the cards read the
     same colour language as the grid cells */
  kpiAccent: {
    position: 'absolute' as const,
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },

  kpiHeader: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: theme.spacing(0.75),
    marginBottom: theme.spacing(0.25),
  },

  kpiValue: {
    fontWeight: 800,
    fontSize: '1.35rem',
    color: '#1e293b',
    lineHeight: 1.2,
  },

  kpiLabel: {
    fontSize: '0.74rem',
    fontWeight: 600,
    color: '#64748b',
  },

  /* ── Toolbar area: two-row layout. Row 1 — back button far right.
     Row 2 — period stepper left, search + view tabs right. ── */
  toolbarArea: {
    marginBottom: theme.spacing(2),
  },

  toolbarTopRight: {
    display: 'flex' as const,
    justifyContent: 'flex-end' as const,
    marginBottom: theme.spacing(1),
  },

  toolbarBottom: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: theme.spacing(1.5),
  },

  /* the Week / Month / Year segmented control */
  viewTabs: {
    display: 'inline-flex' as const,
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    overflow: 'hidden' as const,
    backgroundColor: '#fff',
    flexShrink: 0,
  },

  viewTab: {
    padding: `${theme.spacing(0.5)} ${theme.spacing(1.75)}`,
    fontSize: '0.8rem',
    fontWeight: 600,
    color: '#475569',
    backgroundColor: 'transparent',
    border: 'none' as const,
    borderRight: '1px solid #e5e7eb',
    cursor: 'pointer' as const,
    transition: 'background-color 100ms ease',
    '&:hover': { backgroundColor: '#f1f5f9' },
    '&:last-child': { borderRight: 'none' },
  },

  viewTabActive: {
    backgroundColor: NAVY,
    color: '#fff',
    '&:hover': { backgroundColor: NAVY },
  },

  periodStepper: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: theme.spacing(1.5),
  },

  periodLabel: {
    fontWeight: 700,
    fontSize: '1rem',
    color: '#1e293b',
    whiteSpace: 'nowrap' as const,
  },

  navButton: {
    width: 28,
    height: 28,
    color: NAVY,
    border: '1px solid #cbd5e1',
    borderRadius: '50%' as const,
    padding: 0,
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    transition: 'background-color 120ms ease, border-color 120ms ease',
    '&:hover': { backgroundColor: '#f1f5f9', borderColor: '#94a3b8' },
  },

  legend: {
    display: 'flex' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing(2),
    marginLeft: 'auto' as const,
  },

  legendItem: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: theme.spacing(0.75),
    fontSize: '0.78rem',
    color: '#475569',
  },

  /* the square swatch in the calendar legend — matches the full-day tints */
  legendSwatch: {
    width: 14,
    height: 14,
    borderRadius: 3,
    display: 'inline-block' as const,
  },

  /* the thin line swatch in the calendar legend — matches the timesheet
     status line under a day */
  legendLine: {
    width: 18,
    height: 4,
    borderRadius: 2,
    display: 'inline-block' as const,
  },

  /* ── Calendar body: the active view sits inside a shared card shell —
     same white card + 1px border + 12px radius the dashboard and other
     base pages use. Only the year view needs it: its month blocks are
     tinted panels, and the shell keeps the twelve of them framed. The
     week and month views carry their own borders, so they stay flat. ── */
  calendarCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    padding: theme.spacing(2),
  },

  /* cells that don't match the active search get dimmed so the matches pop */
  matchDim: {
    opacity: 0.3,
  },

  /* ── Year grid: twelve mini months, four across on wide screens. Each
     month block gets its own card so the twelve read as twelve distinct
     months; on wide screens they sit on a white card shell behind them
     (see `.calendarCard .yearGrid` below) so nested cards never show a
     white-on-white seam. */
  yearGrid: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: theme.spacing(1.5),
    [theme.breakpoints.down('lg')]: { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' },
    [theme.breakpoints.down('md')]: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
    [theme.breakpoints.down('sm')]: { gridTemplateColumns: 'repeat(1, minmax(0, 1fr))' },
  },

  /* One month block — white with a 1px border, sitting inside the year's
     card shell. The border (not a tint) is what separates it from the
     shell, and the day cells keep their own subtle tint against the white. */
  monthCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    padding: theme.spacing(1.25, 1, 1.5),
    minWidth: 0,
    transition: 'opacity 120ms ease, box-shadow 120ms ease',
    '&:hover': { boxShadow: '0 2px 8px rgba(30,42,94,0.08)' },
  },

  /* header row inside a card: the month name centred over its grid, as in
     the reference */
  monthCardHeader: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: theme.spacing(0.75),
  },

  monthCardTitle: {
    textAlign: 'center' as const,
    fontSize: '0.82rem',
    fontWeight: 700,
    color: '#1e293b',
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden' as const,
    textOverflow: 'ellipsis' as const,
  },

  /* weekday initials row */
  weekdayRow: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
    marginBottom: 2,
  },

  weekdayCell: {
    textAlign: 'center' as const,
    fontSize: '0.6rem',
    fontWeight: 700,
    color: '#64748b',
    padding: `${theme.spacing(0.25)} 0`,
  },

  /* the day grid — square-ish cells, 7 across */
  daysGrid: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
    gap: 2,
  },

  dayCell: {
    aspectRatio: '1 / 1',
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    fontSize: '0.66rem',
    fontWeight: 500,
    color: '#334155',
    borderRadius: 3,
    lineHeight: 1,
    cursor: 'pointer' as const,
    transition: 'transform 100ms ease, opacity 120ms ease',
    '&:hover': { transform: 'scale(1.12)' },
  },

  /* padding cells before the 1st / after the last day */
  dayCellEmpty: {
    visibility: 'hidden' as const,
    pointerEvents: 'none' as const,
  },

  /* today's cell gets a dark grey fill so it stands out from the tinted statuses */
  dayCellToday: {
    backgroundColor: '#e2e8f0',
    fontWeight: 800,
    color: '#1e293b',
  },

  /* the 2px grey line that marks "today" in the year and week views */
  todayLine: {
    height: 2,
    borderRadius: 1,
    backgroundColor: TODAY_GRAY,
  },

  /* ── Week view: seven wide day cards for the selected week ── */
  weekGrid: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
    gap: theme.spacing(1),
    [theme.breakpoints.down('lg')]: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' },
    [theme.breakpoints.down('md')]: { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' },
    [theme.breakpoints.down('sm')]: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
  },

  weekDayCard: {
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    background: '#fff',
    padding: theme.spacing(1.25, 1),
    minHeight: 140,
    display: 'flex' as const,
    flexDirection: 'column' as const,
    gap: theme.spacing(0.75),
    cursor: 'pointer' as const,
    transition: 'border-color 120ms ease, box-shadow 120ms ease, opacity 120ms ease',
    '&:hover': {
      borderColor: '#93c5fd',
      boxShadow: '0 2px 8px rgba(37,99,235,0.10)',
    },
  },

  weekDayHeader: {
    display: 'flex' as const,
    alignItems: 'baseline' as const,
    gap: theme.spacing(0.5),
  },

  weekDayName: {
    fontSize: '0.68rem',
    fontWeight: 700,
    letterSpacing: '0.04em',
    textTransform: 'uppercase' as const,
    color: '#64748b',
  },

  weekDayNumber: {
    fontSize: '1.1rem',
    fontWeight: 700,
    color: '#1e293b',
  },

  weekDayNumberOutside: {
    color: '#cbd5e1',
  },

  weekDayMonth: {
    fontSize: '0.6rem',
    color: '#94a3b8',
  },

  weekTimes: {
    display: 'flex' as const,
    flexDirection: 'column' as const,
    gap: 4,
    flex: 1,
  },

  weekTimeChip: {
    display: 'inline-flex' as const,
    alignItems: 'center' as const,
    fontSize: '0.7rem',
    fontWeight: 600,
    color: '#334155',
    backgroundColor: '#f1f5f9',
    borderRadius: 4,
    padding: `2px ${theme.spacing(0.5)}`,
    width: 'fit-content' as const,
  },

  weekEmpty: {
    fontSize: '0.7rem',
    color: '#cbd5e1',
    fontStyle: 'italic' as const,
  },

  /* the coloured status rule under a week card — 4px, matching the
     dashboard card's line thickness */
  weekStatusRule: {
    height: 4,
    borderRadius: 2,
  },

  /* ── Dashboard-style month grid ("dg" = dashboard grid) — the month and
     year views render the calendar exactly the way the timesheet dashboard
     card does: a navy header band (7 day columns + the narrow right-side
     marker strip), week rows of 7 day cells, and each row's edit / add
     marks pinned to the far-right strip. Mirrors
     TimesheetDashboard.styles.shared.ts so the two surfaces match. ── */
  dgMonthBlock: {
    marginBottom: theme.spacing(2.5),
    '&:last-child': { marginBottom: 0 },
  },

  /* the month name above each block in the year view */
  dgMonthTitle: {
    textAlign: 'center' as const,
    fontWeight: 700,
    fontSize: '0.95rem',
    color: '#1e293b',
    marginBottom: theme.spacing(1),
  },

  /* Header row: the 7 day columns + the narrow right-side marker strip
     (the navy band extends to the card edge, as in the reference). */
  dgGridRow: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr)) 34px',
  },

  dgWeekdayCell: {
    backgroundColor: NAVY,
    color: '#fff',
    fontWeight: 700,
    fontSize: '0.85rem',
    textAlign: 'center' as const,
    padding: theme.spacing(1),
  },

  /* the header's empty 8th column — the marker strip has no label */
  dgWeekMarkSpacer: {
    backgroundColor: NAVY,
    borderLeft: '1px solid rgba(255, 255, 255, 0.12)',
  },

  /* One calendar week: the 7 day cells + the 34px marker strip. */
  dgWeek: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr)) 34px',
    borderBottom: '1px solid #f1f5f9',
    '&:last-child': { borderBottom: 'none' },
  },

  /* the far-right marker strip: edit + add marks per week row. */
  dgWeekMarks: {
    borderLeft: '1px solid #f1f5f9',
    display: 'flex' as const,
    flexDirection: 'column' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: '4px',
    background: '#fff',
    minHeight: 68,
  },

  /* individual week action mark: a small bordered icon chip */
  dgWeekMark: {
    width: 24,
    height: 24,
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    border: '1px solid #cbd5e1',
    borderRadius: 4,
    backgroundColor: '#fff',
    boxSizing: 'border-box' as const,
    cursor: 'pointer' as const,
    transition: 'border-color 120ms ease, background-color 120ms ease',
    '&:hover': { borderColor: '#93c5fd', backgroundColor: '#f1f5f9' },
  },

  /* weeks before the system start date keep the marks but read as disabled */
  dgWeekMarksFaded: {
    opacity: 0.35,
    cursor: 'default',
  },

  dgDayCell: {
    borderRight: '1px solid #f1f5f9',
    minHeight: 68,
    padding: theme.spacing(0.5, 0.75),
    background: '#fff',
    display: 'flex',
    flexDirection: 'column',
    transition: 'background-color 120ms ease, opacity 120ms ease',
    '&:nth-child(7n)': { borderRight: 'none' },
    '&:hover': { backgroundColor: 'rgba(37,99,235,0.04)' },
  },

  dgDayNumber: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#1e293b',
  },

  dgDayNumberOutside: {
    color: '#cbd5e1',
  },

  dgDayNumberToday: {
    color: NAVY,
    fontWeight: 800,
  },

  dgDayTimes: {
    display: 'flex' as const,
    flexDirection: 'column' as const,
    gap: 2,
    marginTop: theme.spacing(0.5),
  },

  dgDayTime: {
    fontSize: '0.65rem',
    color: '#475569',
  },

  /* 2px grey line under today's cell in the grid */
  dgTodayMarker: {
    height: 2,
    backgroundColor: TODAY_GRAY,
    borderRadius: 1,
    marginTop: 'auto',
  },

  /* ── Legend (same rows as the dashboard card, centered under the grid) ── */
  dgLegend: {
    display: 'flex' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing(2),
    marginTop: theme.spacing(1.5),
  },

  dgLegendItem: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: theme.spacing(0.75),
    fontSize: '0.8rem',
    color: '#475569',
  },

  dgLegendLine: {
    width: 18,
    height: 4,
    borderRadius: 2,
    display: 'inline-block' as const,
  },
});
