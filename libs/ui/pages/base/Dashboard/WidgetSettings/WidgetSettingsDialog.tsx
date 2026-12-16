import React from 'react';
import { Box, IconButton } from '@mui/material';
import {
  Close as CloseIcon,
  Settings as SettingsIcon,
  DataObject as DataObjectIcon,
  FilterList as FilterListIcon,
  ViewColumn as ViewColumnIcon,
  Tune as TuneIcon,
  CropLandscape as CropLandscapeIcon,
} from '@mui/icons-material';
import { ConfigFormDialog } from '@serviceops/configdialogs';
import { GenericAccordion } from '@serviceops/genericaccordion';
import {
  TextField as DSTextField,
  Select as DSSelect,
  Checkbox as DSCheckbox,
  Typography as DSTypography,
} from '@serviceops/component';
import { useFieldError } from '@serviceops/hooks';
import { useFilterFieldOptions } from './useFilterFieldOptions';
import { useStyles } from './WidgetSettings.styles';
import {
  IWidgetConfig,
  DEFAULT_WIDGET_CONFIG,
  IFilterRow,
  REPORT_ON_OPTIONS,
  SEE_OPTIONS,
  GROUP_BY_OPTIONS,
  FILTER_FIELD_OPTIONS,
  FILTER_OPERATOR_OPTIONS,
  MAX_FILTERS,
  BOARD_OPTIONS,
  DISPLAY_OPTIONS,
  SORT_BY_OPTIONS,
  SIZE_OPTIONS,
} from '../widgetOptions';

interface WidgetSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (config: IWidgetConfig) => void;
}

// A filter row's value picker. When the operator is "in / not in list" the
// picker is multi-select with chips; otherwise a single value is stored in
// the (still-array) `values` slot. Chips are rendered via the Select's
// renderValue since the DS Select has no built-in chip treatment.
const FilterValueSelect = ({
  row,
  onRowChange,
  options,
  disabled,
}: {
  row: IFilterRow;
  onRowChange: (patch: Partial<IFilterRow>) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
}) => {
  const multiple = row.operator === 'in' || row.operator === 'notIn';
  const value = multiple ? row.values : row.values[0] ?? '';

  const labelFor = (v: string) => options.find((o) => o.value === v)?.label ?? v;

  return (
    <DSSelect
      options={options}
      multiple={multiple}
      value={value}
      disabled={disabled}
      placeholder={multiple ? 'Select values…' : 'Select a value…'}
      size='small'
      renderValue={(selected: any) =>
        Array.isArray(selected) ? (
          <DSTypography variant='caption' noWrap>
            {selected.map((v: string) => labelFor(String(v))).join(', ')}
          </DSTypography>
        ) : (
          labelFor(String(selected))
        )
      }
      onChange={(e: any) => {
        const next: string[] = Array.isArray(e.target.value)
          ? e.target.value.map(String)
          : [String(e.target.value)];
        onRowChange({ values: next });
      }}
    />
  );
};

// One "Filter N" row of the Filters accordion: field → operator → value(s).
const FilterRow = ({
  index,
  row,
  onRowChange,
  optionsForField,
}: {
  index: number;
  row: IFilterRow;
  onRowChange: (patch: Partial<IFilterRow>) => void;
  optionsForField: (field: string) => { value: string; label: string }[];
}) => {
  const { classes } = useStyles();
  const valueOptions = optionsForField(row.field);
  // The picker is only meaningful when a field with a live option list is
  // chosen; unknown fields still save field + operator, with the values slot
  // left empty.
  const valueDisabled = !row.field || valueOptions.length === 0;

  return (
    <Box>
      <div className={classes.filterRowLabel}>Filter {index + 1}</div>
      <div className={classes.filterRow}>
        <DSSelect
          options={FILTER_FIELD_OPTIONS}
          value={row.field}
          placeholder='Field'
          size='small'
          onChange={(e: any) => onRowChange({ field: String(e.target.value), values: [] })}
        />
        <DSSelect
          options={FILTER_OPERATOR_OPTIONS}
          value={row.operator}
          placeholder='Operator'
          size='small'
          onChange={(e: any) => onRowChange({ operator: String(e.target.value), values: [] })}
        />
        <FilterValueSelect
          row={row}
          onRowChange={onRowChange}
          options={valueOptions}
          disabled={valueDisabled}
        />
      </div>
    </Box>
  );
};

/**
 * The "+ Add Widget" settings dialog. Six GenericAccordion sections (General /
 * Data / Filters / Board / Options / Layout) over the shared ConfigFormDialog
 * shell — the same pattern the Configuration section dialogs use. Live option
 * lists (Status / Priority / Client / Queue / Classification / Product) come
 * from configuration via useFilterFieldOptions; the static field catalog is
 * in widgetOptions.ts.
 */
