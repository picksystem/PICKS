import { Theme } from '@mui/material/styles';
import { CSSObject } from 'tss-react';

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
    position: 'relative',
    border: '1px solid #e5e7eb',
    overflow: 'hidden',
    '&::before': {
      content: '""',
      position: 'absolute',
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

  pageHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(0.5),
    position: 'relative',
    zIndex: 1,
    [theme.breakpoints.down('sm')]: {
      flexDirection: 'column' as const,
      alignItems: 'flex-start',
      gap: theme.spacing(1),
    },
  },

  title: {
    fontWeight: 800,
    color: '#1e293b',
    [theme.breakpoints.down('sm')]: {
      fontSize: '1.2rem',
    },
  },

  description: {
    color: '#64748b',
    marginTop: theme.spacing(0.5),
    fontSize: '0.875rem',
    position: 'relative',
    zIndex: 1,
  },

  searchField: {
    width: '220px',
    '& .MuiOutlinedInput-root': {
      height: '34px',
      fontSize: '0.85rem',
      backgroundColor: theme.palette.common.white,
      borderRadius: '6px',
    },
    '& .MuiInputBase-input': { padding: '4px 8px', fontSize: '0.85rem' },
    '& .MuiInputBase-input::placeholder': { opacity: 0.7 },
    '& .MuiInputAdornment-root .MuiSvgIcon-root': {
      fontSize: '1.1rem',
      color: theme.palette.text.secondary,
    },
  },

  tableContainer: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: theme.shape.borderRadius,
    overflowX: 'auto' as const,
  },

  emptyState: {
    textAlign: 'center' as const,
    paddingTop: theme.spacing(8),
    paddingBottom: theme.spacing(8),
    border: '2px dashed',
    borderColor: theme.palette.divider,
    borderRadius: (theme.shape.borderRadius as number) * 3,
    marginTop: theme.spacing(2),
  },

  emptyIcon: {
    fontSize: '48px !important',
    color: `${theme.palette.text.disabled} !important`,
    marginBottom: `${theme.spacing(1)}!important`,
  },

  widgetCardContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
  },

  // Dashboard-specific styles
  dashboardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(3),
  },

  dashboardTitle: {
    fontWeight: 800,
    color: '#1e293b',
    fontSize: '1.5rem',
    [theme.breakpoints.down('sm')]: {
      fontSize: '1.2rem',
    },
  },

  addWidgetButton: {
    backgroundColor: '#2563eb',
    color: '#fff',
    textTransform: 'none',
    fontWeight: 600,
    fontSize: '0.875rem',
    borderRadius: '6px',
    padding: theme.spacing(1, 2),
    '&:hover': {
      backgroundColor: '#1d4ed8',
    },
  },

  widgetGrid: {
    marginBottom: theme.spacing(3),
  },

  // Saved-widgets flow grid: a 12-column CSS grid so cards pack left-to-right
  // by their "Size" span (1 of 4 → span 3, 2 of 4 → span 6, …) and any card
  // that doesn't fit the remaining space wraps to the next row — unlike the
  // MUI flex GridItem row, where a width + gap mismatch made cards stack.
  widgetFlowGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
    gap: theme.spacing(3),
    marginBottom: theme.spacing(3),
  },

  widgetCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: 3,
    padding: theme.spacing(2),
    minHeight: 180,
    display: 'flex',
    flexDirection: 'column' as const,
    transition: 'box-shadow 0.2s ease',
    '&:hover': {
      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
    },
  },

  widgetHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(1.5),
  },

  widgetTitle: {
    fontWeight: 600,
    color: '#1e293b',
    fontSize: '0.875rem',
    lineHeight: 1.3,
    flex: 1,
    paddingRight: theme.spacing(1),
  },

  widgetMenuButton: {
    padding: 2,
    minWidth: 28,
    height: 28,
    color: '#64748b',
    '&:hover': {
      backgroundColor: '#f1f5f9',
    },
  },

  emptyWidget: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing(1.5),
  },

  emptyWidgetIcon: {
    color: '#94a3b8',
    marginBottom: theme.spacing(0.5),
  },

  emptyWidgetText: {
    color: '#64748b',
    fontSize: '0.85rem',
    fontWeight: 500,
  },

  // Stat circle styles
  statCircle: {
    width: 96,
    height: 96,
    borderRadius: '50%',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 800,
    fontSize: '2.2rem',
    flexShrink: 0,
  },

  statCircleInner: {
    width: 84,
    height: 84,
    borderRadius: '50%',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 800,
    fontSize: '2rem',
  },

  statCircleText: {
    fill: '#ffffff',
    fontWeight: 800,
    fontSize: '2rem',
    fontFamily: 'inherit',
  },

  statContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    marginTop: theme.spacing(1),
  },

  statLabelContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.75),
    marginTop: theme.spacing(0.5),
  },

  statLabelDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    backgroundColor: '#2563eb',
    flexShrink: 0,
  },

  statLabelText: {
    fontSize: '0.8rem',
    color: '#475569',
    fontWeight: 500,
  },

  statTotal: {
    fontSize: '0.8rem',
    color: '#475569',
    fontWeight: 500,
    marginBottom: theme.spacing(1),
  },

  // Bar chart styles
  barChartContainer: {
    marginTop: theme.spacing(1.5),
    marginBottom: theme.spacing(1),
  },

  barRow: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: theme.spacing(1.2),
  },

  barLabel: {
    width: 140,
    fontSize: '0.75rem',
    color: '#475569',
    fontWeight: 500,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
    flexShrink: 0,
    [theme.breakpoints.down('md')]: {
      width: 100,
      fontSize: '0.7rem',
    },
  },

  barTrack: {
    flex: 1,
    height: 14,
    backgroundColor: '#f1f5f9',
    borderRadius: 7,
    overflow: 'hidden' as const,
    marginLeft: theme.spacing(1),
    marginRight: theme.spacing(1),
  },

  barFill: {
    height: '100%',
    borderRadius: 7,
    backgroundColor: '#2563eb',
    transition: 'width 0.3s ease',
  },

  barValue: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: 500,
    width: 28,
    textAlign: 'right' as const,
    flexShrink: 0,
  },

  barChartYAxis: {
    fontSize: '0.72rem',
    color: '#64748b',
    fontWeight: 400,
  },

  barChartXAxisLabel: {
    fontSize: '0.72rem',
    color: '#94a3b8',
    fontWeight: 400,
    textAlign: 'center' as const,
  },

  barChartTotal: {
    fontSize: '0.8rem',
    color: '#475569',
    fontWeight: 500,
    marginBottom: theme.spacing(1),
    textAlign: 'right' as const,
  },

  // “+ New” button + “Search…” field strip (rendered above the page header)
  toolbarRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
    [theme.breakpoints.down('sm')]: {
      gap: theme.spacing(1),
    },
  },

  // Wrapper for the shared Configuration SearchField + its results dropdown.
  // The SearchField sizes itself (default input width 160px); this is the
  // positioning context for the absolutely-positioned page-results dropdown
  // and also widens that input to 220px just for the dashboard toolbar.
  toolbarSearch: {
    position: 'relative',
    flexShrink: 0,
    '& .MuiTextField-root': { width: 240 },
  },

  pageResults: {
    position: 'absolute',
    top: '100%',
    right: 0,
    zIndex: 1300,
    marginTop: theme.spacing(0.5),
    width: 240,
    backgroundColor: theme.palette.background.paper,
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
    overflow: 'hidden',
    maxHeight: 260,
    overflowY: 'auto',
  },

  pageResultItem: {
    padding: theme.spacing(1, 1.5),
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: 'rgba(37,99,235,0.08)',
    },
  },

  pageResultText: {
    fontSize: '0.85rem',
    color: '#1e293b',
    fontWeight: 500,
  },

  // Simple page body shown for a newly added tab
  newTabPage: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    padding: theme.spacing(4),
    minHeight: 320,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing(2),
  },

  newTabPageTitle: {
    fontSize: '1.1rem',
    fontWeight: 700,
    color: '#1e293b',
  },
});
