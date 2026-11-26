import { prisma } from '@serviceops/database';
import { BaseRepository } from '@serviceops/core/repository';
import { UserLeaveBalance, UserLeaveRequest, PrismaClient } from '@prisma/client';
import { CreateLeaveRequestDto } from './Leave.dto';

/**
 * Repository for the user's leave balances + submitted leave requests.
 *
 * A balance row and a request are always owned by a user, so every access
 * path below is user-scoped — the controller passes req.user.id through.
 * Mirrors the Timesheet repository's "concrete ops on top of BaseRepository"
 * pattern: the standard CRUD contract is stubbed because leave data is
 * addressed by (userId, ...) rather than a bare id.
 */
export class LeaveRepository extends BaseRepository<
  UserLeaveBalance,
  CreateLeaveRequestDto,
  Partial<CreateLeaveRequestDto>
> {
  constructor() {
    super(prisma as PrismaClient);
  }

  /** The user's balance rows, ordered for a stable display. */
  async findBalances(userId: number): Promise<UserLeaveBalance[]> {
    return this.prisma.userLeaveBalance.findMany({
      where: { userId },
      orderBy: { leaveType: 'asc' },
    });
  }

  /** The user's submitted / approved / rejected requests, newest first. */
  async findRequests(userId: number): Promise<UserLeaveRequest[]> {
    return this.prisma.userLeaveRequest.findMany({
      where: { userId },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async createRequest(userId: number, data: CreateLeaveRequestDto): Promise<UserLeaveRequest> {
    return this.prisma.userLeaveRequest.create({
      data: {
        userId,
        leaveType: data.leaveType,
        startDate: data.startDate,
        endDate: data.endDate,
        days: data.days,
        reason: data.reason ?? null,
        status: 'submitted',
        submittedAt: new Date(),
        submittedBy: String(userId),
      },
    });
  }

  /** Load one request scoped to its owner (null when it isn't theirs). */
  async findRequestById(userId: number, id: string): Promise<UserLeaveRequest | null> {
    return this.prisma.userLeaveRequest.findFirst({
      where: { id, userId },
    });
  }

  /** Mark a request cancelled — audit trail (who/when) recorded on the row. */
  async cancelRequest(id: string, cancelledBy: string): Promise<UserLeaveRequest> {
    return this.prisma.userLeaveRequest.update({
      where: { id },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledBy,
      },
    });
  }

  /**
   * Edit a request — resets it to "submitted" so it re-enters approval.
   * Caller must first verify ownership via findRequestById.
   */
  async updateRequest(
    id: string,
    data: Partial<CreateLeaveRequestDto>,
    days?: number,
  ): Promise<UserLeaveRequest> {
    return this.prisma.userLeaveRequest.update({
      where: { id },
      data: {
        ...(data.leaveType !== undefined ? { leaveType: data.leaveType } : {}),
        ...(data.startDate !== undefined ? { startDate: data.startDate } : {}),
        ...(data.endDate !== undefined ? { endDate: data.endDate } : {}),
        ...(days !== undefined ? { days } : {}),
        ...(data.reason !== undefined ? { reason: data.reason ?? null } : {}),
        status: 'submitted',
        submittedAt: new Date(),
      },
    });
  }

  /* ── BaseRepository contract (stubs — leave data is user-scoped, not
       addressable by a bare balance id, so these intentionally do nothing). */
  async create(_data: CreateLeaveRequestDto): Promise<UserLeaveBalance> {
    throw new Error('Leave balance creation is user-scoped — use findBalances');
  }

  async findAll(): Promise<UserLeaveBalance[]> {
    throw new Error('Leave balances are user-scoped — use findBalances');
  }

  async findById(_id: string | number): Promise<UserLeaveBalance | null> {
    return null;
  }

  async update(
    _id: string | number,
    _data: Partial<CreateLeaveRequestDto>,
  ): Promise<UserLeaveBalance> {
    throw new Error('Leave balance update is user-scoped');
  }

  async delete(_id: string | number): Promise<UserLeaveBalance> {
    throw new Error('Leave balances are not deletable through this repository');
  }
}
