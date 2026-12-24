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

  // The "+ Add filter" button row: sits at the top-right of the Filters
  // section, above the filter boxes (matching the reference mockup).
  addFilterRow: {
    display: 'flex',
    justifyContent: 'flex-end',
    marginBottom: theme.spacing(1.5),
  },

  // Stack of rows inside a Filters accordion — one Filter box per line, with
  // a 22px gap between the boxes so the panels don't crowd each other.
  filterList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '22px',
  },

  // A single filter row: [field select][operator select][value select] —
  // three equal-width columns so the three searchable fields line up and
  // match in width across every row.
  filterRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr',
    gap: theme.spacing(1),
    alignItems: 'center',
    [theme.breakpoints.down('md')]: { gridTemplateColumns: '1fr 1fr', gridAutoRows: 'min-content' },
  },

  filterRowLabel: {
    fontSize: '0.7rem',
    fontWeight: 600,
    color: '#64748b',
    marginBottom: theme.spacing(0.5),
    display: 'block',
  },

  // Each filter row is wrapped in a bordered, rounded panel. The "Filter N"
  // caption sits on the top-left of the border (a fieldset/legend look), the
  // same treatment as the Basic / Advanced visualization panels. The box has
  // generous padding so the three fields sit with breathing room inside it.
  filterBox: {
    position: 'relative',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
    backgroundColor: theme.palette.common.white,
    padding: '22px 20px 18px',
  },

  filterBoxCaption: {
    position: 'absolute',
    top: 0,
    left: 16,
    transform: 'translateY(-50%)',
    backgroundColor: theme.palette.common.white,
    padding: '0 6px',
    fontSize: '0.78rem',
    fontWeight: 700,
    color: theme.palette.primary.main,
    whiteSpace: 'nowrap',
  },

  // "×" that removes the current filter row. It's centred exactly on the box's
  // top-right corner so it sits on the border (overlapping it) — matching the
  // reference where the circle straddles the panel's top-right edge.
  filterBoxRemove: {
    position: 'absolute',
    top: 0,
    right: 0,
    // Centre the circle exactly on the box's top-right corner point so it
    // straddles the border, and keep it above the input row.
    transform: 'translate(50%, -50%)',
    zIndex: 2,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 26,
    height: 26,
    borderRadius: '50%',
    backgroundColor: theme.palette.common.white,
    border: '1px solid #cbd5e1',
    color: theme.palette.text.secondary,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    '&:hover': {
      backgroundColor: '#dc2626',
      border: '1px solid #dc2626',
      color: '#fff',
    },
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

  // ── Searchable single-select (Data / Board sections) ─────────────────────
  // Container for a "Type to search" single-select: a small text field with a
  // search/clear adornment plus an absolute Paper dropdown of filterable
  // options — the same treatment the Add Approved Estimate dialog uses for
  // its Ticket Type / Service Line / Application / Queue fields.
  searchableField: {
    position: 'relative',
    minWidth: 0,
  },

  // Small bold caption rendered above a searchable single-select (the mockup
  // shows "What do you want to report on?" / "Group Data By" as captions,
  // not floating TextField labels).
  searchableLabel: {
    fontSize: '0.72rem',
    fontWeight: 600,
    color: '#475569',
    marginBottom: theme.spacing(0.5),
    display: 'block',
  },

  // Caption above a labelled multi-select trigger (the step-1 "Ticket type(s)"
  // field, which sits outside the labelless filter rows).
  multiSelectLabel: {
    fontSize: '0.72rem',
    color: theme.palette.text.secondary,
    marginLeft: 4,
    marginBottom: 3,
    display: 'block',
  },

  // ── Filter value picker (a Select-shaped trigger box holding the chips) ──
  valuePicker: {
    width: '100%',
    minWidth: 0,
    display: 'flex',
    alignItems: 'center',
    minHeight: 40,
    padding: '4px 36px 4px 8px',
    boxSizing: 'border-box',
    border: '1px solid',
    borderColor: theme.palette.divider,
    borderRadius: 8,
    backgroundColor: theme.palette.common.white,
    cursor: 'pointer',
    transition: 'border-color 0.15s ease',
    '&:hover': { borderColor: 'rgba(37, 99, 235, 0.4)' },
  },

  valuePickerPlaceholder: {
    fontSize: '0.8rem',
    color: theme.palette.text.secondary,
  },

  // ── Filter value chips ("In list" / "Not in list" multi-select) ──────────
  valueChips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 4,
    alignItems: 'center',
    width: '100%',
  },

  valueChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '2px 4px 2px 8px',
    borderRadius: 6,
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
    border: '1px solid rgba(37, 99, 235, 0.25)',
    whiteSpace: 'nowrap',
  },

  valueChipLabel: {
    fontSize: '0.72rem',
    fontWeight: 600,
    color: theme.palette.text.primary,
    maxWidth: 120,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },

  valueChipRemove: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    color: theme.palette.text.secondary,
    '&:hover': { color: theme.palette.primary.main },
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

  // ── Add Widget wizard, step 1 ──────────────────────────────────────────────
  // Two-column layout: "What do you want to do?" radios on the left, the
  // context-dependent pickers (Entity / Widget Type / What do you want to
  // see?) on the right — matching the Add Widget reference mockups.
  stepGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: theme.spacing(2, 3),
    alignItems: 'start',
    [theme.breakpoints.down('sm')]: { gridTemplateColumns: '1fr' },
  },

  // Bold section caption used above the "What do you want to do?" radios and
  // above each step's footer.
  stepCaption: {
    fontSize: '0.78rem',
    fontWeight: 700,
    color: theme.palette.text.primary,
    marginBottom: theme.spacing(1),
    display: 'block',
  },

  // Step footer: a thin top divider with the step's action buttons. In step 1
  // the single "Next →" button sits right; in step 2 "← Previous" sits left and
  // "Finish" sits right.
  stepFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing(1),
    marginTop: theme.spacing(3),
    paddingTop: theme.spacing(2),
    borderTop: '1px solid #e2e8f0',
  },

  stepFooterSpacer: { flex: 1 },

  // ── General section (step 2) ──────────────────────────────────────────────
  // Entity (left) and Widget Name/Label (right) — two equal-width columns,
  // matching the reference layout.
  generalGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: theme.spacing(1.5, 2),
    alignItems: 'start',
    [theme.breakpoints.down('sm')]: { gridTemplateColumns: '1fr' },
  },

  // Read-only "Entity" display (shows the record type chosen in step 1).
  entityDisplay: {
    fontSize: '0.9rem',
    fontWeight: 700,
    color: theme.palette.text.primary,
  },

  // ── Visualization-type pickers (Basic / Advanced) ───────────────────────
  // Each group is a bordered, rounded panel. The caption ("Basic Visualization
  // Type") sits on the top-left of the border — a fieldset/legend look, matching
  // the target "Add Widget" reference. The icon row fills the box width.
  vizBox: {
    position: 'relative',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
    backgroundColor: theme.palette.common.white,
    padding: '18px 18px 16px',
  },

  vizBoxCaption: {
    position: 'absolute',
    top: 0,
    left: 16,
    transform: 'translateY(-50%)',
    backgroundColor: theme.palette.common.white,
    padding: '0 6px',
    fontSize: '0.78rem',
    fontWeight: 700,
    color: theme.palette.primary.main,
    whiteSpace: 'nowrap',
  },

  // A row of visualization-type icon buttons (Basic / Advanced). Icons are
  // evenly distributed across the box width, like the reference mockups.
  vizRow: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing(1),
  },

  vizIcon: {
    width: 44,
    height: 44,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 2,
    border: '2px solid transparent',
    cursor: 'pointer',
    // The reference renders the unselected glyphs in a dark charcoal (near
    // black); on selection they switch to the accent colour.
    color: '#374151',
    transition: 'all 0.15s ease',
    '&:hover': { backgroundColor: 'rgba(37, 99, 235, 0.06)' },
  },

  vizIconSelected: {
    border: '2px solid',
    borderColor: theme.palette.primary.main,
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
    boxShadow: '0 2px 8px rgba(37, 99, 235, 0.15)',
  },

  vizIconDisabled: {
    opacity: 0.35,
    cursor: 'not-allowed',
    '&:hover': { backgroundColor: 'transparent' },
  },

  // Character counter under the Description textarea (General section),
  // right-aligned and unobtrusive.
  charCount: {
    textAlign: 'right',
    fontSize: '0.7rem',
    color: theme.palette.text.secondary,
    marginTop: theme.spacing(0.25),
  },

  // ── Preset card lists ("Choose a widget from the widget library" / "Show me…") ─
  // A scrollable stack of selectable preset cards, each with a radio, a
  // leading icon, a bold title and a helper description — matching the
  // reference "Add Widget" step 1.
  presetCardList: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1),
    maxHeight: 340,
    overflow: 'auto',
    paddingRight: theme.spacing(0.5),
  },

  presetCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: theme.spacing(1),
    border: '1px solid',
    borderColor: theme.palette.divider,
    borderRadius: 10,
    padding: theme.spacing(1, 1.25),
    cursor: 'pointer',
    backgroundColor: theme.palette.common.white,
    transition: 'all 0.15s ease',
    '&:hover': { borderColor: theme.palette.primary.main },
  },

  presetCardSelected: {
    border: '2px solid',
    borderColor: theme.palette.primary.main,
    backgroundColor: 'rgba(37, 99, 235, 0.05)',
  },

  presetCardIcon: {
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
    color: theme.palette.primary.main,
  },

  presetCardBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    minWidth: 0,
  },

  presetCardTitle: {
    fontSize: '0.82rem',
    fontWeight: 700,
    color: theme.palette.text.primary,
    lineHeight: 1.2,
  },

  presetCardDesc: {
    fontSize: '0.72rem',
    color: theme.palette.text.secondary,
    lineHeight: 1.3,
  },
});
