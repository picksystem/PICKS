import { BaseService } from '@serviceops/core/service';
import { DashboardPageRepository } from './DashboardPage.repository';
import {
  CreateDashboardPageDto,
  DashboardPageResponseDto,
} from './DashboardPage.dto';

/**
 * Service for user dashboard pages (the `UserDashboard` table).
 *
 * Pages are the named dashboard views the dashboard's "New" / "Search"
 * controls work with: list them, create a new one by name, and delete one.
 * The inherited BaseService CRUD covers list / create / delete; `search`
 * adds the name filter the dashboard search field needs.
 */
export class DashboardPageService extends BaseService<
  DashboardPageResponseDto,
  CreateDashboardPageDto,
  Partial<CreateDashboardPageDto>
> {
  private readonly repo: DashboardPageRepository;

  constructor(repository: DashboardPageRepository) {
    super(repository, 'DashboardPage');
    this.repo = repository;
  }

  /** Case-insensitive name search (empty query returns all pages). */
  async search(name: string): Promise<DashboardPageResponseDto[]> {
    return this.repo.search(name);
  }
}
