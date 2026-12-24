/**
 * Option lists + types for the "+ Add Widget" wizard (Add Widget → Widget
 * Settings). The field / group-by / board / display lists mirror the target
 * product's widget-creation screens. Value pickers for Status / Priority /
 * Client / Queue / Classification / Product pull live options from
 * useTicketConfig / useSharedClients instead (see useFilterFieldOptions).
 */

export interface IWidgetOption {
  value: string;
  label: string;
}

/**
 * "What do you want to report on?" + "Also report on…" — the full metric
 * catalog from the Add Widget reference (searchable type-ahead list,
 * alphabetical).
 */
export const REPORT_ON_OPTIONS: IWidgetOption[] = [
  { value: 'associatedIncidentTickets', label: 'Associated Incident Tickets' },
  { value: 'countNonRecurring', label: 'Count (of Non-recurring Tickets)' },
  { value: 'countRecurring', label: 'Count (of Recurring Tickets)' },
  { value: 'count', label: 'Count (of Tickets)' },
  { value: 'completedTicketCountLast7Days', label: 'Completed Ticket Count (Last 7 Days)' },
  { value: 'createdTicketCountLast7Days', label: 'Created Ticket Count (Last 7 Days)' },
  { value: 'estimatedHours', label: 'Estimated Hours' },
  { value: 'firstResponseHours', label: 'First Response Hours' },
  { value: 'hoursBilled', label: 'Hours Billed' },
  { value: 'hoursToBeScheduled', label: 'Hours to be Scheduled' },
  {
    value: 'installedProductOffsiteSpace',
    label: 'Installed Product Offsite Space Used (GB) (Datto BCDR)',
  },
  {
    value: 'installedProductProtectedSpace',
    label: 'Installed Product Protected Space (GB) (Datto BCDR)',
  },
  { value: 'installedProductUsedSpace', label: 'Installed Product Used Space (GB) (Datto BCDR)' },
  { value: 'installedProductMissingPatch', label: 'Installed Product: Missing Patch Count' },
  { value: 'reopened', label: 'Re-opened' },
  { value: 'resolutionElapsedBusinessHours', label: 'Resolution Elapsed Business Hours' },
  { value: 'resolutionPlanHours', label: 'Resolution Plan Hours' },
  { value: 'resolvedHours', label: 'Resolved Hours' },
  { value: 'slaPausedNextEvent', label: 'SLA Paused - Next SLA Event (Hours)' },
  { value: 'surveyScore', label: 'Survey Score' },
  { value: 'unassignedNonRecurring', label: 'Unassigned Non-Recurring Ticket Count' },
  { value: 'unassignedRecurring', label: 'Unassigned Recurring Ticket Count' },
];

/** "How do you want to see it?" — the aggregation applied to the reported metric. */
export const SEE_OPTIONS: IWidgetOption[] = [
  { value: 'count', label: 'Count' },
  { value: 'sum', label: 'Sum' },
  { value: 'average', label: 'Average' },
  { value: 'max', label: 'Maximum' },
  { value: 'min', label: 'Minimum' },
];

/**
 * Report-on metrics that are inherently *counts* — for these, "How do you want
 * to see it?" offers only "Count" (summing/averaging a count is meaningless).
 * The wizard restricts the see-options list when one of these is selected.
 */
export const COUNT_ONLY_REPORT_ONS: string[] = [
  'count',
  'countRecurring',
  'countNonRecurring',
  'createdTicketCountLast7Days',
  'completedTicketCountLast7Days',
  'unassignedRecurring',
  'unassignedNonRecurring',
  'reopened',
];

export const isCountOnlyReportOn = (value: string): boolean =>
  Boolean(value) && COUNT_ONLY_REPORT_ONS.includes(value);

/** "What do you want to do?" radio options (wizard step 1). */
export const WIDGET_START_OPTIONS: IWidgetOption[] = [
  { value: 'new', label: 'Start with a new widget' },
  { value: 'copy', label: 'Start with a copy of one of your existing widgets' },
  { value: 'library', label: 'Choose a widget from the widget library' },
  { value: 'showMe', label: 'Show me…' },
];

/**
 * "Entity" options (record type the widget reports on; step 1). The wizard
 * currently reports on Tickets only — the rest of the catalog is re-enabled
 * per record type as support is added (filter fields, metrics, …).
 */
