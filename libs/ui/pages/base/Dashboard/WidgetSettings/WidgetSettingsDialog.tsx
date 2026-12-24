import React from 'react';
import { Box, IconButton, Tooltip } from '@mui/material';
import {
  Add as AddIcon,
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
  AttachMoney as AttachMoneyIcon,
  EventAvailable as EventAvailableIcon,
  Category as CategoryIcon,
  TrendingUp as TrendingUpIcon,
  EventBusy as EventBusyIcon,
  Star as StarIcon,
  Warning as WarningIcon,
  Schedule as ScheduleIcon,
  CheckCircle as CheckCircleIcon,
  CalendarMonth as CalendarMonthIcon,
  SentimentSatisfied as SentimentSatisfiedIcon,
  Flag as FlagIcon,
  Laptop as LaptopIcon,
  DeveloperBoard as DeveloperBoardIcon,
  ViewList as ViewListIcon,
  Person as PersonIcon,
  Thermostat as ThermostatIcon,
  LaptopWindows as LaptopWindowsIcon,
  Inventory2 as Inventory2Icon,
} from '@mui/icons-material';
import { ConfigFormDialog } from '@serviceops/configdialogs';
import { GenericAccordion } from '@serviceops/genericaccordion';
import {
  RichTextEditor,
  parseRichText,
  serializeRichText,
} from '../../Configuration/shared/RichTextEditor';
import {
  TextField as DSTextField,
  Checkbox as DSCheckbox,
  RadioGroup as DSRadioGroup,
  Button as DSButton,
} from '@serviceops/component';
import { useFieldError } from '@serviceops/hooks';
import { useFilterFieldOptions } from './useFilterFieldOptions';
import {
  WidgetSearchableSelect,
  WidgetSearchableMultiSelect,
  WidgetSearchableMultiField,
} from './WidgetSearchableSelect';
import { useStyles } from './WidgetSettings.styles';
import {
  IWidgetConfig,
  IDashboardWidget,
  DEFAULT_WIDGET_CONFIG,
  IFilterRow,
  REPORT_ON_OPTIONS,
  SEE_OPTIONS,
  GROUP_BY_OPTIONS,
  SECONDARY_GROUPING_OPTIONS,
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
  ENTITY_FILTER_FIELDS,
  isCountOnlyReportOn,
} from '../widgetOptions';
import { useSharedTicketTypes } from '@serviceops/pages/base/Configuration/hooks/useSharedTicketTypes';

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

// Icon map for the "Choose a widget from the widget library" and "Show me…"
// preset cards. Resolved from the preset's `icon` key.
const PRESET_ICONS: Record<string, React.ComponentType<{ sx?: object }>> = {
  attachMoney: AttachMoneyIcon,
  eventAvailable: EventAvailableIcon,
  category: CategoryIcon,
  trendingUp: TrendingUpIcon,
  eventBusy: EventBusyIcon,
  star: StarIcon,
  warning: WarningIcon,
  schedule: ScheduleIcon,
  checkCircle: CheckCircleIcon,
  calendarMonth: CalendarMonthIcon,
  sentimentSatisfied: SentimentSatisfiedIcon,
  flag: FlagIcon,
  laptop: LaptopIcon,
  developerBoard: DeveloperBoardIcon,
  speed: SpeedIcon,
  viewList: ViewListIcon,
  donutLarge: DonutLargeIcon,
  person: PersonIcon,
  thermostat: ThermostatIcon,
  queryStats: QueryStatsIcon,
  laptopWindows: LaptopWindowsIcon,
  inventory2: Inventory2Icon,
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
  onRemove,
  optionsForField,
  fieldOptions,
}: {
  index: number;
  row: IFilterRow;
  onRowChange: (patch: Partial<IFilterRow>) => void;
  onRemove?: () => void;
  optionsForField: (field: string) => { value: string; label: string }[];
  /** The field catalog of the selected entity (Filters show the entity's fields). */
  fieldOptions: { value: string; label: string }[];
}) => {
  const { classes } = useStyles();
  const valueOptions = optionsForField(row.field);
  // The value picker is only meaningful when a field with a live option list
  // is chosen; unknown fields still save field + operator, values stay empty.
  const valueDisabled = !row.field || valueOptions.length === 0;
  const isMulti = row.operator === 'in' || row.operator === 'notIn';

  return (
    <div className={classes.filterBox}>
      <span className={classes.filterBoxCaption}>Filter {index + 1}</span>
      {onRemove && (
        <Tooltip title='Remove filter' arrow>
          <span
            className={classes.filterBoxRemove}
            role='button'
            tabIndex={0}
            aria-label={`Remove filter ${index + 1}`}
            onClick={onRemove}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onRemove();
              }
            }}
          >
            <CloseIcon sx={{ fontSize: 16 }} />
          </span>
        </Tooltip>
      )}
      <div className={classes.filterRow}>
        <WidgetSearchableSelect
          value={row.field}
          options={fieldOptions}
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
    </div>
  );
};

