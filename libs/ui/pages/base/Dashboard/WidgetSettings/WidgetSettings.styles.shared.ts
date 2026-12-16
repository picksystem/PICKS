import { Theme } from '@mui/material/styles';
import { CSSObject } from 'tss-react';

/**
 * Widget Settings dialog styles — the two-column select/checkbox layouts used
 * by the Data / Filters / Board / Options / Layout sections, sized to fit the
 * tall (90vh scroll) ConfigFormDialog content area.
 */
export const getWidgetSettingsStyles = (theme: Theme): Record<string, CSSObject> => ({
  // ── Generic two-column section grids ────────────────────────────────────
  // 2-column layout for the Data / Options / Board sections (label on the
  // left half, control on the right half where the mockups show it).
  twoColRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: theme.spacing(1.5, 2),
    [theme.breakpoints.down('sm')]: { gridTemplateColumns: '1fr' },
  },

  // Stack of rows inside a Filters accordion — one Filter row per line.
  filterList: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1.5),
  },

  // A single filter row: [field select][operator select][value select]
  filterRow: {
    display: 'grid',
    gridTemplateColumns: '110px 130px 1fr',
    gap: theme.spacing(1),
    alignItems: 'center',
    [theme.breakpoints.down('md')]: { gridTemplateColumns: '1fr 1fr', gridAutoRows: 'min-content' },
  },

  filterRowLabel: {
    fontSize: '0.7rem',
    fontWeight: 600,
    color: '#64748b',
    marginBottom: theme.spacing(0.25),
    display: 'block',
  },

  // Small caption helper under a control group (mirrors the Priority dialog's
  // "Describe when this priority should be used" caption treatment).
  fieldCaption: {
    fontSize: '0.7rem',
    color: theme.palette.text.secondary,
    marginTop: theme.spacing(0.5),
    display: 'block',
  },

  // ── Layout/Size width cells (the four "columns the widget occupies") ────
  sizeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: theme.spacing(1),
  },

  sizeCell: {
    border: '1px solid',
    borderRadius: 2,
    padding: theme.spacing(1.5),
    cursor: 'pointer',
    display: 'flex',
    gap: 4,
    justifyContent: 'center',
    alignItems: 'center',
    height: 44,
    backgroundColor: theme.palette.common.white,
    transition: 'all 0.15s ease',
    '&:hover': {
      borderColor: theme.palette.primary.main,
      boxShadow: '0 2px 8px rgba(37, 99, 235, 0.15)',
    },
  },

  sizeCellSelected: {
    border: '2px solid',
    borderColor: theme.palette.primary.main,
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
  },

  sizeCellBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
  },

  sizeCellBarSelected: {
    backgroundColor: theme.palette.primary.main,
  },

  sizeGridHint: {
    fontSize: '0.72rem',
    color: theme.palette.text.secondary,
    marginBottom: theme.spacing(1.5),
  },

  // ── Checkbox grid (Options section: Show axis labels / trendline / total) ─
  checkboxGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: theme.spacing(1, 2),
    [theme.breakpoints.down('sm')]: { gridTemplateColumns: '1fr' },
  },

  // Section body spacing (GenericAccordion details padding is 16px; these
  // add breathing room between control rows).
  sectionStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(2),
  },
});