export const ENTITY_OPTIONS: IWidgetOption[] = [{ value: 'tickets', label: 'Tickets' }];

/** "Widget Type" options (step 1). */
export const WIDGET_TYPE_OPTIONS: IWidgetOption[] = [
  { value: 'chart', label: 'Chart' },
  { value: 'report', label: 'Report' },
  { value: 'form', label: 'Form' },
  { value: 'list', label: 'List' },
];

/**
 * "What do you want to see?" natural-language quick starts (step 1, "Show me…").
 * Rendered as a single searchable dropdown in step 1; the selected value pre-fills
 * a widget preset (see SHOW_ME_PRESETS) for the "pre-defined format in edit mode".
 */
export interface IShowMeOption extends IWidgetOption {}

export const SEE_ME_OPTIONS: IShowMeOption[] = [
  { value: 'revenueLastMonth', label: 'Show me my total revenue billed last month' },
  {
    value: 'pendingRevenue6Months',
    label: 'Show me my forecasted pending revenue for the next 6 months',
  },
  { value: 'contractsExpiringSoon', label: 'Show me contracts expiring soon' },
  {
    value: 'assetsWithoutContract',
    label: 'Show me assets not associated with a Contract/Service',
  },
  {
    value: 'subscriptionsExpiringByCustomer',
    label: 'Show me my subscriptions expiring within a set number of days, by type of customer',
  },
  {
    value: 'sweetsActionItem',
    label: 'Show me tickets in a sweets Action item (Customer Note Added, Escalated, etc.)',
  },
  { value: 'unassignedTickets', label: 'Show me unassigned tickets' },
  {
    value: 'slaBreaching',
    label: 'Show me tickets close to breaching SLA or that have breached SLA',
  },
  {
    value: 'openTicketsByPriority',
    label: 'Show me open tickets by priority including Due Date and Ticket Age',
  },
  { value: 'slaAvgDuration', label: 'Show me the average-duration of completed tickets by SLA' },
  {
    value: 'ticketsCreatedClosedRange',
    label: 'Show me tickets created and closed in a specific date range',
  },
  { value: 'ticketsInspected', label: 'Show me tickets that have been inspected' },
  { value: 'activeProjects', label: 'Show me all currently active projects' },
  { value: 'calendarEvents', label: 'Show me my upcoming calendar events' },
  { value: 'projectTaskBoard', label: 'Show me my project task board schedule or running view' },
  {
    value: 'customerFeeling',
    label: 'Show me how my customers feel about their interactions with our company',
  },
  {
    value: 'thermometerRatings',
    label:
      'Show me tickets with negative, neutral, and positive service thermometer ratings over the last 30 days',
  },
  { value: 'hoursWorkedOrTimeOff', label: 'Show me hours worked by employee or time off taken' },
  {
    value: 'pipelineByPriority',
    label:
      'Show me active opportunities in my sales pipeline for a specific date range based on Priority Closed Date',
  },
];

/**
 * Sensible config pre-fills for each "Show me…" quick start. Choosing one in
 * step 1 applies this config (name, description, report-on, grouping, viz) so
 * the widget opens in a sensible "pre-defined" state in step 2.
 */
export interface IShowMePreset {
  config: Partial<IWidgetConfig>;
}

