/**
 * Option lists + types for the "New Widget" settings dialog.
 *
 * The field/grouping/board/display option sets are the same Jira-style lists
 * shown in the widget mockups. They are local constants (the repo has no
 * server-side widget-field catalog yet); value pickers for Status / Priority /
 * Client pull live options from useTicketConfig / useSharedClients instead.
 */

export interface IWidgetOption {
  value: string;
  label: string;
}

/** "What do you want to report on?" + "Also report on…" */
export const REPORT_ON_OPTIONS: IWidgetOption[] = [
  { value: 'count', label: 'Count (of Tickets)' },
  { value: 'sum', label: 'Sum' },
  { value: 'average', label: 'Average' },
  { value: 'max', label: 'Maximum' },
  { value: 'min', label: 'Minimum' },
];

/** "How do you want to see it?" (visualisation of the reported metric) */
export const SEE_OPTIONS: IWidgetOption[] = [
  { value: 'count', label: 'Count' },
  { value: 'sum', label: 'Sum' },
  { value: 'average', label: 'Average' },
];

/** "Group Data By" / "Secondary Grouping" — the ticket-field dropdown list */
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

/** "Default Board" options (Board accordion) */
export const BOARD_OPTIONS: IWidgetOption[] = [
  { value: 'byPrimaryResource', label: 'By Primary Resource' },
  { value: 'byStatusAndPrimaryResource', label: 'By Status and Primary Resource' },
  { value: 'byPriorityAndPrimaryResource', label: 'By Priority and Primary Resource' },
  { value: 'byDueDateAndPrimaryResource', label: 'By Due Date and Primary Resource' },
];

/** "Display" options (Options accordion) */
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
  reportOn: string;
  seeReportOn: string;
  alsoReportOn: string;
  seeAlsoReportOn: string;
  plotSeparateAxis: boolean;
  groupBy: string;
  secondaryGrouping: string;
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
  reportOn: 'count',
  seeReportOn: 'count',
  alsoReportOn: '',
  seeAlsoReportOn: '',
  plotSeparateAxis: false,
  groupBy: '',
  secondaryGrouping: '',
  filters: [],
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
