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

/** "What do you want to do?" radio options (wizard step 1). */
export const WIDGET_START_OPTIONS: IWidgetOption[] = [
  { value: 'new', label: 'Start with a new widget' },
  { value: 'copy', label: 'Start with a copy of one of your existing widgets' },
  { value: 'library', label: 'Choose a widget from the widget library' },
  { value: 'showMe', label: 'Show me…' },
];

/** "Entity" options (record type the widget reports on; step 1). */
export const ENTITY_OPTIONS: IWidgetOption[] = [
  { value: 'clients', label: 'Clients' },
  { value: 'contracts', label: 'Contracts' },
  { value: 'dashboardPages', label: 'Dashboard Pages' },
  { value: 'dailyAlerts', label: 'Daily Alerts' },
  { value: 'installedProducts', label: 'Installed Products' },
  { value: 'inventoryProducts', label: 'Inventory Products' },
  { value: 'invoiceItems', label: 'Invoice Items' },
  { value: 'invoices', label: 'Invoices' },
  { value: 'milestones', label: 'Milestones' },
  { value: 'miscellaneous', label: 'Miscellaneous' },
  { value: 'outOfOffice', label: 'Out of Office' },
  { value: 'pendingBillingItems', label: 'Pending Billing Items' },
  { value: 'postedBillingItems', label: 'Posted Billing Items' },
  { value: 'procurement', label: 'Procurement' },
  { value: 'projectTasks', label: 'Project Tasks' },
  { value: 'projects', label: 'Projects' },
  { value: 'purchaseOrders', label: 'Purchase Orders' },
  { value: 'recurringTicketTemplates', label: 'Recurring Ticket Template Tickets' },
  { value: 'scheduledItems', label: 'Scheduled Items' },
  { value: 'serviceCalls', label: 'Service Calls' },
  { value: 'stockedItems', label: 'Stocked Items' },
  { value: 'subscriptions', label: 'Subscriptions' },
  { value: 'surveys', label: 'Surveys' },
  { value: 'timeOffRequests', label: 'Time Off Requests' },
  { value: 'timesheets', label: 'Timesheets' },
  { value: 'todosAndNotes', label: 'To-Dos & Notes' },
  { value: 'tickets', label: 'Tickets' },
  { value: 'workEntries', label: 'Work Entries' },
];

/** "Widget Type" options (step 1). */
export const WIDGET_TYPE_OPTIONS: IWidgetOption[] = [
  { value: 'chart', label: 'Chart' },
  { value: 'report', label: 'Report' },
  { value: 'form', label: 'Form' },
  { value: 'list', label: 'List' },
];

/** "What do you want to see?" natural-language quick starts (step 1, "Show me…"). */
export const SEE_ME_OPTIONS: IWidgetOption[] = [
  { value: 'totalRevenueLastMonth', label: 'Show me my total revenue billed last month' },
  { value: 'openTicketsByClient', label: 'Show me open tickets by client' },
  { value: 'ticketsCreatedThisWeek', label: 'Show me tickets created this week' },
  { value: 'slaRiskTickets', label: 'Show me tickets at risk of SLA breach' },
  { value: 'unassignedTickets', label: 'Show me unassigned tickets' },
];

/** Sensible config pre-fills for each "Show me…" quick start. */
export const SHOW_ME_PRESETS: Record<string, Partial<IWidgetConfig>> = {
  totalRevenueLastMonth: {
    reportOn: 'hoursBilled',
    seeReportOn: 'sum',
    groupBy: 'client',
    display: 'top10',
  },
  openTicketsByClient: { reportOn: 'count', seeReportOn: 'count', groupBy: 'client', display: 'top10' },
  ticketsCreatedThisWeek: { reportOn: 'count', seeReportOn: 'count', groupBy: 'ageInDays', display: 'top10' },
  slaRiskTickets: { reportOn: 'count', seeReportOn: 'count', groupBy: 'status', display: 'top10' },
  unassignedTickets: { reportOn: 'count', seeReportOn: 'count', groupBy: 'priority', display: 'top5' },
};

/** Widget-library presets ("Choose a widget from the widget library"). */
export interface IWidgetLibraryPreset {
  value: string;
  label: string;
  /** Config a widget created from this preset starts with. */
  config: Partial<IWidgetConfig>;
}

export const WIDGET_LIBRARY_PRESETS: IWidgetLibraryPreset[] = [
  {
    value: 'open-by-client',
    label: 'Open Tickets by Client',
    config: { name: 'Open Tickets by Client', reportOn: 'count', groupBy: 'client', display: 'top10' },
  },
  {
    value: 'my-open-by-priority',
    label: 'My Open Tickets by Priority',
    config: { name: 'My Open Tickets by Priority', reportOn: 'count', groupBy: 'priority', display: 'top5' },
  },
  {
    value: 'created-this-week',
    label: 'Tickets Created This Week',
    config: { name: 'Tickets Created This Week', reportOn: 'count', groupBy: 'ageInDays', display: 'all' },
  },
  {
    value: 'sla-at-risk',
    label: 'SLA at Risk Summary',
    config: { name: 'SLA at Risk Summary', reportOn: 'count', groupBy: 'status', display: 'top10' },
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
  { value: 'queue', label: 'Queue' },
  { value: 'status', label: 'Status' },
  { value: 'priority', label: 'Priority' },
  { value: 'primaryResource', label: 'Primary Resource' },
  { value: 'dueDate', label: 'Due Date' },
  { value: 'product', label: 'Product' },
];

/** Filter row: field → operator → value(s) */
export const FILTER_FIELD_OPTIONS: IWidgetOption[] = [
  { value: 'status', label: 'Status' },
  { value: 'queue', label: 'Queue' },
  { value: 'client', label: 'Client' },
  { value: 'priority', label: 'Priority' },
  { value: 'classification', label: 'Classification' },
  { value: 'product', label: 'Product' },
];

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