export const SHOW_ME_PRESETS: Record<string, IShowMePreset> = {
  revenueLastMonth: {
    config: {
      name: 'Total Revenue Billed (Last Month)',
      description: 'Total revenue billed last month',
      reportOn: 'hoursBilled',
      seeReportOn: 'sum',
      groupBy: 'client',
      display: 'top10',
    },
  },
  pendingRevenue6Months: {
    config: {
      name: 'Forecasted Pending Revenue (Next 6 Months)',
      description: 'Forecasted pending revenue for the next 6 months',
      reportOn: 'hoursToBeScheduled',
      seeReportOn: 'sum',
      groupBy: 'month',
      display: 'all',
    },
  },
  contractsExpiringSoon: {
    config: {
      name: 'Contracts Expiring Soon',
      description: 'Assets with a contract expiry date that are not set to renew',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'client',
      display: 'top10',
    },
  },
  assetsWithoutContract: {
    config: {
      name: 'Assets Without a Contract/Service',
      description: 'Assets not associated with a Contract/Service',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'client',
      display: 'top10',
    },
  },
  subscriptionsExpiringByCustomer: {
    config: {
      name: 'Subscriptions Expiring by Customer',
      description: 'My subscriptions expiring within a set number of days, by type of customer',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'clientType',
      display: 'top10',
    },
  },
  sweetsActionItem: {
    config: {
      name: 'Sweets Action Item',
      description: 'Tickets in a sweets Action item (Customer Note Added, Escalated, etc.)',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'status',
      display: 'top10',
    },
  },
  unassignedTickets: {
    config: {
      name: 'Unassigned Tickets',
      description: 'Unassigned tickets',
      reportOn: 'unassignedRecurring',
      seeReportOn: 'count',
      groupBy: 'priority',
      display: 'top5',
    },
  },
  slaBreaching: {
    config: {
      name: 'Tickets at Risk of Breaching SLA',
      description: 'Tickets close to breaching SLA or that have already breached SLA',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'priority',
      display: 'top10',
    },
  },
  openTicketsByPriority: {
    config: {
      name: 'Open Tickets by Priority',
      description: 'Open tickets by priority, including Due Date and Ticket Age',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'priority',
      secondaryGrouping: 'dueDate',
      display: 'top10',
    },
  },
  slaAvgDuration: {
    config: {
      name: 'Avg Duration of Completed Tickets by SLA',
      description: 'The average number of hours worked on completed tickets resolved by SLA',
      reportOn: 'resolvedHours',
      seeReportOn: 'average',
      groupBy: 'slaPausedNextEvent',
      display: 'top10',
    },
  },
  ticketsCreatedClosedRange: {
    config: {
      name: 'Tickets Created vs. Completed (Last 7 Days)',
      description:
        'Are you completing more tickets than you are creating? This widget shows the total number of tickets that were created vs. completed over the last 7 days.',
      reportOn: 'createdTicketCountLast7Days',
      alsoReportOn: 'completedTicketCountLast7Days',
      seeReportOn: 'count',
      seeAlsoReportOn: 'count',
      plotSeparateAxis: false,
      groupBy: 'day',
      secondaryGrouping: '',
      display: 'all',
    },
  },
  ticketsInspected: {
    config: {
      name: 'Tickets Inspected',
      description: 'Tickets that have been inspected',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'status',
      display: 'all',
    },
  },
  activeProjects: {
    config: {
      name: 'Currently Active Projects',
      description: 'All currently active projects',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'status',
      display: 'all',
    },
  },
  calendarEvents: {
    config: {
      name: 'Upcoming Calendar Events',
      description: 'My upcoming calendar events',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'dueDate',
      display: 'all',
    },
  },
  projectTaskBoard: {
    config: {
      name: 'My Project Task Board',
      description: 'My project task board, in schedule or running view',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'status',
      display: 'all',
    },
  },
  customerFeeling: {
    config: {
      name: 'Customer Interaction Ratings',
      description: 'How my customers feel about their interactions with our company',
      reportOn: 'surveyScore',
      seeReportOn: 'average',
      groupBy: 'client',
      display: 'top10',
    },
  },
  thermometerRatings: {
    config: {
      name: 'Service Thermometer Ratings (Last 30 Days)',
      description:
        'Tickets with negative, neutral, and positive service thermometer ratings over the last 30 days',
      reportOn: 'surveyScore',
      seeReportOn: 'average',
      groupBy: 'month',
      display: 'top10',
      advancedViz: 'percent',
    },
  },
  hoursWorkedOrTimeOff: {
    config: {
      name: 'Hours Worked / Time Off by Employee',
      description: 'Hours worked by employee or time off taken',
      reportOn: 'hoursBilled',
      seeReportOn: 'sum',
      groupBy: 'primaryResource',
      display: 'top10',
    },
  },
  pipelineByPriority: {
    config: {
      name: 'Active Pipeline Opportunities by Priority',
      description:
        'Active opportunities in my sales pipeline for a specific date range, by priority',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'priority',
      display: 'top10',
    },
  },
};

