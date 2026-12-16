import { BaseService } from '@serviceops/core/service';
import { DashboardWidgetRepository } from './DashboardWidget.repository';
import {
  CreateDashboardWidgetDto,
  DashboardWidgetResponseDto,
  UpdateDashboardWidgetDto,
} from './DashboardWidget.dto';

/**
 * Service for dashboard widgets (`DashboardWidget` table).
 *
 * The standard BaseService CRUD covers create / get / update / delete of a
 * widget by id; `findByPage` adds the page-scoped listing the dashboard UI
 * needs (one page's widgets, or the home dashboard's when pageId is null).
 */
export class DashboardWidgetService extends BaseService<
  DashboardWidgetResponseDto,
  CreateDashboardWidgetDto,
  UpdateDashboardWidgetDto
> {
  private readonly repo: DashboardWidgetRepository;

  constructor(repository: DashboardWidgetRepository) {
    super(repository, 'DashboardWidget');
    this.repo = repository;
  }

  /** Widgets belonging to one dashboard page (or the home dashboard). */
  async findByPage(pageId: string | null): Promise<DashboardWidgetResponseDto[]> {
    return this.repo.findByPage(pageId);
  }
}