interface WidgetSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (config: IWidgetConfig) => void;
  /** Existing dashboard widgets (for "Start with a copy of…"). */
  widgets?: IDashboardWidget[];
  /**
   * When present the dialog opens in "edit widget" mode: pre-filled with this
   * config and skipped straight to the step-2 settings form (the card's
   * 3-dot → Edit item). `onSave` is the same callback — the parent decides
   * create-vs-update.
   */
  initialConfig?: IWidgetConfig;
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
  initialConfig,
}: WidgetSettingsDialogProps) => {
  const { classes } = useStyles();
  const reqError = useFieldError();
  const { optionsForField } = useFilterFieldOptions();
  // Ticket types feed the "Ticket Type(s)" multi-picker (shown when the
  // entity is Tickets) — shared hook so the fetch is deduplicated app-wide.
  const { ticketTypes } = useSharedTicketTypes();

  const [step, setStep] = React.useState<1 | 2>(1);
  const [config, setConfig] = React.useState<IWidgetConfig>(DEFAULT_WIDGET_CONFIG);
  const [nameTouched, setNameTouched] = React.useState(false);
  const [reportOnTouched, setReportOnTouched] = React.useState(false);
  const [libraryPreset, setLibraryPreset] = React.useState('');

  React.useEffect(() => {
    if (open) {
      // Edit mode: open pre-filled with the widget's config, on the settings
      // step. New-widget mode: a blank config on step 1.
      setStep(initialConfig ? 2 : 1);
      setConfig(
        initialConfig ? { ...DEFAULT_WIDGET_CONFIG, ...initialConfig } : DEFAULT_WIDGET_CONFIG,
      );
      setNameTouched(false);
      setReportOnTouched(false);
      setLibraryPreset('');
    }
  }, [open, initialConfig]);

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

  // "+ Add filter" — append an empty row (Filter 1 is always present, so the
  // list starts at 1). Capped at MAX_FILTERS.
  const addFilter = React.useCallback(() => {
    setConfig((c) => {
      const filters = [...c.filters];
      if (filters.length >= MAX_FILTERS) return c;
      filters.push({ field: '', operator: 'eq', values: [] });
      return { ...c, filters };
    });
  }, []);

  // Remove a filter row. Filter 1 is the minimum, so the remove control is
  // hidden on the first row; removing any later row just drops it.
  const removeFilter = React.useCallback((index: number) => {
    setConfig((c) => {
      if (c.filters.length <= 1) return c;
      const filters = c.filters.filter((_, i) => i !== index);
      return { ...c, filters };
    });
  }, []);

  // ── Step 1 behaviour ──────────────────────────────────────────────────────
  const { startMode } = config;

  // Switching "What do you want to do?" only changes the mode — the
  // context picker on the right then drives any preset application.
  const handleStartModeChange = (mode: string) =>
    patch({ startMode: mode as IWidgetConfig['startMode'] });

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

  // Choosing a library widget applies its pre-filled config (name, description,
  // report-on, grouping, viz) so it opens in a ready "edit" state in step 2.
  const handleLibraryChange = (value: string) => {
    setLibraryPreset(value);
    const preset = WIDGET_LIBRARY_PRESETS.find((p) => p.value === value);
    if (preset) {
      setConfig((c) => ({ ...c, ...preset.config, startMode: 'library' }));
    }
  };

  // Choosing a "Show me…" quick start pre-fills name + description + report-on
  // + grouping + viz for that preset (the "pre-defined format in edit mode").
  const handleShowMeChange = (value: string) => {
    const preset = SHOW_ME_PRESETS[value];
    setConfig((c) => ({ ...c, showMe: value, ...preset?.config }));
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

  // "How do you want to see it?" is count-only when the chosen report metric is
  // itself a count (sum/average of a count is meaningless).
  const countOnly = isCountOnlyReportOn(config.reportOn);
  const seeOptions = countOnly ? SEE_OPTIONS.filter((o) => o.value === 'count') : SEE_OPTIONS;
  const countOnlyAlso = isCountOnlyReportOn(config.alsoReportOn);
  const seeAlsoOptions = countOnlyAlso
    ? SEE_OPTIONS.filter((o) => o.value === 'count')
    : SEE_OPTIONS;

  // The entity's ticket-type catalog, shaped for the searchable pickers
  // (multi-select in step 1 + the "Ticket Type" filter field).
  const ticketTypeOptions = ticketTypes.map((t) => ({ value: t.type, label: t.name }));

  // Filter fields offered by the selected entity (the Filters accordion's
  // field picker lists only the entity's fields). Unknown entities fall back
  // to the Tickets catalog — the only one with a live value backend today.
  const entityFilterFields = ENTITY_FILTER_FIELDS[config.entity] ?? ENTITY_FILTER_FIELDS.tickets;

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
              <Icon sx={{ fontSize: 30 }} />
            </div>
          );
        })}
      </div>
    </div>
  );

  // A scrollable list of selectable preset cards (icon + bold title + helper
  // text). Used by the "widget library" and "Show me…" modes in step 1.
  const renderPresetCardList = (
    cards: { value: string; label: string; icon: string; description: string }[],
    value: string,
    onPick: (v: string) => void,
  ) => (
    <div className={classes.presetCardList} role='radiogroup'>
      {cards.map((card) => {
        const Icon = PRESET_ICONS[card.icon] ?? SettingsIcon;
        const selected = value === card.value;
        return (
          <div
            key={card.value}
            role='radio'
            aria-checked={selected}
            tabIndex={0}
            className={`${classes.presetCard} ${selected ? classes.presetCardSelected : ''}`}
            onClick={() => onPick(card.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPick(card.value);
              }
            }}
          >
            <div className={classes.presetCardIcon}>
              <Icon sx={{ fontSize: 22 }} />
            </div>
            <div className={classes.presetCardBody}>
              <span className={classes.presetCardTitle}>{card.label}</span>
              {card.description && (
                <span className={classes.presetCardDesc}>{card.description}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const closeAction = (
    <IconButton
      onClick={onClose}
      sx={{
        color: '#fff',
        '&:hover': { color: '#fff', backgroundColor: 'rgba(255,255,255,0.15)' },
      }}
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
        title='Widget'
        // The shell auto-prefixes ("Add " + title) — newTitle pins the exact
        // header text so it reads "Add Widget", not "Add Add Widget".
        newTitle='Add Widget'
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
                  onChange={(v) => {
                    // Switching the entity invalidates the entity-scoped picks
                    // (ticket types + any filter fields). Reset the filters to
                    // fresh rows so a field that belonged to the previous
                    // entity can't linger in a row.
                    const blankFilters: IFilterRow[] = [{ field: '', operator: 'eq', values: [] }];
                    patch({ entity: v, ticketTypes: [], filters: blankFilters });
                  }}
                />
                {/* "Ticket type(s)" — only for the Tickets entity. A
                    multi-select so one or more types can be scoped; the
                    widget's data is limited to the chosen types. */}
                {config.entity === 'tickets' && (
                  <WidgetSearchableMultiField
                    label='Ticket type(s)'
                    value={config.ticketTypes}
                    options={ticketTypeOptions}
                    placeholder='All ticket types (select to narrow)'
                    onChange={(v) => patch({ ticketTypes: v })}
                  />
                )}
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

            {startMode === 'library' &&
              renderPresetCardList(
                WIDGET_LIBRARY_PRESETS.map((p) => ({
                  value: p.value,
                  label: p.label,
                  icon: p.icon,
                  description: p.description,
                })),
                libraryPreset,
                handleLibraryChange,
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
      // The shell prefixes titles ("Add " / "Edit " + title) unless the exact
      // text is pinned via newTitle/editTitle. Editing opens the settings step
      // with "Edit Widget"; a fresh settings-only open (library/show-me flow)
      // keeps "Widget Settings".
      isEdit={Boolean(initialConfig)}
      icon={<SettingsIcon sx={{ color: '#fff', fontSize: '1.1rem' }} />}
      accent='#2563eb'
      title='Widget'
      newTitle='Widget Settings'
      editTitle='Edit Widget'
      subtitle={
        initialConfig ? 'Update the dashboard widget' : 'Configure the new dashboard widget'
      }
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
              <div className={classes.charCount}>{config.description.length}/500</div>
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
                    // Picking a count-only metric narrows "how do you want to
                    // see it?" to Count — clamp a stale Sum/Average/etc pick so
                    // it never points at an option that's no longer offered.
                    const clampedSee =
                      isCountOnlyReportOn(v) && config.seeReportOn !== 'count'
                        ? 'count'
                        : config.seeReportOn;
                    patch({ reportOn: v, seeReportOn: clampedSee });
                  }}
                />
              </div>
              <WidgetSearchableSelect
                label='How do you want to see it?'
                value={config.seeReportOn}
                options={seeOptions}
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
                onChange={(v) => {
                  const clampedSee =
                    isCountOnlyReportOn(v) && config.seeAlsoReportOn !== 'count'
                      ? 'count'
                      : config.seeAlsoReportOn;
                  patch({ alsoReportOn: v, seeAlsoReportOn: clampedSee });
                }}
              />
              <WidgetSearchableSelect
                label='How do you want to see it?'
                value={config.seeAlsoReportOn}
                options={seeAlsoOptions}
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
                options={SECONDARY_GROUPING_OPTIONS}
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
        subtitle='Field / operator / value rules (Filter 1 always shown)'
        icon={<FilterListIcon fontSize='small' />}
        accent='#2563eb'
      >
        <Box>
          {/* "+ Add filter" — top-right, above the filter boxes (reference).
              Filter 1 is always present; the button appends more up to MAX. */}
          {(config.filters.length ? config.filters.length : 1) < MAX_FILTERS && (
            <div className={classes.addFilterRow}>
              <DSButton
                variant='outlined'
                size='small'
                startIcon={<AddIcon />}
                label='Add filter'
                onClick={addFilter}
              />
            </div>
          )}
          <div className={classes.filterList}>
            {(config.filters.length ? config.filters : [emptyFilter]).map((filter, i) => (
              <FilterRow
                key={i}
                index={i}
                row={filter}
                onRemove={i > 0 ? () => removeFilter(i) : undefined}
                onRowChange={(p) => updateFilter(i, p)}
                optionsForField={optionsForField}
                fieldOptions={entityFilterFields}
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
            <div style={{ width: '50%' }}>
              <WidgetSearchableSelect
                label='Default Board'
                value={config.board}
                options={BOARD_OPTIONS}
                placeholder='Search board layouts…'
                onChange={(v) => patch({ board: v })}
              />
            </div>
            <DSCheckbox
              label='Open in Board View Automatically when the widget is clicked'
              size='small'
              checked={config.openBoardAutomatically}
              onChange={(_: any, checked: boolean) => patch({ openBoardAutomatically: checked })}
            />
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
              Select the default size for this widget. On tabs using Advanced Layout, the selected
              size will be used as the starting size, but can be adjusted manually.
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
        <DSButton variant='contained' onClick={handleFinish} label='Submit' size='small' />
      </div>
    </ConfigFormDialog>
  );
};
