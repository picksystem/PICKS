import * as yup from 'yup';

/* ── Leave / time-off API shapes (mirror the frontend leave interfaces) ── */

export type LeaveStatus = 'submitted' | 'approved' | 'rejected' | 'cancelled';

export interface LeaveBalanceResponseDto {
  /** e.g. "Privilege Leave" */
  leaveType: string;
  total: number;
  consumed: number;
  available: number;
}

export interface LeaveRequestResponseDto {
  id: string;
  leaveType: string;
  /** "01 Oct 2026 to 01 Oct 2026" */
  period: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string | null;
  status: LeaveStatus;
  submittedOn: string;
  /** The user's stated wish/reason for the leave ("Your wish" column). */
  note: string;
  approvedBy: string | null;
}

/* ── Create (submit) payload ── */

const ISO_DATE = yup
  .string()
  .matches(/^\d{4}-\d{2}-\d{2}$/, 'date must be an ISO date in YYYY-MM-DD format');

export const CreateLeaveRequestSchema = yup.object({
  leaveType: yup.string().required('Leave type is required').max(80),
  startDate: ISO_DATE.required('Start date is required'),
  endDate: ISO_DATE.required('End date is required'),
  days: yup
    .number()
    .min(0, 'Days must be non-negative')
    .max(366, 'Days must be 366 or less')
    .default(1),
  reason: yup.string().max(2000).nullable(),
});

export type CreateLeaveRequestDto = yup.InferType<typeof CreateLeaveRequestSchema>;

/* ── Edit (resubmit) payload — at least one field must be present, dates arrive as a pair ── */

export const UpdateLeaveRequestSchema = yup
  .object({
    leaveType: yup.string().max(80),
    startDate: ISO_DATE,
    endDate: ISO_DATE,
    days: yup.number().min(0, 'Days must be non-negative').max(366, 'Days must be 366 or less'),
    reason: yup.string().max(2000).nullable(),
  })
  .test((value, ctx) => {
    const hasDates = Boolean(value.startDate || value.endDate);
    const hasDatesPair = Boolean(value.startDate && value.endDate);
    if (hasDates && !hasDatesPair) {
      ctx.createError({
        path: value.startDate ? 'endDate' : 'startDate',
        message: 'Start and end dates must be provided together',
      });
    }
    const hasAnyField =
      value.leaveType !== undefined ||
      value.startDate !== undefined ||
      value.endDate !== undefined ||
      value.days !== undefined ||
      value.reason !== undefined;
    if (!hasAnyField && !hasDatesPair) {
      ctx.createError({ message: 'Provide at least one field to update' });
    }
    return true;
  });

export type UpdateLeaveRequestDto = yup.InferType<typeof UpdateLeaveRequestSchema>;

/* ── Cancel params ── */

export const CancelLeaveSchema = yup.object({
  id: yup
    .string()
    .matches(/^[a-z0-9]{6,}$/, 'id must be a valid leave request id')
    .required('Leave request id is required'),
});

export type CancelLeaveParams = yup.InferType<typeof CancelLeaveSchema>;
