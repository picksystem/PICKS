import * as yup from 'yup';

/* ── Dashboard page API shapes (mirror the frontend IUserDashboard interfaces) ── */

export interface DashboardPageResponseDto {
  id: string;
  name: string;
  key: string;
  path: string;
  app: string;
  /** Optional rich-text (markdown-like) description, mirrors the config dialogs. */
  description?: string | null;
}

export interface CreateDashboardPageDto {
  /** Display name, e.g. "Billing Overview". */
  name: string;
  /** Optional rich-text description. */
  description?: string;
}

export interface UpdateDashboardPageDto {
  /** Display name, e.g. "Billing Overview". */
  name: string;
  /** Optional rich-text description. */
  description?: string;
}

/* ── Create payload ── */

export const CreateDashboardPageSchema = yup.object({
  name: yup
    .string()
    .trim()
    .required('Page name is required')
    .min(1, 'Page name is required')
    .max(120, 'Page name must be 120 characters or less'),
  description: yup.string().max(4000, 'Description must be 4000 characters or less').optional(),
});

export type CreateDashboardPageInput = yup.InferType<typeof CreateDashboardPageSchema>;

/* ── Update payload ── */

export const UpdateDashboardPageSchema = yup.object({
  name: yup
    .string()
    .trim()
    .required('Page name is required')
    .min(1, 'Page name is required')
    .max(120, 'Page name must be 120 characters or less'),
  description: yup.string().max(4000, 'Description must be 4000 characters or less').optional(),
});

export type UpdateDashboardPageInput = yup.InferType<typeof UpdateDashboardPageSchema>;