/** Widget-library presets ("Choose a widget from the widget library"). */
export interface IWidgetLibraryPreset {
  value: string;
  label: string;
  /** MUI icon key shown on the left of the library card. */
  icon: string;
  /** Card helper text shown under the title. */
  description: string;
  /** Config a widget created from this preset starts with. */
  config: Partial<IWidgetConfig>;
}

export const WIDGET_LIBRARY_PRESETS: IWidgetLibraryPreset[] = [
  {
    value: 'all-alerts-by-device',
    label: 'All Alerts by Device Type (Last 90 Days)',
    icon: 'laptop',
    description: 'Which device types are the most problematic? RMM alert tickets by device type.',
    config: {
      name: 'All Alerts by Device Type (Last 90 Days)',
      description: 'Which device types are the most problematic? RMM alert tickets by device type.',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'createDateMonth',
      secondaryGrouping: 'installedProductDeviceType',
      display: 'all',
      basicViz: 'column',
    },
  },
  {
    value: 'all-alerts-by-manufacturer',
    label: 'All Alerts by Manufacturer (Last 90 Days)',
    icon: 'developerBoard',
    description:
      'Which manufacturers’ devices are the most problematic? RMM alert tickets by manufacturer.',
    config: {
      name: 'All Alerts by Manufacturer (Last 90 Days)',
      description:
        'Which manufacturers’ devices are the most problematic? RMM alert tickets by manufacturer.',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'product',
      display: 'top10',
      basicViz: 'donut',
    },
  },
  {
    value: 'avg-duration-by-sla',
    label: 'Average Duration of Completed Tickets by SLA',
    icon: 'speed',
    description:
      'The average hours worked on completed tickets resolved within the defined SLA window.',
    config: {
      name: 'Average Duration of Completed Tickets by SLA',
      description:
        'The average hours worked on completed tickets resolved within the defined SLA window.',
      reportOn: 'resolvedHours',
      seeReportOn: 'average',
      groupBy: 'slaPausedNextEvent',
      display: 'top10',
      basicViz: 'column',
    },
  },
  {
    value: 'avg-hours-by-month',
    label: 'Avg Hours Worked per Completed Ticket (by Month)',
    icon: 'calendarMonth',
    description:
      'Are service completions trending faster? Average hours worked per completed ticket by month.',
    config: {
      name: 'Avg Hours Worked per Completed Ticket (by Month)',
      description:
        'Are service completions trending faster? Average hours worked per completed ticket by month.',
      reportOn: 'hoursBilled',
      seeReportOn: 'average',
      groupBy: 'dueDate',
      display: 'all',
      basicViz: 'line',
    },
  },
  {
    value: 'avg-hours-by-queue',
    label: 'Avg Hours Worked per Completed Ticket (by Queue)',
    icon: 'viewList',
    description:
      'Which queues contain the most time-consuming tickets? Average hours worked per queue.',
    config: {
      name: 'Avg Hours Worked per Completed Ticket (by Queue)',
      description:
        'Which queues contain the most time-consuming tickets? Average hours worked per queue.',
      reportOn: 'hoursBilled',
      seeReportOn: 'average',
      groupBy: 'queue',
      display: 'top10',
      basicViz: 'bar',
    },
  },
  {
    value: 'backup-tickets-30d',
    label: 'Backup Tickets in the Last 30 Days by Organization',
    icon: 'donutLarge',
    description:
      'How many Datto tickets related to backup have been created recently? RMM alert tickets by organization.',
    config: {
      name: 'Backup Tickets in the Last 30 Days by Organization',
      description:
        'How many Datto tickets related to backup have been created recently? RMM alert tickets by organization.',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'client',
      display: 'top10',
      basicViz: 'pie',
    },
  },
  {
    value: 'completed-by-resource',
    label: 'Completed Tickets by Resource (Last 10 Days)',
    icon: 'person',
    description: 'Which resources have been completing the most tickets over the last 10 days.',
    config: {
      name: 'Completed Tickets by Resource (Last 10 Days)',
      description: 'Which resources have been completing the most tickets over the last 10 days.',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'primaryResource',
      display: 'top5',
      basicViz: 'column',
    },
  },
  {
    value: 'thermometer-rating',
    label: 'Count of Tickets with Service Thermometer Rating',
    icon: 'thermostat',
    description:
      'Gauge showing count of tickets with negative, neutral and positive ratings over the last 30 days.',
    config: {
      name: 'Count of Tickets with Service Thermometer Rating',
      description:
        'Gauge showing count of tickets with negative, neutral and positive ratings over the last 30 days.',
      reportOn: 'surveyScore',
      seeReportOn: 'average',
      groupBy: 'status',
      display: 'top10',
      advancedViz: 'percent',
    },
  },
  {
    value: 'created-vs-completed',
    label: 'Created vs Completed Alerts (Last 7 Days)',
    icon: 'queryStats',
    description:
      'A look at the number of RMM alert tickets created vs. completed over the last 7 days.',
    config: {
      name: 'Created vs Completed Alerts (Last 7 Days)',
      description:
        'A look at the number of RMM alert tickets created vs. completed over the last 7 days.',
      reportOn: 'count',
      alsoReportOn: 'resolutionPlanHours',
      seeReportOn: 'count',
      seeAlsoReportOn: 'count',
      groupBy: 'ageInDays',
      display: 'all',
      advancedViz: 'combo',
    },
  },
  {
    value: 'datto-alerts-by-os',
    label: 'Datto Alerts By Device OS Version',
    icon: 'laptopWindows',
    description:
      'Which Datto alerts are open and what are the OS versions of the associated devices.',
    config: {
      name: 'Datto Alerts By Device OS Version',
      description:
        'Which Datto alerts are open and what are the OS versions of the associated devices.',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'product',
      display: 'top10',
      basicViz: 'bar',
    },
  },
  {
    value: 'datto-alerts-by-priority',
    label: 'Datto Alerts by Priority',
    icon: 'flag',
    description:
      'How urgent are your open alert tickets? Distribution of open Datto alert tickets by priority.',
    config: {
      name: 'Datto Alerts by Priority',
      description:
        'How urgent are your open alert tickets? Distribution of open Datto alert tickets by priority.',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'priority',
      display: 'top5',
      basicViz: 'funnel',
    },
  },
  {
    value: 'datto-alerts-by-product',
    label: 'Datto Alerts by Product',
    icon: 'inventory2',
    description: 'What products have been generating Datto alerts and how many alerts by product.',
    config: {
      name: 'Datto Alerts by Product',
      description:
        'What products have been generating Datto alerts and how many alerts by product.',
      reportOn: 'count',
      seeReportOn: 'count',
      groupBy: 'product',
      display: 'top10',
      basicViz: 'stackedBar',
    },
  },
];

