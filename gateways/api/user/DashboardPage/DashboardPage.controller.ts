import { Response, NextFunction } from 'express';
import { ValidationError } from 'yup';
import { AuthRequest, BadRequestException } from '@serviceops/middleware';
import { DashboardPageService } from './DashboardPage.service';
import {
  CreateDashboardPageSchema,
  UpdateDashboardPageSchema,
  UpdateDashboardPageInput,
} from './DashboardPage.dto';

/**
 * Controller for user dashboard-page endpoints.
 * Handles HTTP request/response and delegates to the service.
 * The whole `/api/user` namespace is already gated by `requireAuth`
 * (cookie session), so `req.user` is always present here.
 */
export class DashboardPageController {
  constructor(private readonly service: DashboardPageService) {}

  /** GET /api/user/dashboard-pages */
  getAll = async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const data = await this.service.findAll();
      res.json({ message: 'Dashboard pages retrieved successfully', data });
    } catch (error) {
      next(error);
    }
  };

  /** GET /api/user/dashboard-pages/search?name=<text> */
  search = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const name = typeof req.query.name === 'string' ? req.query.name : '';
      const data = await this.service.search(name);
      res.json({ message: 'Dashboard page search completed', data });
    } catch (error) {
      next(error);
    }
  };

  /** GET /api/user/dashboard-pages/:id */
  getById = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await this.service.findById(String(req.params.id));
      res.json({ message: 'Dashboard page retrieved successfully', data: result });
    } catch (error) {
      next(error);
    }
  };

  /** POST /api/user/dashboard-pages — create a page by name */
  create = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validated = await CreateDashboardPageSchema.validate(req.body, {
        stripUnknown: true,
      });
      const result = await this.service.create(validated);
      res.status(201).json({ message: 'Dashboard page created successfully', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** PUT /api/user/dashboard-pages/:id — update name / description */
  update = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const validated = await UpdateDashboardPageSchema.validate(
        req.body as UpdateDashboardPageInput,
        {
          stripUnknown: true,
        },
      );
      const result = await this.service.update(String(req.params.id), validated);
      res.json({ message: 'Dashboard page updated successfully', data: result });
    } catch (error) {
      this.handle(error, next);
    }
  };

  /** DELETE /api/user/dashboard-pages/:id */
  remove = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await this.service.delete(String(req.params.id));
      res.json({ message: 'Dashboard page deleted successfully', data: result });
    } catch (error) {
      next(error);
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
