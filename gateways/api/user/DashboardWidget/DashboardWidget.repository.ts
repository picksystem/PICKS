import { prisma } from '@serviceops/database';
import { BaseRepository } from '@serviceops/core/repository';
import { DashboardWidget, PrismaClient } from '@prisma/client';
import {
  DashboardWidgetResponseDto,
  CreateDashboardWidgetDto,
  UpdateDashboardWidgetDto,
} from './DashboardWidget.dto';

/**
 * Repository for dashboard widgets (`DashboardWidget` table).
 *
 * A widget is a single "+ Add Widget" configuration stored against a dashboard
 * page (`pageId`) or the home dashboard (`pageId` null). The whole config
 * object is persisted as a JSON string in the `config` column so new widget
 * fields never require a schema migration. Access is global — not
 * user-scoped — matching the other dashboard data tables; the controller
 * gates it through `requireAuth` on the `/api/user` namespace.
 *
 * Mirrors the DashboardPage repository: concrete CRUD on top of
 * BaseRepository, plus a `findByPage` helper the page-scoped list endpoint uses.
 */
export class DashboardWidgetRepository extends BaseRepository<
  DashboardWidgetResponseDto,
  CreateDashboardWidgetDto,
  UpdateDashboardWidgetDto
> {
  constructor() {
    super(prisma as PrismaClient);
  }

  private toDto(row: DashboardWidget): DashboardWidgetResponseDto {
    return {
      id: row.id,
      title: row.title,
      config: row.config,
      pageId: row.pageId,
      order: row.order,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Widgets for a single page, ordered for display. `pageId === null` lists the
   * home dashboard's widgets; a string lists that page's widgets.
   */
  async findByPage(pageId: string | null): Promise<DashboardWidgetResponseDto[]> {
    const rows = await this.prisma.dashboardWidget.findMany({
      where: { pageId },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((r) => this.toDto(r));
  }

  /** All widgets (used by the default findAll contract). */
  async findAll(): Promise<DashboardWidgetResponseDto[]> {
    const rows = await this.prisma.dashboardWidget.findMany({
      orderBy: [{ createdAt: 'asc' }],
    });
    return rows.map((r) => this.toDto(r));
  }

  async findById(id: string | number): Promise<DashboardWidgetResponseDto | null> {
    const row = await this.prisma.dashboardWidget.findUnique({
      where: { id: String(id) },
    });
    return row ? this.toDto(row) : null;
  }

  async create(data: CreateDashboardWidgetDto): Promise<DashboardWidgetResponseDto> {
    const row = await this.prisma.dashboardWidget.create({
      data: {
        title: data.title,
        config: JSON.stringify(data.config ?? {}),
        pageId: data.pageId ?? null,
        order: data.order ?? 0,
      },
    });
    return this.toDto(row);
  }

  async update(
    id: string | number,
    data: UpdateDashboardWidgetDto,
  ): Promise<DashboardWidgetResponseDto> {
    const row = await this.prisma.dashboardWidget.update({
      where: { id: String(id) },
      data: {
        ...(data.title ? { title: data.title } : {}),
        ...(data.config !== undefined ? { config: JSON.stringify(data.config) } : {}),
        ...(data.pageId !== undefined ? { pageId: data.pageId } : {}),
        ...(data.order !== undefined ? { order: data.order } : {}),
      },
    });
    return this.toDto(row);
  }

  async delete(id: string | number): Promise<DashboardWidgetResponseDto> {
    const row = await this.prisma.dashboardWidget.delete({ where: { id: String(id) } });
    return this.toDto(row);
  }
}