/**
 * Basic / Advanced Visualization Type presets (icon picker in the General
 * section). `icon` is a key into the MUI icon map in the dialog; `color` is
 * the accent used when the preset is selected.
 */
export interface IVisualizationPreset {
  value: string;
  label: string;
  icon: string;
  color: string;
  /** Not yet available — rendered greyed-out (the reference shows a disabled 7th icon). */
  disabled?: boolean;
}

export const BASIC_VISUALIZATIONS: IVisualizationPreset[] = [
  { value: 'pie', label: 'Pie', icon: 'pie', color: '#2563eb' },
  { value: 'donut', label: 'Donut', icon: 'donut', color: '#3b82f6' },
  { value: 'line', label: 'Line', icon: 'line', color: '#0ea5e9' },
  { value: 'bar', label: 'Bar', icon: 'bar', color: '#f59e0b' },
  { value: 'column', label: 'Column', icon: 'column', color: '#22c55e' },
  { value: 'area', label: 'Area', icon: 'area', color: '#ef4444' },
  { value: 'funnel', label: 'Funnel', icon: 'funnel', color: '#7c3aed' },
];

export const ADVANCED_VISUALIZATIONS: IVisualizationPreset[] = [
  { value: 'stackedBar', label: 'Stacked Bar', icon: 'stackedBar', color: '#2563eb' },
  { value: 'stackedColumn', label: 'Stacked Column', icon: 'stackedColumn', color: '#0ea5e9' },
  { value: 'candlestick', label: 'Candlestick', icon: 'candlestick', color: '#f59e0b' },
  { value: 'combo', label: 'Combo', icon: 'combo', color: '#22c55e' },
  { value: 'percent', label: 'Percent', icon: 'percent', color: '#ef4444' },
  { value: 'gauge', label: 'Gauge', icon: 'gauge', color: '#7c3aed' },
  { value: 'table', label: 'Table', icon: 'table', color: '#64748b', disabled: true },
];

