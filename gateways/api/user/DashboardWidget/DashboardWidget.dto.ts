import * as yup from 'yup';

/* ── Dashboard widget API shapes ────────────────────────────────────────── */

export interface DashboardWidgetResponseDto {
  id: string;
  /** Display name of the widget (the "Widget Name/Label" field). */
  title: string;
  /** The full widget config serialized to a JSON string. */
  config: string;
  /** Owning dashboard page id; null = the home/default dashboard. */
  pageId: string | null;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDashboardWidgetDto {
  /** Display name, e.g. "All Alerts by Device Type (Last 90 Days)". */
  title: string;
  /**
   * The widget config object (report-on, grouping, viz, filters, …).
   * `unknown` on purpose: the backend treats it as an opaque JSON blob
   * (persisted via JSON.stringify). A shapeless `yup.object()` here would
   * strip every key under `stripUnknown`, so the schema uses `yup.mixed()`.
   */
  config: unknown;
  /** Owning dashboard page id; omit / null = home dashboard. */
  pageId?: string | null;
  /** Display order among the page's widgets (default 0). */
  order?: number;
}

export interface UpdateDashboardWidgetDto {
  title?: string;
  config?: unknown;
  pageId?: string | null;
  order?: number;
}

/* ── Create payload ── */

export const CreateDashboardWidgetSchema = yup.object({
  title: yup
    .string()
    .trim()
    .required('Widget name is required')
    .min(1, 'Widget name is required')
    .max(160, 'Widget name must be 160 characters or less'),
  // Opaque blob: mixed() keeps every nested key under stripUnknown (a shapeless
  // object() would strip them all to {}).
  config: yup.mixed().defined('Widget configuration is required'),
  pageId: yup.string().nullable().optional(),
  order: yup.number().integer().min(0).optional(),
});

export type CreateDashboardWidgetInput = yup.InferType<typeof CreateDashboardWidgetSchema>;

/* ── Update payload ── */

export const UpdateDashboardWidgetSchema = yup.object({
  title: yup.string().trim().max(160, 'Widget name must be 160 characters or less').optional(),
  // Same opaque-blob treatment as create — mixed() preserves nested keys.
  config: yup.mixed().optional(),
  pageId: yup.string().nullable().optional(),
  order: yup.number().integer().min(0).optional(),
});

export type UpdateDashboardWidgetInput = yup.InferType<typeof UpdateDashboardWidgetSchema>;
