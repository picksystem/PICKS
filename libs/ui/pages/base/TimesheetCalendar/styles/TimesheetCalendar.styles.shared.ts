import { Theme } from '@mui/material/styles';
import { CSSObject } from 'tss-react';

const NAVY = '#1e2a5e';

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

  /* ── Search + Back row: the search field sits immediately before the
     Back button, right-aligned under the page header ── */
  searchRow: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'flex-end' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(1),
  },

  searchField: {
    width: 320,
    maxWidth: '100%' as const,
    '& .MuiOutlinedInput-notchedOutline': {
      borderColor: theme.palette.divider,
    },
    '& .MuiOutlinedInput-input': {
      fontSize: '0.85rem',
    },
  },

  /* ── Toolbar: view tabs + period stepper on the left, legend on the right ── */
  toolbar: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(2),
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
    backgroundColor: '#fff',
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: '50%' as const,
    padding: 0,
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    '&:hover': { backgroundColor: '#f8fafc' },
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

  /* the square swatch in the calendar legend — matches the day tints */
  legendSwatch: {
    width: 14,
    height: 14,
    borderRadius: 3,
    display: 'inline-block' as const,
  },

  /* ── Summary strip between the toolbar and the grid ── */
  summaryRow: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    flexWrap: 'wrap' as const,
    gap: theme.spacing(2),
    marginBottom: theme.spacing(1.5),
    fontSize: '0.78rem',
    color: '#475569',
  },

  summaryValue: {
    fontWeight: 700,
    color: '#1e293b',
  },

  /* shown when the search has no hits in the current view */
  noResults: {
    padding: theme.spacing(3),
    textAlign: 'center' as const,
    color: '#94a3b8',
    fontSize: '0.85rem',
    border: '1px dashed #cbd5e1',
    borderRadius: 8,
    backgroundColor: '#f8fafc',
  },

  /* cells that don't match the active search get dimmed so the matches pop */
  matchDim: {
    opacity: 0.3,
  },

  /* ── Year grid: twelve mini months, six across on wide screens ── */
  yearGrid: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
    gap: theme.spacing(1.5),
    [theme.breakpoints.down('xl')]: { gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' },
    [theme.breakpoints.down('lg')]: { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' },
    [theme.breakpoints.down('md')]: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
    [theme.breakpoints.down('sm')]: { gridTemplateColumns: 'repeat(1, minmax(0, 1fr))' },
  },

  /* One month block — a bordered card with the month name centred on top */
  monthCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: 6,
    padding: theme.spacing(1.25, 1, 1.5),
    minWidth: 0,
    transition: 'opacity 120ms ease',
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

  /* today's cell gets a ring so it stands out from the tinted statuses */
  dayCellToday: {
    outline: `2px solid ${NAVY}`,
    outlineOffset: -1,
    fontWeight: 800,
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

  /* the coloured status rule under a week card, mirroring the month cells */
  weekStatusRule: {
    height: 3,
    borderRadius: 2,
  },

  /* ── Month view: one full-width month with tracked times under each day ── */
  monthWide: {
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    overflow: 'hidden' as const,
    backgroundColor: '#fff',
  },

  monthWideWeekdayRow: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
    backgroundColor: NAVY,
  },

  monthWideWeekday: {
    color: '#fff',
    fontSize: '0.78rem',
    fontWeight: 700,
    textAlign: 'center' as const,
    padding: theme.spacing(0.75),
  },

  monthWideCell: {
    borderRight: '1px solid #f1f5f9',
    borderBottom: '1px solid #f1f5f9',
    padding: theme.spacing(0.75, 1),
    minHeight: 54,
    display: 'flex' as const,
    flexDirection: 'column' as const,
    gap: 3,
    cursor: 'pointer' as const,
    transition: 'background-color 120ms ease, opacity 120ms ease',
    '&:nth-child(7n)': { borderRight: 'none' },
    /* the last week has no bottom border — the container's does */
    '&:nth-last-child(-n+7)': { borderBottom: 'none' },
    '&:hover': { backgroundColor: 'rgba(37,99,235,0.04)' },
  },

  monthWideCellOutside: {
    backgroundColor: '#fafafa',
    cursor: 'default' as const,
    '&:hover': { backgroundColor: '#fafafa' },
  },

  monthWideCellPad: {
    cursor: 'default' as const,
    '&:hover': { backgroundColor: 'transparent' },
  },

  monthWideDayNumber: {
    fontSize: '0.85rem',
    fontWeight: 700,
    color: '#1e293b',
  },

  monthWideDayNumberOutside: {
    color: '#cbd5e1',
  },

  monthWideDayNumberToday: {
    color: NAVY,
    fontWeight: 800,
    outline: `2px solid ${NAVY}`,
    outlineOffset: -1,
    borderRadius: 3,
  },

  monthWideTime: {
    fontSize: '0.62rem',
    color: '#475569',
  },

  monthWideHoliday: {
    backgroundColor: '#fafafa',
  },
});
