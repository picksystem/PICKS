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
  ArrowForward as ArrowForwardIcon,
  ArrowBack as ArrowBackIcon,
  PieChart as PieChartIcon,
  DonutLarge as DonutLargeIcon,
  ShowChart as ShowChartIcon,
  BarChart as BarChartIcon,
  InsertChart as InsertChartIcon,
  AreaChart as AreaChartIcon,
  Traffic as TrafficIcon,
  StackedBarChart as StackedBarChartIcon,
  CandlestickChart as CandlestickChartIcon,
  QueryStats as QueryStatsIcon,
  Percent as PercentIcon,
  Speed as SpeedIcon,
  TableChart as TableChartIcon,
} from '@mui/icons-material';
import { ConfigFormDialog } from '@serviceops/configdialogs';
import { GenericAccordion } from '@serviceops/genericaccordion';
import { RichTextEditor, parseRichText, serializeRichText } from '../../Configuration/shared/RichTextEditor';
import {
  TextField as DSTextField,
  Checkbox as DSCheckbox,
  RadioGroup as DSRadioGroup,
  Button as DSButton,
} from '@serviceops/component';
import { useFieldError } from '@serviceops/hooks';
import { useFilterFieldOptions } from './useFilterFieldOptions';
import { WidgetSearchableSelect, WidgetSearchableMultiSelect } from './WidgetSearchableSelect';
import { useStyles } from './WidgetSettings.styles';
import {
  IWidgetConfig,
  IDashboardWidget,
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
  WIDGET_START_OPTIONS,
  ENTITY_OPTIONS,
  WIDGET_TYPE_OPTIONS,
  SEE_ME_OPTIONS,
  SHOW_ME_PRESETS,
  WIDGET_LIBRARY_PRESETS,
  BASIC_VISUALIZATIONS,
  ADVANCED_VISUALIZATIONS,
} from '../widgetOptions';

// The reference "Basic / Advanced Visualization Type" pickers are icon buttons;
// the MUI icon component is resolved from each preset's `icon` key.
const VIZ_ICONS: Record<string, React.ComponentType<{ sx?: object }>> = {
  pie: PieChartIcon,
  donut: DonutLargeIcon,
  line: ShowChartIcon,
  bar: BarChartIcon,
  column: InsertChartIcon,
  area: AreaChartIcon,
  funnel: TrafficIcon,
  stackedBar: StackedBarChartIcon,
  stackedColumn: StackedBarChartIcon,
  candlestick: CandlestickChartIcon,
  combo: QueryStatsIcon,
  percent: PercentIcon,
  gauge: SpeedIcon,
  table: TableChartIcon,
};

// One "Filter N" row of the Filters accordion: field → operator → value(s).
// All three cells are the same searchable combo (type-ahead + dropdown), so
// they line up at the same height. There is no per-cell caption inside the
// row — the "Filter N" label above is the only caption, which keeps all three
// controls aligned. The value cell is single-select for the equal/not-equal
// operators and a searchable multi-select (chips) for "in / not in list".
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
  // The value picker is only meaningful when a field with a live option list
  // is chosen; unknown fields still save field + operator, values stay empty.
  const valueDisabled = !row.field || valueOptions.length === 0;
  const isMulti = row.operator === 'in' || row.operator === 'notIn';

  return (
    <Box>
      <div className={classes.filterRowLabel}>Filter {index + 1}</div>
      <div className={classes.filterRow}>
        <WidgetSearchableSelect
          value={row.field}
          options={FILTER_FIELD_OPTIONS}
          placeholder='Search field…'
          onChange={(v) => onRowChange({ field: v, values: [] })}
        />
        <WidgetSearchableSelect
          value={row.operator}
          options={FILTER_OPERATOR_OPTIONS}
          placeholder='Operator'
          onChange={(v) => onRowChange({ operator: v, values: [] })}
        />
        {isMulti ? (
          <WidgetSearchableMultiSelect
            value={row.values}
            options={valueOptions}
            placeholder='Select values…'
            disabled={valueDisabled}
            onChange={(values) => onRowChange({ values })}
          />
        ) : (
          <WidgetSearchableSelect
            value={row.values[0] ?? ''}
            options={valueOptions}
            placeholder='Select a value…'
            disabled={valueDisabled}
            onChange={(v) => onRowChange({ values: v ? [v] : [] })}
          />
        )}
      </div>
    </Box>
  );
};