export const WidgetSettingsDialog = ({ open, onClose, onSave }: WidgetSettingsDialogProps) => {
  const { classes } = useStyles();
  const reqError = useFieldError();
  const { optionsForField } = useFilterFieldOptions();
  const [config, setConfig] = React.useState<IWidgetConfig>(DEFAULT_WIDGET_CONFIG);
  const [touched, setTouched] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setConfig(DEFAULT_WIDGET_CONFIG);
      setTouched(false);
    }
  }, [open]);

  const patch = React.useCallback((p: Partial<IWidgetConfig>) => {
    setConfig((c) => ({ ...c, ...p }));
  }, []);

  const updateFilter = React.useCallback((index: number, p: Partial<IFilterRow>) => {
    setConfig((c) => {
      // Pad first: rows beyond the stored array are defaults, so an edit to
      // row 5 must materialise rows 0–4 before it applies.
      const filters = [...c.filters];
      while (filters.length <= index) {
        filters.push({ field: '', operator: 'eq', values: [] });
      }
      filters[index] = { ...filters[index], ...p };
      return { ...c, filters };
    });
  }, []);

  // Save is only meaningful with a name; mirrors the required-field validation
  // treatment of the New Page / Priority dialogs (red caption appears once the
  // field has been touched or a submit was attempted while still blank).
  const nameError = config.name.trim() ? undefined : reqError(touched, 'required');

  const handleSubmit = () => {
    if (!config.name.trim()) {
      setTouched(true);
      return;
    }
    onSave(config);
  };

  const emptyFilter: IFilterRow = { field: '', operator: 'eq', values: [] };

  return (
    <ConfigFormDialog
      open={open}
      onClose={onClose}
      onSubmit={handleSubmit}
      isEdit={false}
      icon={<SettingsIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
      accent='#2563eb'
      title='Widget Settings'
      subtitle='Configure the new dashboard widget'
      newTitle='Widget Settings'
      submitLabel='Save & Close'
      submitDisabled={false}
      maxWidth='md'
      headerActions={
        <IconButton
          onClick={onClose}
          sx={{ color: '#fff', '&:hover': { color: '#fff', backgroundColor: 'rgba(255,255,255,0.15)' } }}
          aria-label='Close'
        >
          <CloseIcon fontSize='small' />
        </IconButton>
      }
    >
      {/* ── General ──────────────────────────────────────────────────────── */}
      <GenericAccordion
        title='General'
        subtitle='Name and basics of the widget'
        icon={<SettingsIcon fontSize='small' />}
        accent='#2563eb'
      >
        <Box>
          <div className={classes.sectionStack}>
            <div>
              <DSTextField
                fullWidth
                label='Widget Name'
                size='small'
                value={config.name}
                onChange={(e) => patch({ name: e.target.value })}
                onBlur={() => setTouched(true)}
                placeholder='e.g. Open Tickets by Client'
                error={Boolean(nameError)}
                helperText={nameError}
                required
              />
            </div>
          </div>
        </Box>
      </GenericAccordion>

      {/* ── Data ─────────────────────────────────────────────────────────── */}
      <GenericAccordion
        title='Data'
        subtitle='What to report on and how to group it'
        icon={<DataObjectIcon fontSize='small' />}
        accent='#2563eb'
      >
        <Box>
          <div className={classes.sectionStack}>
            <div className={classes.twoColRow}>
              <div>
                <DSSelect
                  options={REPORT_ON_OPTIONS}
                  label='What do you want to report on?'
                  value={config.reportOn}
                  size='small'
                  onChange={(e: any) => patch({ reportOn: String(e.target.value) })}
                />
              </div>
              <div>
                <DSSelect
                  options={SEE_OPTIONS}
                  label='How do you want to see it?'
                  value={config.seeReportOn}
                  size='small'
                  onChange={(e: any) => patch({ seeReportOn: String(e.target.value) })}
                />
              </div>
            </div>

            <div className={classes.twoColRow}>
              <div>
                <DSSelect
                  options={[{ value: '', label: '— None —' }, ...REPORT_ON_OPTIONS]}
                  label='Also report on…'
                  value={config.alsoReportOn}
                  size='small'
                  onChange={(e: any) => patch({ alsoReportOn: String(e.target.value) })}
                />
              </div>
              <div>
                <DSSelect
                  options={[{ value: '', label: '— None —' }, ...SEE_OPTIONS]}
                  label='How do you want to see it too?'
                  value={config.seeAlsoReportOn}
                  size='small'
                  onChange={(e: any) => patch({ seeAlsoReportOn: String(e.target.value) })}
                />
              </div>
            </div>

            <DSCheckbox
              label='Plot “Also report on” values on a separate axis'
              size='small'
              checked={config.plotSeparateAxis}
              onChange={(_: any, checked: boolean) => patch({ plotSeparateAxis: checked })}
            />

            <div className={classes.twoColRow}>
              <div>
                <DSSelect
                  options={[{ value: '', label: '— No grouping —' }, ...GROUP_BY_OPTIONS]}
                  label='Group Data By'
                  value={config.groupBy}
                  size='small'
                  onChange={(e: any) => patch({ groupBy: String(e.target.value) })}
                />
              </div>
              <div>
                <DSSelect
                  options={[{ value: '', label: '— No secondary grouping —' }, ...GROUP_BY_OPTIONS]}
                  label='Secondary Grouping'
                  value={config.secondaryGrouping}
                  size='small'
                  onChange={(e: any) => patch({ secondaryGrouping: String(e.target.value) })}
                />
              </div>
            </div>
          </div>
        </Box>
      </GenericAccordion>

      {/* ── Filters ──────────────────────────────────────────────────────── */}
      <GenericAccordion
        title='Filters'
        subtitle={`Up to ${MAX_FILTERS} field / operator / value rules`}
        icon={<FilterListIcon fontSize='small' />}
        accent='#2563eb'
      >
        <Box>
          <div className={classes.filterList}>
            {Array.from({ length: MAX_FILTERS }, (_, i) => (
              <FilterRow
                key={i}
                index={i}
                row={config.filters[i] ?? emptyFilter}
                onRowChange={(p) => updateFilter(i, p)}
                optionsForField={optionsForField}
              />
            ))}
          </div>
        </Box>
      </GenericAccordion>

      {/* ── Board ────────────────────────────────────────────────────────── */}
      <GenericAccordion
        title='Board'
        subtitle='Default board view and sorting'
        icon={<ViewColumnIcon fontSize='small' />}
        accent='#2563eb'
      >
        <Box>
          <div className={classes.sectionStack}>
            <DSSelect
              options={[{ value: '', label: '— No default board —' }, ...BOARD_OPTIONS]}
              label='Default Board'
              value={config.board}
              size='small'
              onChange={(e: any) => patch({ board: String(e.target.value) })}
            />
            <DSCheckbox
              label='Open in Board View Automatically'
              size='small'
              checked={config.openBoardAutomatically}
              onChange={(_: any, checked: boolean) => patch({ openBoardAutomatically: checked })}
            />
            <div>
              <DSSelect
                options={SORT_BY_OPTIONS}
                label='Sort By'
                value={config.sortBy}
                size='small'
                onChange={(e: any) => patch({ sortBy: String(e.target.value) })}
              />
              <span className={classes.fieldCaption}>
                Controls the default row order when the widget is not in Board view
              </span>
            </div>
          </div>
        </Box>
      </GenericAccordion>

      {/* ── Options ──────────────────────────────────────────────────────── */}
      <GenericAccordion
        title='Options'
        subtitle='Display and chart options'
        icon={<TuneIcon fontSize='small' />}
        accent='#2563eb'
      >
        <Box>
          <div className={classes.sectionStack}>
            <div className={classes.twoColRow}>
              <div>
                <DSSelect
                  options={DISPLAY_OPTIONS}
                  label='Display'
                  value={config.display}
                  size='small'
                  onChange={(e: any) => patch({ display: String(e.target.value) })}
                />
              </div>
              <div />
            </div>
            <DSCheckbox
              label='Display remaining groups as “(Other)”'
              size='small'
              checked={config.showRemainingAsOther}
              onChange={(_: any, checked: boolean) => patch({ showRemainingAsOther: checked })}
            />
            <div className={classes.checkboxGrid}>
              <DSCheckbox
                label='Show axis labels'
                size='small'
                checked={config.showAxisLabels}
                onChange={(_: any, checked: boolean) => patch({ showAxisLabels: checked })}
              />
              <DSCheckbox
                label='Show legend'
                size='small'
                checked={config.showLegend}
                onChange={(_: any, checked: boolean) => patch({ showLegend: checked })}
              />
              <DSCheckbox
                label='Show trendline'
                size='small'
                checked={config.showTrendline}
                onChange={(_: any, checked: boolean) => patch({ showTrendline: checked })}
              />
              <DSCheckbox
                label='Show total(s)'
                size='small'
                checked={config.showTotals}
                onChange={(_: any, checked: boolean) => patch({ showTotals: checked })}
              />
            </div>
          </div>
        </Box>
      </GenericAccordion>

      {/* ── Layout / Size ────────────────────────────────────────────────── */}
      <GenericAccordion
        title='Layout'
        subtitle='How wide the widget should be'
        icon={<CropLandscapeIcon fontSize='small' />}
        accent='#2563eb'
      >
        <Box>
          <div>
            <div className={classes.sizeGridHint}>Select how many dashboard columns the widget occupies</div>
            <div className={classes.sizeGrid} role='radiogroup' aria-label='Widget width'>
              {SIZE_OPTIONS.map((opt) => {
                const selected = config.size === Number(opt.value);
                return (
                  <div
                    key={opt.value}
                    role='radio'
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    className={`${classes.sizeCell} ${selected ? classes.sizeCellSelected : ''}`}
                    onClick={() => patch({ size: Number(opt.value) })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') patch({ size: Number(opt.value) });
                    }}
                  >
                    {Array.from({ length: Number(opt.value) }, (_, i) => (
                      <span
                        key={i}
                        className={`${classes.sizeCellBar} ${
                          selected ? classes.sizeCellBarSelected : ''
                        }`}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
            <div className={classes.sizeGridHint} style={{ marginBottom: 0 }}>
              Currently: {SIZE_OPTIONS[config.size - 1]?.label ?? `${config.size} of 4 columns`}
            </div>
          </div>
        </Box>
      </GenericAccordion>
    </ConfigFormDialog>
  );
};