/** "Group Data By" / "Secondary Grouping" — the ticket-field dropdown list. */
export const GROUP_BY_OPTIONS: IWidgetOption[] = [
  { value: 'accountManager', label: 'Account Manager' },
  { value: 'ageInDays', label: 'Age (in days)' },
  { value: 'assignedToCoManaging', label: 'Assigned to Co-Managing' },
  { value: 'associatedIncidentTickets', label: 'Associated Incident Tickets' },
  { value: 'changeRequestApprovalStatus', label: 'Change Request Approval Status' },
  { value: 'classification', label: 'Classification' },
  { value: 'client', label: 'Client' },
  { value: 'clientCategory', label: 'Client Category' },
  { value: 'clientPortalRequestType', label: 'Client Portal Request Type' },
  { value: 'clientType', label: 'Client Type' },
  { value: 'createDateMonth', label: 'Create Date Month' },
  { value: 'createDateYear', label: 'Create Date Year' },
  { value: 'completedDateMonth', label: 'Completed Date Month' },
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'quarter', label: 'Quarter' },
  { value: 'year', label: 'Year' },
  { value: 'queue', label: 'Queue' },
  { value: 'status', label: 'Status' },
  { value: 'priority', label: 'Priority' },
  { value: 'primaryResource', label: 'Primary Resource' },
  { value: 'dueDate', label: 'Due Date' },
  { value: 'product', label: 'Product' },
];

/** "Secondary Grouping (Advanced Visualization Type)" — a secondary,
 *  device/product-aware grouping list, separate from the primary Group By. */
export const SECONDARY_GROUPING_OPTIONS: IWidgetOption[] = [
  { value: 'installedProductDeviceType', label: 'Installed Product Device Type' },
  { value: 'installedProductManufacturer', label: 'Installed Product Manufacturer' },
  { value: 'installedProductOs', label: 'Installed Product OS' },
  { value: 'installedProductVersion', label: 'Installed Product Version' },
  { value: 'deviceType', label: 'Device Type' },
  { value: 'manufacturer', label: 'Manufacturer' },
  { value: 'os', label: 'Operating System' },
  { value: 'product', label: 'Product' },
  { value: 'classification', label: 'Classification' },
  { value: 'queue', label: 'Queue' },
  { value: 'status', label: 'Status' },
  { value: 'priority', label: 'Priority' },
];

/** Filter row: field → operator → value(s) — the Tickets catalog. */
export const FILTER_FIELD_OPTIONS: IWidgetOption[] = [
  { value: 'status', label: 'Status' },
  { value: 'queue', label: 'Queue' },
  { value: 'client', label: 'Client' },
  { value: 'priority', label: 'Priority' },
  { value: 'classification', label: 'Classification' },
  { value: 'product', label: 'Product' },
  { value: 'ticketType', label: 'Ticket Type' },
];

/**
 * Filter fields available per entity. The wizard's "Entity" pick narrows the
 * Filters accordion's field list to the selected entity's fields — the
 * unknown-entity fallback is the Tickets catalog (the only entity with a
 * live filter-value backend today).
 */
export const ENTITY_FILTER_FIELDS: Record<string, IWidgetOption[]> = {
  tickets: FILTER_FIELD_OPTIONS,
};

export const FILTER_OPERATOR_OPTIONS: IWidgetOption[] = [
  { value: 'eq', label: 'Equal to' },
  { value: 'neq', label: 'Not Equal to' },
  { value: 'in', label: 'In list' },
  { value: 'notIn', label: 'Not in list' },
];

export const MAX_FILTERS = 10;

export interface IFilterRow {
  field: string;
  operator: string;
  values: string[];
}

/** "Default Board" options (Board section) */
export const BOARD_OPTIONS: IWidgetOption[] = [
  { value: 'byPrimaryResource', label: 'By Primary Resource' },
  { value: 'byStatusAndPrimaryResource', label: 'By Status and Primary Resource' },
  { value: 'byPriorityAndPrimaryResource', label: 'By Priority and Primary Resource' },
  { value: 'byDueDateAndPrimaryResource', label: 'By Due Date and Primary Resource' },
];

