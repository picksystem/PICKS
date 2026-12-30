import { Theme } from '@mui/material/styles';
import { CSSObject } from 'tss-react';

const NAVY = '#1e2a5e';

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

  /* ── Layout ─────────────────────────────────────────────────── */
  layout: {
    display: 'grid' as const,
    gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, 1fr)',
    gap: theme.spacing(2),
    [theme.breakpoints.down('lg')]: { gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)' },
    [theme.breakpoints.down('md')]: { gridTemplateColumns: '1fr' },
  },

  /* ── Card shell ─────────────────────────────────────────────── */
  card: {
    backgroundColor: theme.palette.background.paper,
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

  /* ── Calendar ────────────────────────────────────────────────── */
  calendarHeader: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing(1.5),
  },

  /* Three-column header bar: the active-view badge on the LEFT, the month
     navigation dead CENTRE, and the eye button on the RIGHT. The two 1fr
     side columns are equal, so the centre column stays truly centred no
     matter how wide the badge or button gets. */
  calendarHeaderBar: {
    display: 'grid' as const,
    gridTemplateColumns: '1fr auto 1fr',
    alignItems: 'center' as const,
    marginBottom: theme.spacing(1.5),
    minHeight: 30,
  },

  /* left cell — the active-view badge, aligned to the card's left edge */
  headerStart: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'flex-start' as const,
    minWidth: 0,
  },

  /* centre cell — the prev / month / next navigation */
  headerCenter: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },

  /* right cell — the caption plus the eye button, aligned to the card's
     right edge */
  headerEnd: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'flex-end' as const,
    gap: theme.spacing(0.5),
    minWidth: 0,
  },

  /* the eye is a bare glyph in the reference — no circle, no border. It only
     picks up a soft tinted disc on hover/open so it still reads as a button. */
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

  /* The active view, named at the header's top-left (e.g. "MONTH"). Plain
     uppercase label rather than a pill — it reads as a quiet caption next to
     the centred month title, exactly as in the reference. */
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

  /* the small solid calendar glyph sitting beside the view name */
  viewBadgeIcon: {
    fontSize: 15,
    color: NAVY,
    flexShrink: 0,
  },

  /* "Calendar view page" caption, immediately left of the eye button */
  viewSwitcherLabel: {
    fontSize: '0.8rem',
    fontWeight: 500,
    color: '#1e293b',
    whiteSpace: 'nowrap' as const,
    marginRight: theme.spacing(0.5),
    [theme.breakpoints.down('md')]: { display: 'none' },
  },

  monthLabel: {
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

  calendarGrid: {
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    overflow: 'hidden' as const,
  },

  /* Header row: the 7 day columns + the narrow right-side marker strip
     (the navy band extends to the card edge, as in the reference). */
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

  /* the header's empty 8th column — the marker strip has no label */
  weekMarkSpacer: {
    backgroundColor: NAVY,
    borderLeft: `1px solid rgba(255, 255, 255, 0.12)`,
  },

  /* One calendar week: the 7 day cells + the 34px marker strip. The strip
     holds the week's edit mark, pinned to its bottom-right corner (the last
     position of the cell), as in the reference layout. */
  calendarWeek: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr)) 34px',
    borderBottom: '1px solid #f1f5f9',
    '&:last-child': { borderBottom: 'none' },
  },

  /* the far-right marker strip: one edit mark per week row, anchored to the
     strip's bottom-right corner. The strip itself is clickable (it opens the
     day menu for the week) — the day cells remain the primary target. */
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

  /* individual week action mark: a small bordered icon chip */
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

  /* weeks with no entries (trailing next-month week) keep the mark but read
     as disabled */
  weekMarkFaded: {
    opacity: 0.35,
    cursor: 'default',
  },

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

  /* the coloured line under a timesheet day — 4px so the status reads at a
     glance. Colours mirror STATUS_COLORS in the component (line-level
     statuses only: PTO / public holiday tint the full cell instead). */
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

  /* 2px grey line under today's cell in the calendar grid */
  todayMarkerLine: {
    height: 2,
    backgroundColor: '#94a3b8',
    borderRadius: 1,
    marginTop: 'auto',
  },

  /* ── Legend ──────────────────────────────────────────────────── */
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

  /* 4px, matching the day-cell status line below it */
  legendLine: {
    width: 18,
    height: 4,
    borderRadius: 2,
    display: 'inline-block' as const,
  },

  /* square swatch for the full-day tints (PTO / public holiday) so the shape
     says "whole cell painted", unlike the thin line swatches */
  legendSwatch: {
    width: 14,
    height: 14,
    borderRadius: 3,
    opacity: 0.65,
    display: 'inline-block' as const,
    flexShrink: 0,
  },

  /* ── List cards (My Action / My Approvals / Upcoming / Holidays) ── */
  /* My Action's rows sit in a capped scroll area — a long list scrolls
     inside the card instead of stretching Row 1 and disturbing the
     calendar / approvals cards. */
  actionList: {
    maxHeight: 420,
    overflowY: 'auto' as const,
    scrollbarWidth: 'thin',
    '&::-webkit-scrollbar': { width: 6 },
    '&::-webkit-scrollbar-thumb': {
      backgroundColor: '#cbd5e1',
      borderRadius: 3,
    },
  },

  listRow: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    padding: theme.spacing(1, 0.5),
    borderBottom: `1px solid #f1f5f9`,
    cursor: 'pointer' as const,
    '&:last-child': { borderBottom: 'none' },
    '&:hover': { background: 'rgba(37,99,235,0.04)' },
  },

  listRowDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
    '&:hover': { background: 'transparent' },
  },

  listRowText: {
    display: 'flex' as const,
    flexDirection: 'column' as const,
    minWidth: 0,
  },

  listRowTitle: {
    fontWeight: 500,
    fontSize: '0.9rem',
    color: '#1e293b',
  },

  listRowSubtitle: {
    fontSize: '0.78rem',
    color: '#64748b',
  },

  chevron: {
    color: NAVY,
    fontSize: 20,
    flexShrink: 0,
  },

  approvalRow: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: theme.spacing(1),
    padding: theme.spacing(0.75, 0.5),
    borderBottom: `1px solid #f1f5f9`,
    cursor: 'pointer' as const,
    '&:last-child': { borderBottom: 'none' },
    '&:hover': { background: 'rgba(37,99,235,0.04)' },
  },

  approvalLabel: {
    flex: 1,
    fontSize: '0.88rem',
    color: '#1e293b',
  },

  approvalCount: {
    minWidth: 22,
    height: 22,
    borderRadius: '11px' as const,
    backgroundColor: theme.palette.primary.light,
    color: theme.palette.primary.dark,
    fontSize: '0.7rem',
    fontWeight: 700,
    padding: `${theme.spacing(0)} ${theme.spacing(0.75)}`,
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },

  /* ── Time-off balance ────────────────────────────────────────── */
  balanceRow: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(1.5),
  },

  balanceValue: {
    fontWeight: 800,
    fontSize: '1.35rem',
    color: '#1e293b',
  },

  balanceLabel: {
    fontSize: '0.8rem',
    color: '#475569',
    marginTop: theme.spacing(0.25),
  },

  leaveTable: {
    border: '1px solid #e5e7eb',
    borderRadius: 4,
    padding: theme.spacing(0, 1.5),
    marginBottom: theme.spacing(0.5),
  },

  leaveTableRow: {
    display: 'grid' as const,
    gridTemplateColumns: 'repeat(4, 1fr)',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(0.9, 0.25),
    fontSize: '0.82rem',
  },

  leaveTableHead: {
    borderBottom: '2px solid #1e293b',
  },

  leaveTableHeaderCell: {
    fontWeight: 700,
    fontSize: '0.9rem',
    color: '#1e293b',
  },

  leaveStatusIcon: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'flex-start',
  },

  legendChip: {
    display: 'inline-flex' as const,
    alignItems: 'center' as const,
    gap: theme.spacing(0.5),
    fontSize: '0.8rem',
    color: '#475569',
  },

  legendDot: {
    width: 10,
    height: 10,
    borderRadius: '50%' as const,
    border: '2px solid',
    display: 'inline-block' as const,
  },

  /* ── Event rows ─────────────────────────────────────────────── */
  eventRow: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: theme.spacing(1),
    padding: theme.spacing(0.75, 0.25),
    borderBottom: `1px solid #f1f5f9`,
    '&:last-child': { borderBottom: 'none' },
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

  /* The scrollable list body inside the Holidays/PTO card. */
  holidayListBody: {
    maxHeight: 280,
    overflowY: 'auto' as const,
    marginTop: theme.spacing(0.5),
    '&::-webkit-scrollbar': {
      width: 6,
    },
    '&::-webkit-scrollbar-thumb': {
      backgroundColor: '#cbd5e1',
      borderRadius: 3,
    },
    '&::-webkit-scrollbar-track': {
      backgroundColor: 'transparent',
    },
  },

  /* ── Day popup menu ─────────────────────────────────────────── */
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
