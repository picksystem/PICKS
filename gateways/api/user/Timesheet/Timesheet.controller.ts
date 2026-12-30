import { Response, NextFunction } from 'express';
import { ValidationError } from 'yup';
import { AuthRequest, BadRequestException } from '@serviceops/middleware';
import { TimesheetService, currentWeekStart } from './Timesheet.service';
import {
  CreateTimesheetLineSchema,
  UpdateTimesheetLineSchema,
  SaveTimesheetSchema,
  GetTimesheetParamsSchema,
  GetTimesheetParamsDto,
  SaveTimesheetDto,
  UpdateTimesheetLineDto,
  RejectTimesheetSchema,
  WithdrawTimesheetSchema,
} from './Timesheet.dto';

/**
 * Controller for the My Timesheet endpoints.
 * Handles HTTP request/response and delegates to the service.
 */
export class TimesheetController {
  constructor(private readonly service: TimesheetService) {}

  private weekStartOf(req: AuthRequest): Promise<string> {
    return GetTimesheetParamsSchema.validate(
      { weekStart: req.query.weekStart },
      { stripUnknown: true },
    ).then((params: GetTimesheetParamsDto) => params.weekStart ?? currentWeekStart());
  }

  /** GET /api/user/timesheet?weekStart=YYYY-MM-DD */
  get = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const weekStart = await this.weekStartOf(req);
      const result = await this.service.getForWeek(req.user!.id, { weekStart });
      res.json({ message: 'Timesheet retrieved successfully', data: result });
    } catch (error) {
      next(error);
    }
  };

  /** POST /api/user/timesheet/save?weekStart=YYYY-MM-DD */
  save = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const weekStart = await this.weekStartOf(req);
      const validated = await SaveTimesheetSchema.validate(
        { ...req.body, weekStart },
        { abortEarly: false, stripUnknown: true },
      );
      const data: SaveTimesheetDto = {
        ...validated,
        weekStart,
        externalNote: validated.externalNote ?? null,
        internalNote: validated.internalNote ?? null,
      };
      const result = await this.service.save(req.user!.id, data);
      res.json({ message: 'Timesheet saved successfully', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** POST /api/user/timesheet/submit?weekStart=YYYY-MM-DD */
  submit = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const weekStart = await this.weekStartOf(req);
      const result = await this.service.submit(req.user!.id, weekStart);
      res.json({ message: 'Timesheet submitted for approval', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** POST /api/user/timesheet/withdraw?weekStart=YYYY-MM-DD — withdraw a
   *  submitted or pending timesheet back to open status for re-editing. */
  withdraw = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const weekStart = await this.weekStartOf(req);
      const validated = await WithdrawTimesheetSchema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
      });
      const result = await this.service.withdraw(req.user!.id, weekStart, validated.reason);
      res.json({ message: 'Timesheet withdrawn — you can now edit it', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** POST /api/user/timesheet/lines?weekStart=YYYY-MM-DD */
  addLine = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const weekStart = await this.weekStartOf(req);
      const validated = await CreateTimesheetLineSchema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
      });
      const result = await this.service.addLine(req.user!.id, weekStart, validated);
      res.status(201).json({ message: 'Timesheet line created', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** PATCH /api/user/timesheet/lines/:id?weekStart=YYYY-MM-DD */
  updateLine = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const weekStart = await this.weekStartOf(req);
      const validated = await UpdateTimesheetLineSchema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
      });
      const data: UpdateTimesheetLineDto = {
        ...validated,
        project: validated.project ?? null,
      };
      const result = await this.service.updateLine(req.user!.id, weekStart, req.params.id, data);
      res.json({ message: 'Timesheet line updated', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** DELETE /api/user/timesheet/lines/:id?weekStart=YYYY-MM-DD */
  removeLine = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const weekStart = await this.weekStartOf(req);
      await this.service.removeLine(req.user!.id, weekStart, req.params.id);
      res.json({ message: 'Timesheet line removed' });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** GET /api/user/timesheet/approvals */
  approvalHistory = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await this.service.approvalHistory(req.user!.id);
      res.json({ message: 'Approval history retrieved', data: result });
    } catch (error) {
      next(error);
    }
  };

  /** GET /api/user/timesheet/missed-entries — one entry per past week whose
   *  timesheet needs attention: never filed (missed), still a draft, or
   *  rejected. Settled weeks (submitted / pending / approved) are skipped.
   *  The dashboard's "My Action" card lists each week's Sat–Fri band
   *  individually. */
  missedEntries = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await this.service.getMissedEntries(req.user!.id);
      res.json({ message: 'Missed entries retrieved', data: result });
    } catch (error) {
      next(error);
    }
  };

  /** POST /api/user/timesheet/approvals/:id/approve — manager decision. The
   *  decider's display name stamps approvedBy so the history reads well. */
  approve = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await this.service.approve(req.user!.id, req.params.id, req.user!.name);
      res.json({ message: 'Timesheet approved', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** POST /api/user/timesheet/approvals/:id/reject — manager decision with
   *  the reason the employee sees back on the sheet. */
  reject = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validated = await RejectTimesheetSchema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
      });
      const result = await this.service.reject(
        req.user!.id,
        req.params.id,
        validated.reason,
        req.user!.name,
      );
      res.json({ message: 'Timesheet rejected', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  private handle(error: unknown, next: NextFunction): void {
    if (error instanceof ValidationError) {
      const errors = error.inner.map((err) => ({
        path: err.path,
        message: err.message,
      }));
      next(new BadRequestException('Validation failed', errors));
      return;
    }
    next(error);
  }
}