interface WidgetSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (config: IWidgetConfig) => void;
  /** Existing dashboard widgets (for "Start with a copy of…"). */
  widgets?: IDashboardWidget[];
}

/**
 * The "+ Add Widget" dialog. Two steps over the shared ConfigFormDialog shell
 * (the same pattern the Configuration dialogs use):
 *
 *   Step 1 — "Add Widget": "What do you want to do?" (new / copy / library /
 *     "Show me…") with context pickers (Entity, Widget Type, …) and a Next.
 *   Step 2 — "Widget Settings": the six GenericAccordion sections (General /
 *     Data / Filters / Board / Options / Layout/Size) with Previous / Finish.
 *
 * Every option-list field is a searchable type-ahead combo. Live option lists
 * (Status / Priority / Client / Queue / Classification / Product) come from
 * configuration via useFilterFieldOptions; the static catalogs live in
 * widgetOptions.ts.
 */
export const WidgetSettingsDialog = ({
  open,
  onClose,
  onSave,
  widgets = [],
}: WidgetSettingsDialogProps) => {
  const { classes } = useStyles();
  const reqError = useFieldError();
  const { optionsForField } = useFilterFieldOptions();

  const [step, setStep] = React.useState<1 | 2>(1);
  const [config, setConfig] = React.useState<IWidgetConfig>(DEFAULT_WIDGET_CONFIG);
  const [nameTouched, setNameTouched] = React.useState(false);
  const [reportOnTouched, setReportOnTouched] = React.useState(false);
  const [libraryPreset, setLibraryPreset] = React.useState('');

  React.useEffect(() => {
    if (open) {
      setStep(1);
      setConfig(DEFAULT_WIDGET_CONFIG);
      setNameTouched(false);
      setReportOnTouched(false);
      setLibraryPreset('');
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

  // ── Step 1 behaviour ──────────────────────────────────────────────────────
  const startMode = config.startMode;

  // Switching "What do you want to do?" only changes the mode — the
  // context picker on the right then drives any preset application.
  const handleStartModeChange = (mode: string) => patch({ startMode: mode as IWidgetConfig['startMode'] });

  const handleCopyFromChange = (id: string) => {
    const src = widgets.find((w) => w.id === id);
    // Merge over the defaults so any config saved by an older version (missing
    // the new fields) still yields a fully-shaped IWidgetConfig.
    setConfig({
      ...DEFAULT_WIDGET_CONFIG,
      ...(src ? src.config : {}),
      startMode: 'copy',
      copyFrom: id,
      name: '',
    });
  };

  const handleLibraryChange = (value: string) => {
    setLibraryPreset(value);
    const preset = WIDGET_LIBRARY_PRESETS.find((p) => p.value === value);
    if (preset) {
      setConfig((c) => ({ ...c, ...preset.config, startMode: 'library', name: '' }));
    }
  };

  const handleShowMeChange = (value: string) => {
    const preset = SHOW_ME_PRESETS[value] ?? {};
    setConfig((c) => ({ ...c, showMe: value, ...preset }));
  };

  // Next is only gated when starting from a copy that has no source chosen.
  const canNext = startMode !== 'copy' || config.copyFrom !== '';

  const handleNext = () => {
    if (!canNext) return;
    setStep(2);
  };

  // ── Step 2 validation ─────────────────────────────────────────────────────
  const nameError = config.name.trim() ? undefined : reqError(nameTouched, 'required');
  const reportOnError = config.reportOn ? undefined : reqError(reportOnTouched, 'required');

  const handleFinish = () => {
    if (!config.name.trim()) {
      setNameTouched(true);
      return;
    }
    if (!config.reportOn) {
      setReportOnTouched(true);
      return;
    }
    onSave(config);
  };

  const entityLabel = ENTITY_OPTIONS.find((o) => o.value === config.entity)?.label ?? config.entity;

  const emptyFilter: IFilterRow = { field: '', operator: 'eq', values: [] };

  const renderVisualizationPicker = (
    title: string,
    presets: typeof BASIC_VISUALIZATIONS,
    value: string,
    onPick: (v: string) => void,
  ) => (
    <div className={classes.vizBox}>
      <span className={classes.vizBoxCaption}>{title}</span>
      <div className={classes.vizRow}>
        {presets.map((preset) => {
          const Icon = VIZ_ICONS[preset.icon];
          if (!Icon) return null;
          const selected = value === preset.value;
          return (
            <div
              key={preset.value}
              role='radio'
              aria-checked={selected}
              tabIndex={preset.disabled ? -1 : 0}
              className={`${classes.vizIcon} ${selected ? classes.vizIconSelected : ''} ${
                preset.disabled ? classes.vizIconDisabled : ''
              }`}
              style={selected ? { color: preset.color } : undefined}
              title={preset.label}
              onClick={() => !preset.disabled && onPick(preset.value)}
              onKeyDown={(e) => {
                if (!preset.disabled && (e.key === 'Enter' || e.key === ' ')) onPick(preset.value);
              }}
            >
              <Icon sx={{ fontSize: 26 }} />
            </div>
          );
        })}
      </div>
    </div>
  );

  const closeAction = (
    <IconButton
      onClick={onClose}
      sx={{ color: '#fff', '&:hover': { color: '#fff', backgroundColor: 'rgba(255,255,255,0.15)' } }}
      aria-label='Close'
    >
      <CloseIcon fontSize='small' />
    </IconButton>
  );

  // ── Step 1 ────────────────────────────────────────────────────────────────
  if (step === 1) {
    return (
      <ConfigFormDialog
        open={open}
        onClose={onClose}
        onSubmit={handleNext}
        isEdit={false}
        icon={<SettingsIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
        accent='#2563eb'
        title='Add Widget'
        subtitle='Start with a new widget, copy an existing one, or pick a preset'
        hideActions
        maxWidth='md'
        headerActions={closeAction}
      >
        <div className={classes.stepGrid}>
          {/* Left column: the "What do you want to do?" radios */}
          <div>
            <span className={classes.stepCaption}>What do you want to do?</span>
            <DSRadioGroup
              options={WIDGET_START_OPTIONS}
              value={startMode}
              onChange={(_: any, value: string) => handleStartModeChange(value)}
            />
          </div>

          {/* Right column: the mode's context-dependent pickers */}
          <div>
            {startMode === 'new' && (
              <div className={classes.sectionStack}>
                <WidgetSearchableSelect
                  label='Entity'
                  value={config.entity}
                  options={ENTITY_OPTIONS}
                  placeholder='Choose a record type…'
                  onChange={(v) => patch({ entity: v })}
                />
                <WidgetSearchableSelect
                  label='Widget Type'
                  value={config.widgetType}
                  options={WIDGET_TYPE_OPTIONS}
                  placeholder='Chart'
                  onChange={(v) => patch({ widgetType: v })}
                />
              </div>
            )}

            {startMode === 'copy' && (
              <div className={classes.sectionStack}>
                {widgets.length === 0 ? (
                  <div className={classes.fieldCaption}>
                    No existing widgets to copy yet — add one first.
                  </div>
                ) : (
                  <WidgetSearchableSelect
                    label='Copy from'
                    value={config.copyFrom}
                    options={widgets.map((w) => ({ value: w.id, label: w.title }))}
                    placeholder='Choose a widget to copy…'
                    onChange={handleCopyFromChange}
                  />
                )}
              </div>
            )}

            {startMode === 'library' && (
              <div className={classes.sectionStack}>
                <WidgetSearchableSelect
                  label='Choose a widget from the library'
                  value={libraryPreset}
                  options={WIDGET_LIBRARY_PRESETS.map((p) => ({ value: p.value, label: p.label }))}
                  placeholder='Pick a library widget…'
                  onChange={handleLibraryChange}
                />
              </div>
            )}

            {startMode === 'showMe' && (
              <div className={classes.sectionStack}>
                <WidgetSearchableSelect
                  label='What do you want to see?'
                  value={config.showMe}
                  options={SEE_ME_OPTIONS}
                  placeholder='Show me my total revenue billed last month'
                  onChange={handleShowMeChange}
                />
              </div>
            )}
          </div>
        </div>

        {/* Step 1 footer: Next → on the right (mirrors the reference) */}
        <div className={classes.stepFooter}>
          <div className={classes.stepFooterSpacer} />
          <DSButton
            variant='outlined'
            disabled={!canNext}
            onClick={handleNext}
            endIcon={<ArrowForwardIcon fontSize='small' />}
            label='Next'
            size='small'
          />
        </div>
      </ConfigFormDialog>
    );
  }

  // ── Step 2: the full settings form ────────────────────────────────────────
  return (
    <ConfigFormDialog
      open={open}
      onClose={onClose}
      onSubmit={handleFinish}
      isEdit={false}
      icon={<SettingsIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
      accent='#2563eb'
      title='Widget Settings'
      subtitle='Configure the new dashboard widget'
      hideActions
      maxWidth='md'
      headerActions={closeAction}
    >
      {/* ── General ──────────────────────────────────────────────────────── */}
      <GenericAccordion
        title='General'
        subtitle='Name, description and visualisation'
        icon={<SettingsIcon fontSize='small' />}
        accent='#2563eb'
      >
        <Box>
          <div className={classes.sectionStack}>
            <div className={classes.generalGrid}>
              <div>
                <DSTextField
                  fullWidth
                  label='Entity'
                  size='small'
                  disabled
                  value={entityLabel}
                  helperText='Set on the previous step'
                />
              </div>
              <div>
                <DSTextField
                  fullWidth
                  label='Widget Name/Label'
                  size='small'
                  required
                  value={config.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  onBlur={() => setNameTouched(true)}
                  placeholder='Report'
                  error={Boolean(nameError)}
                  helperText={nameError}
                />
              </div>
            </div>

            <div>
              <RichTextEditor
                value={parseRichText(config.description)}
                onChange={(value) => patch({ description: serializeRichText(value.segments) })}
                showFooterActions={false}
                title='Description'
              />
            </div>

            {renderVisualizationPicker(
              'Basic Visualization Type',
              BASIC_VISUALIZATIONS,
              config.basicViz,
              (v) => patch({ basicViz: v }),
            )}
            {renderVisualizationPicker(
              'Advanced Visualization Type',
              ADVANCED_VISUALIZATIONS,
              config.advancedViz,
              (v) => patch({ advancedViz: v }),
            )}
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
                <WidgetSearchableSelect
                  label='What do you want to report on?'
                  required
                  error={Boolean(reportOnError)}
                  helperText={reportOnError}
                  value={config.reportOn}
                  options={REPORT_ON_OPTIONS}
                  placeholder='Search metrics…'
                  onChange={(v) => {
                    setReportOnTouched(true);
                    patch({ reportOn: v });
                  }}
                />
              </div>
              <WidgetSearchableSelect
                label='How do you want to see it?'
                value={config.seeReportOn}
                options={SEE_OPTIONS}
                placeholder='Count'
                onChange={(v) => patch({ seeReportOn: v })}
              />
            </div>

            <div className={classes.twoColRow}>
              <WidgetSearchableSelect
                label='Also report on…'
                value={config.alsoReportOn}
                options={REPORT_ON_OPTIONS}
                placeholder='Optional second metric'
                onChange={(v) => patch({ alsoReportOn: v })}
              />
              <WidgetSearchableSelect
                label='How do you want to see it?'
                value={config.seeAlsoReportOn}
                options={SEE_OPTIONS}
                placeholder='— None —'
                onChange={(v) => patch({ seeAlsoReportOn: v })}
              />
            </div>

            <DSCheckbox
              label='Plot “Also report on.” data on separate axis'
              size='small'
              checked={config.plotSeparateAxis}
              onChange={(_: any, checked: boolean) => patch({ plotSeparateAxis: checked })}
            />

            <div className={classes.twoColRow}>
              <WidgetSearchableSelect
                label='Group Data By'
                required
                value={config.groupBy}
                options={GROUP_BY_OPTIONS}
                placeholder='Search fields…'
                onChange={(v) => patch({ groupBy: v })}
              />
              <WidgetSearchableSelect
                label='Secondary Grouping (Advanced Visualization Type)'
                value={config.secondaryGrouping}
                options={GROUP_BY_OPTIONS}
                placeholder='— No secondary grouping —'
                onChange={(v) => patch({ secondaryGrouping: v })}
              />
            </div>

            <DSCheckbox
              label='Include “None” group (for records where Grouping field(s) do not have a value)'
              size='small'
              checked={config.includeNoneGroup}
              onChange={(_: any, checked: boolean) => patch({ includeNoneGroup: checked })}
            />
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
        subtitle='Default board view'
        icon={<ViewColumnIcon fontSize='small' />}
        accent='#2563eb'
      >
        <Box>
          <div className={classes.sectionStack}>
            <div className={classes.twoColRow}>
              <WidgetSearchableSelect
                label='Default Board'
                value={config.board}
                options={BOARD_OPTIONS}
                placeholder='Search board layouts…'
                onChange={(v) => patch({ board: v })}
              />
              <div>
                <DSCheckbox
                  label='Open in Board View Automatically when the widget is clicked'
                  size='small'
                  checked={config.openBoardAutomatically}
                  onChange={(_: any, checked: boolean) =>
                    patch({ openBoardAutomatically: checked })
                  }
                />
              </div>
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
              <WidgetSearchableSelect
                label='Display'
                value={config.display}
                options={DISPLAY_OPTIONS}
                placeholder='Top 10'
                onChange={(v) => patch({ display: v })}
              />
              <WidgetSearchableSelect
                label='Sort By'
                value={config.sortBy}
                options={SORT_BY_OPTIONS}
                placeholder='Priority (descending)'
                onChange={(v) => patch({ sortBy: v })}
              />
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
                label='Show legend/header row'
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
        title='Layout/Size'
        subtitle='How wide the widget should be'
        icon={<CropLandscapeIcon fontSize='small' />}
        accent='#2563eb'
      >
        <Box>
          <div>
            <div className={classes.sizeGridHint}>
              Select the default size for this widget. On tabs using Advanced
              Layout, the selected size will be used as the starting size, but
              can be adjusted manually.
            </div>
            <span className={classes.searchableLabel}>
              Width (number of columns widget occupies)
            </span>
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
          </div>
        </Box>
      </GenericAccordion>

      {/* Step 2 footer: Previous (left) + Finish (right), mirroring the reference */}
      <div className={classes.stepFooter}>
        <DSButton
          variant='outlined'
          onClick={() => setStep(1)}
          startIcon={<ArrowBackIcon fontSize='small' />}
          label='Previous'
          size='small'
        />
        <div className={classes.stepFooterSpacer} />
        <DSButton
          variant='contained'
          onClick={handleFinish}
          label='Finish'
          size='small'
        />
      </div>
    </ConfigFormDialog>
  );
};
