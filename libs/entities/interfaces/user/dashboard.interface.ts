/**
 * User Dashboard Interfaces
 * Shared between Frontend and Backend
 */

// ============================================
// Entity Interface
// ============================================
export interface IUserDashboard {
  id: string;
  name: string;
  key: string;
  path: string;
  app: string;
  /** Optional rich-text (markdown-like) description. */
  description?: string | null;
}

// ============================================
// Input Interfaces
// ============================================
export interface ICreateUserDashboardInput {
  name: string;
  key: string;
  path: string;
  app: string;
  description?: string;
}

export interface IUpdateUserDashboardInput {
  name?: string;
  key?: string;
  path?: string;
  app?: string;
}

// ============================================
// Response Interfaces
// ============================================
export interface IUserDashboardResponse {
  message: string;
  data: IUserDashboard;
}

export interface IUserDashboardListResponse {
  message: string;
  data: IUserDashboard[];
}

// ============================================
// Dashboard Widget (a "+ Add Widget" config, per page)
// ============================================
/** A widget row as stored on the backend. `config` is the IWidgetConfig
 *  serialized to a JSON string (opaque to the backend; parsed by the client). */
export interface IUserDashboardWidget {
  id: string;
  /** Display name of the widget (the "Widget Name/Label" field). */
  title: string;
  /** The full widget config serialized to a JSON string. */
  config: string;
  /** Owning dashboard page id; null = the home/default dashboard. */
  pageId: string | null;
  /** Display order among the page's widgets. */
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateUserDashboardWidgetInput {
  title: string;
  /** The widget config object (parsed IWidgetConfig), stored as JSON. */
  config: Record<string, unknown>;
  /** Owning dashboard page id; null = home dashboard. */
  pageId?: string | null;
  order?: number;
}

export interface IUpdateUserDashboardWidgetInput {
  title?: string;
  config?: Record<string, unknown>;
  pageId?: string | null;
  order?: number;
}

export interface IUserDashboardWidgetResponse {
  message: string;
  data: IUserDashboardWidget;
}

export interface IUserDashboardWidgetListResponse {
  message: string;
  data: IUserDashboardWidget[];
}

// ============================================
// Gateway Interface
// ============================================
export interface IUserDashboardGateway {
  create(data: ICreateUserDashboardInput): Promise<IUserDashboard>;
  findAll(): Promise<IUserDashboard[]>;
  findById(id: string): Promise<IUserDashboard | null>;
  update(id: string, data: IUpdateUserDashboardInput): Promise<IUserDashboard>;
  delete(id: string): Promise<IUserDashboard>;
}

// ============================================
// Use Case Interfaces
// ============================================
export interface ICreateUserDashboardUseCase {
  execute(input: ICreateUserDashboardInput): Promise<IUserDashboard>;
}

export interface IGetUserDashboardUseCase {
  execute(id: string): Promise<IUserDashboard>;
}

export interface IGetAllUserDashboardsUseCase {
  execute(): Promise<IUserDashboard[]>;
}

export interface IUpdateUserDashboardUseCase {
  execute(id: string, input: IUpdateUserDashboardInput): Promise<IUserDashboard>;
}

export interface IDeleteUserDashboardUseCase {
  execute(id: string): Promise<IUserDashboard>;
}
