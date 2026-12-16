import { prisma } from '@serviceops/database';
import { BaseRepository } from '@serviceops/core/repository';
import { UserDashboard, PrismaClient } from '@prisma/client';
import { DashboardPageResponseDto, CreateDashboardPageDto } from './DashboardPage.dto';

/**
 * Repository for user dashboard pages.
 *
 * A "page" is a named dashboard view stored in the `UserDashboard` table
 * (id / name / key / path / app). Pages are global configuration — not
 * user-scoped — so there is no `userId` filter here; the controller gates
 * access via the `requireAuth` applied to the whole `/api/user` namespace.
 *
 * Mirrors the Timesheet/Leave "concrete ops on top of BaseRepository"
 * pattern: the standard CRUD contract is implemented for real because pages
 * are addressed by a bare id (unlike leave, which is addressed by userId).
 */
export class DashboardPageRepository extends BaseRepository<
  DashboardPageResponseDto,
  CreateDashboardPageDto,
  Partial<CreateDashboardPageDto>
> {
  constructor() {
    super(prisma as PrismaClient);
  }

  private toDto(row: UserDashboard): DashboardPageResponseDto {
    return {
      id: row.id,
      name: row.name,
      key: row.key,
      path: row.path,
      app: row.app,
      description: row.description ?? null,
    };
  }

  /** All pages, stable display order. */
  async findAll(): Promise<DashboardPageResponseDto[]> {
    const rows = await this.prisma.userDashboard.findMany({ orderBy: { name: 'asc' } });
    return rows.map((r) => this.toDto(r));
  }

  async findById(id: string | number): Promise<DashboardPageResponseDto | null> {
    const row = await this.prisma.userDashboard.findUnique({ where: { id: String(id) } });
    return row ? this.toDto(row) : null;
  }

  /** Case-insensitive name search — powers the dashboard search field. */
  async search(name: string): Promise<DashboardPageResponseDto[]> {
    const query = name.trim();
    const rows = await this.prisma.userDashboard.findMany({
      where: query
        ? { name: { contains: query, mode: 'insensitive' } }
        : undefined,
      orderBy: { name: 'asc' },
    });
    return rows.map((r) => this.toDto(r));
  }

  /**
   * Create a new page. `key` and `path` are derived from the display name so
   * a fresh page is immediately addressable (path = "/pages/<key>"). `app` is
   * fixed to "user" — pages belong to the user dashboard app.
   */
  async create(data: CreateDashboardPageDto): Promise<DashboardPageResponseDto> {
    const key = slugify(data.name);
    const row = await this.prisma.userDashboard.create({
      data: {
        name: data.name,
        key,
        path: `/pages/${key}`,
        app: 'user',
        description: data.description?.trim() ? data.description : null,
      },
    });
    return this.toDto(row);
  }

  async update(
    id: string | number,
    data: Partial<CreateDashboardPageDto>,
  ): Promise<DashboardPageResponseDto> {
    const row = await this.prisma.userDashboard.update({
      where: { id: String(id) },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.description !== undefined
          ? { description: data.description?.trim() ? data.description : null }
          : {}),
      },
    });
    return this.toDto(row);
  }

  async delete(id: string | number): Promise<DashboardPageResponseDto> {
    // Prisma's delete returns the removed row — satisfies the BaseRepository
    // "return the deleted entity" contract directly (same as NotFound repo).
    const row = await this.prisma.userDashboard.delete({ where: { id: String(id) } });
    return this.toDto(row);
  }
}

/** "My New Page" -> "my-new-page". Used for the key/path of a created page. */
function slugify(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'page';
}