/** "Display" options (Options section) */
export const DISPLAY_OPTIONS: IWidgetOption[] = [
  { value: 'top10', label: 'Top 10' },
  { value: 'top5', label: 'Top 5' },
  { value: 'top20', label: 'Top 20' },
  { value: 'all', label: 'All' },
];

/** "Sort By" options */
export const SORT_BY_OPTIONS: IWidgetOption[] = [
  { value: 'priorityDesc', label: 'Priority (descending)' },
  { value: 'priorityAsc', label: 'Priority (ascending)' },
  { value: 'dueDateNearest', label: 'Due Date (nearest)' },
  { value: 'dueDateOldest', label: 'Due Date (oldest)' },
  { value: 'createdNewest', label: 'Created (newest)' },
  { value: 'createdOldest', label: 'Created (oldest)' },
];

/** Layout/Size — how many dashboard columns the widget occupies (1–4). */
export const SIZE_OPTIONS: IWidgetOption[] = [
  { value: '1', label: '1 of 4 columns' },
  { value: '2', label: '2 of 4 columns' },
  { value: '3', label: '3 of 4 columns' },
  { value: '4', label: '4 of 4 columns' },
];

export interface IWidgetConfig {
  name: string;
  /** Step 1 ("Add Widget"): which option under "What do you want to do?" */
  startMode: 'new' | 'copy' | 'library' | 'showMe';
  /** Id of the existing widget a "Start with a copy…" choice was based on. */
  copyFrom: string;
  /** Step 1 "Entity" pick (record type the widget reports on). */
  entity: string;
  /** Step 1 "Widget Type" pick. */
  widgetType: string;
  /** Step 1 "Show me…" pick (only when startMode === 'showMe'). */
  showMe: string;
  /** Free-text description (General section, max 500 chars). */
  description: string;
  /**
   * Selected ticket types (Ticket Type(s) picker, shown when Entity =
   * Tickets). The widget's data is scoped to these types; empty = all types.
   */
  ticketTypes: string[];
  /** Selected Basic / Advanced Visualization Type preset value ('' = none). */
  basicViz: string;
  advancedViz: string;
  reportOn: string;
  seeReportOn: string;
  alsoReportOn: string;
  seeAlsoReportOn: string;
  plotSeparateAxis: boolean;
  groupBy: string;
  secondaryGrouping: string;
  /** Data: “Include ‘None’ group (for records where Grouping field(s) do not have a value)”. */
  includeNoneGroup: boolean;
  filters: IFilterRow[];
  board: string;
  openBoardAutomatically: boolean;
  sortBy: string;
  display: string;
  showRemainingAsOther: boolean;
  showAxisLabels: boolean;
  showLegend: boolean;
  showTrendline: boolean;
  showTotals: boolean;
  /** 1–4 dashboard columns occupied (Layout/Size). */
  size: number;
}

export const DEFAULT_WIDGET_CONFIG: IWidgetConfig = {
  name: '',
  startMode: 'new',
  copyFrom: '',
  entity: 'tickets',
  widgetType: 'chart',
  showMe: '',
  description: '',
  ticketTypes: [],
  basicViz: '',
  advancedViz: '',
  reportOn: '',
  seeReportOn: 'count',
  alsoReportOn: '',
  seeAlsoReportOn: '',
  plotSeparateAxis: false,
  groupBy: '',
  secondaryGrouping: '',
  includeNoneGroup: false,
  // Start with a single empty filter row so "Filter 1" is always visible; the
  // "+ Add filter" button appends more (up to MAX_FILTERS).
  filters: [{ field: '', operator: 'eq', values: [] }],
  board: '',
  openBoardAutomatically: false,
  sortBy: 'priorityDesc',
  display: 'top10',
  showRemainingAsOther: true,
  showAxisLabels: false,
  showLegend: true,
  showTrendline: false,
  showTotals: true,
  size: 2,
};

/** A widget as stored on the dashboard (client-side for now). */
export interface IDashboardWidget {
  id: string;
  title: string;
  config: IWidgetConfig;
}

export const DASHBOARD_WIDGETS_STORAGE_KEY = 'serviceops.dashboard-widgets';
