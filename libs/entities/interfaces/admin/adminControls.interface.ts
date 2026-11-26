/**
 * Admin Controls Interfaces
 * Shared between Frontend and Backend
 */

export interface IAdminControls {
  id: number;
  adminTwoLevel: boolean;
  adminManagerOnly: boolean;
  adminAdditionalApproval: boolean;
  adminApprover: string | null;
  /** Timesheet day-hours admin controls */
  maxHoursPerDay: number;
  allowOverMaxHours: boolean;
  signInStyle: string;
  signUpStyle: string;
  forgotPasswordStyle: string;
  theme: string;
  updatedBy: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface IUpdateAdminControlsInput {
  adminTwoLevel?: boolean;
  adminManagerOnly?: boolean;
  adminAdditionalApproval?: boolean;
  adminApprover?: string | null;
  /** Timesheet day-hours admin controls */
  maxHoursPerDay?: number;
  allowOverMaxHours?: boolean;
  signInStyle?: string;
  signUpStyle?: string;
  forgotPasswordStyle?: string;
  theme?: string;
  updatedBy?: number;
}

/** A user-specific daily-hour override ("monday"…"sunday"). */
export interface IUserDailyHours {
  userId: number;
  dayKey: string;
  hours: number;
}

/** Payload for PUT /api/admin/daily-hours */
export interface ISaveUserDailyHoursInput {
  userId: number;
  /** Per-weekday hour values, keyed "monday"…"sunday". */
  hours: Record<string, number>;
}

export interface IAdminControlsResponse {
  data: IAdminControls;
  message: string;
}
