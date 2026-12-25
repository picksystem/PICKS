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

  viewTabs: {
    display: 'inline-flex' as const,
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    overflow: 'hidden' as const,
    backgroundColor: '#fff',
    flexShrink: 0,
  },

  viewTab: {
    display: 'inline-flex' as const,
    alignItems: 'center' as const,
    height: 28,
    padding: `0 ${theme.spacing(1.75)}`,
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

  legendLine: {
    width: 18,
    height: 4,
    borderRadius: 2,
    display: 'inline-block' as const,
  },

  /* ── Calendar grid shell ── */
  calendarGrid: {
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    overflow: 'hidden' as const,
  },

  /* Header row: 7 day columns + marker strip */
  gridRow: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr)) 34px',
  },

  weekdayCell: {
    backgroundColor: NAVY,
    color: '#fff',
    fontWeight: 700,
    fontSize: '0.85rem',
    textAlign: 'center' as const,
    padding: theme.spacing(1),
  },

  weekMarkSpacer: {
    backgroundColor: NAVY,
    borderLeft: '1px solid rgba(255, 255, 255, 0.12)',
  },

  /* One calendar week: 7 day cells + 34px marker strip */
  calendarWeek: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr)) 34px',
    borderBottom: '1px solid #f1f5f9',
    '&:last-child': { borderBottom: 'none' },
  },

  /* The far-right marker strip: edit + add marks per week row */
  weekMarkColumn: {
    borderLeft: '1px solid #f1f5f9',
    display: 'flex' as const,
    flexDirection: 'column' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: '4px',
    background: '#fff',
    minHeight: 68,
  },

  /* Individual week action mark: a small bordered icon chip */
  weekMark: {
    width: 24,
    height: 24,
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    border: '1px solid #cbd5e1',
    borderRadius: 4,
    backgroundColor: '#fff',
    boxSizing: 'border-box' as const,
  },

  weekMarkFaded: {
    opacity: 0.35,
    cursor: 'default',
  },

  /* ── Dashboard-style day cell ── */
  dayCell: {
    borderRight: '1px solid #f1f5f9',
    minHeight: 68,
    padding: theme.spacing(0.5, 0.75),
    background: '#fff',
    display: 'flex',
    flexDirection: 'column',
    '&:nth-child(7n)': { borderRight: 'none' },
  },

  dayNumber: {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#1e293b',
  },

  dayNumberOutside: {
    color: '#cbd5e1',
  },

  dayNumberToday: {
    color: NAVY,
    fontWeight: 800,
  },

  dayTimes: {
    display: 'flex' as const,
    flexDirection: 'column' as const,
    gap: 2,
    marginTop: theme.spacing(0.5),
  },

  dayTime: {
    fontSize: '0.65rem',
    color: '#475569',
  },

  /* Coloured line under a timesheet day — 4px so the status reads at a glance */
  dayBorderBottomDraft: {
    borderBottom: '4px solid #2563eb',
  },

  dayBorderBottomPending: {
    borderBottom: '4px solid #d97706',
  },

  dayBorderBottomApproved: {
    borderBottom: '4px solid #008a00',
  },

  dayBorderBottomMissed: {
    borderBottom: '4px solid #d32029',
  },

  todayBg: {
    backgroundColor: '#f1f5f9',
  },

  /* 2px grey line under today's cell in the grid */
  todayMarkerLine: {
    height: 2,
    backgroundColor: '#94a3b8',
    borderRadius: 1,
    marginTop: 'auto',
  },

  /* ── Calendar header bar (3-column) ── */
  calendarHeaderBar: {
    display: 'grid' as const,
    gridTemplateColumns: '1fr auto 1fr',
    alignItems: 'center' as const,
    marginBottom: theme.spacing(1.5),
    minHeight: 30,
  },

  headerStart: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'flex-start' as const,
    minWidth: 0,
  },

  headerCenter: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },

  headerEnd: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'flex-end' as const,
    gap: theme.spacing(0.5),
    minWidth: 0,
  },

  viewSwitcherLabel: {
    fontSize: '0.8rem',
    fontWeight: 500,
    color: '#1e293b',
    whiteSpace: 'nowrap' as const,
    marginRight: theme.spacing(0.5),
    [theme.breakpoints.down('md')]: { display: 'none' },
  },

  viewBadge: {
    display: 'inline-flex' as const,
    alignItems: 'center' as const,
    gap: theme.spacing(0.75),
    fontSize: '0.68rem',
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase' as const,
    color: '#2563eb',
    whiteSpace: 'nowrap' as const,
  },

  viewBadgeIcon: {
    fontSize: 15,
    color: NAVY,
    flexShrink: 0,
  },

  viewSwitcherButton: {
    width: 30,
    height: 30,
    padding: 0,
    color: NAVY,
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '50%' as const,
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    transition: 'background-color 120ms ease',
    '&:hover': { backgroundColor: 'rgba(37,99,235,0.08)' },
  },

  monthLabel: {
    fontWeight: 700,
    fontSize: '1rem',
    color: '#1e293b',
    whiteSpace: 'nowrap' as const,
  },

  calendarHeader: {
    display: 'flex' as const,
    flexDirection: 'row' as const,
    gap: theme.spacing(1.5),
    alignItems: 'center' as const,
  },

  /* ── Card shell ── */
  card: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    padding: theme.spacing(2, 2.5),
    minWidth: 0,
  },

  cardTitle: {
    fontWeight: 700,
    color: '#1e293b',
    fontSize: '1.05rem',
    marginBottom: theme.spacing(1.5),
  },

  /* ── Legend ── */
  legend: {
    display: 'flex' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing(2),
    marginTop: theme.spacing(1.5),
  },

  legendItem: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: theme.spacing(0.75),
    fontSize: '0.8rem',
    color: '#475569',
  },

  /* ── Year grid ── */
  yearGrid: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: theme.spacing(2),
    [theme.breakpoints.down('md')]: { gridTemplateColumns: 'repeat(1, minmax(0, 1fr))' },
  },

  monthCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    padding: theme.spacing(1.25, 1, 1.5),
    minWidth: 0,
  },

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

  weekdayRow: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
    marginBottom: 2,
  },

  daysGrid: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
    gap: 2,
  },

  /* ── Holidays/PTO list ── */
  holidayListBody: {
    maxHeight: 280,
    overflowY: 'auto' as const,
    marginTop: theme.spacing(0.5),
    '&::-webkit-scrollbar': { width: 6 },
    '&::-webkit-scrollbar-thumb': { backgroundColor: '#cbd5e1', borderRadius: 3 },
    '&::-webkit-scrollbar-track': { backgroundColor: 'transparent' },
  },

  eventDateBox: {
    width: 40,
    height: 40,
    borderRadius: 6,
    backgroundColor: theme.palette.background.paper,
    border: '1px solid #e5e7eb',
    display: 'flex' as const,
    flexDirection: 'column' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexShrink: 0,
  },

  eventDateDay: {
    fontSize: '0.8rem',
    fontWeight: 700,
    color: '#1e293b',
  },

  eventDateMonth: {
    fontSize: '0.6rem',
    color: '#64748b',
  },

  /* ── Day popup menu ── */
  dayMenu: {
    '& .MuiMenu-paper': {
      borderRadius: 8,
      boxShadow: '0 4px 16px rgba(30,42,94,0.18)',
      minWidth: 220,
    },
  },

  dayMenuItem: {
    fontSize: '0.88rem',
    color: '#1e293b',
    '&.Mui-selected': {
      backgroundColor: 'rgba(37,99,235,0.08)',
      '&:hover': { backgroundColor: 'rgba(37,99,235,0.14)' },
    },
  },
});
