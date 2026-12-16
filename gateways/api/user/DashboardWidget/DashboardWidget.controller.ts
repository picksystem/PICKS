import { Response, NextFunction } from 'express';
import { ValidationError } from 'yup';
import { AuthRequest, BadRequestException } from '@serviceops/middleware';
import { DashboardWidgetService } from './DashboardWidget.service';
import {
  CreateDashboardWidgetSchema,
  UpdateDashboardWidgetSchema,
  UpdateDashboardWidgetInput,
} from './DashboardWidget.dto';

/**
 * Controller for user dashboard-widget endpoints.
 *
 * The whole `/api/user` namespace is already gated by `requireAuth` (cookie
 * session), so `req.user` is always present. Widgets are listed per dashboard
 * page: `GET /dashboard-widgets?pageId=<id>` returns that page's widgets, and
 * an empty / "null" pageId returns the home dashboard's widgets.
 */
export class DashboardWidgetController {
  constructor(private readonly service: DashboardWidgetService) {}

  /** GET /api/user/dashboard-widgets?pageId=<id> */
  listByPage = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const raw = req.query.pageId;
      // "null" / "undefined" / absent => home dashboard (pageId = null).
      const pageId =
        typeof raw === 'string' && raw.trim() !== '' && raw.trim().toLowerCase() !== 'null'
          ? raw
          : null;
      const data = await this.service.findByPage(pageId);
      res.json({ message: 'Dashboard widgets retrieved successfully', data });
    } catch (error) {
      next(error);
    }
  };

  /** GET /api/user/dashboard-widgets/:id */
  getById = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await this.service.findById(String(req.params.id));
      res.json({ message: 'Dashboard widget retrieved successfully', data: result });
    } catch (error) {
      next(error);
    }
  };

  /** POST /api/user/dashboard-widgets */
  create = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validated = await CreateDashboardWidgetSchema.validate(req.body, {
        stripUnknown: true,
      });
      const result = await this.service.create(validated);
      res.status(201).json({ message: 'Dashboard widget created successfully', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** PUT /api/user/dashboard-widgets/:id */
  update = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validated = await UpdateDashboardWidgetSchema.validate(
        req.body as UpdateDashboardWidgetInput,
        { stripUnknown: true },
      );
      const result = await this.service.update(String(req.params.id), validated);
      res.json({ message: 'Dashboard widget updated successfully', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** DELETE /api/user/dashboard-widgets/:id */
  remove = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await this.service.delete(String(req.params.id));
      res.json({ message: 'Dashboard widget deleted successfully', data: result });
    } catch (error) {
      next(error);
    }
  };

  private handle(error: unknown, next: NextFunction): void {
    if (error instanceof ValidationError) {
      const errors = error.inner.map((err) => ({ path: err.path, message: err.message }));
      next(new BadRequestException('Validation failed', errors));
      return;
    }
    next(error);
  }
}
