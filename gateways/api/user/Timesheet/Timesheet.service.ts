import { BaseService } from '@serviceops/core/service';
import { NotFoundException, BadRequestException } from '@serviceops/middleware';
import { Timesheet, TimesheetLine } from '@prisma/client';
import { TimesheetRepository } from './Timesheet.repository';
import {
  TIMESHEET_START_WEEK,
  bandPeriodLabel,
  buildMissedEntries,
  weekStartOf,
} from './missedEntries';
import {
  CreateTimesheetLineDto,
  GetTimesheetParamsDto,
  MissedEntryResponseDto,
  SaveTimesheetDto,
  TimesheetApprovalHistoryItemDto,
  TimesheetDecisionResponseDto,
  TimesheetLineResponseDto,
  TimesheetLineStatus,
  TimesheetResponseDto,
  TimesheetTotalsResponseDto,
  UpdateTimesheetLineDto,
} from './Timesheet.dto';

const DAY_KEYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
const HOLIDAY_TASKS = new Set(['Fixed holidays']);
const LEAVE_TASKS = new Set(['Vacation']);

/** "YYYY-MM-DD" Monday (user's local date, UTC-normalised day parts) */
export const currentWeekStart = (): string => weekStartOf(new Date());

/** Lines that log time as a holiday or a leave (KPI cards, task-name based —
 *   mirrors the frontend HOLIDAYS_HOURS / LEAVES_HOURS semantics). */
const lineHours = (line: TimesheetLine): number => DAY_KEYS.reduce((s, d) => s + (line[d] ?? 0), 0);

const computeTotals = (lines: TimesheetLine[]): TimesheetTotalsResponseDto => {
  const perDay = DAY_KEYS.map((day) => {
    let all = 0;
    let billable = 0;
    for (const line of lines) {
      const v = line[day] ?? 0;
      all += v;
      if (line.billable) billable += v;
    }
    return { all, billable, nonBillable: all - billable };
  });
  const grand = {
    all: perDay.reduce((s, d) => s + d.all, 0),
    billable: perDay.reduce((s, d) => s + d.billable, 0),
    nonBillable: 0,
  };
  grand.nonBillable = grand.all - grand.billable;
  const billableRatio = grand.all > 0 ? Math.round((grand.billable / grand.all) * 100) : null;
  const holidayHours = lines
    .filter((l) => HOLIDAY_TASKS.has(l.task))
    .reduce((s, l) => s + lineHours(l), 0);
  const leaveHours = lines
    .filter((l) => LEAVE_TASKS.has(l.task))
    .reduce((s, l) => s + lineHours(l), 0);
  return { perDay, grand, billableRatio, holidayHours, leaveHours };
};

/** The per-day note columns are stored as JSON strings (dayKey → note).
 *  Parse back to a plain object for the response; null/invalid → null. */
const parseDayNotes = (raw: string | null): Record<string, string> | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

const toLineDto = (line: TimesheetLine): TimesheetLineResponseDto => ({
  id: line.id,
  client: line.client,
  project: line.project,
  task: line.task,
  externalNote: line.externalNote,
  internalNote: line.internalNote,
  billable: line.billable,
  dayValues: {
    monday: line.monday,
    tuesday: line.tuesday,
    wednesday: line.wednesday,
    thursday: line.thursday,
    friday: line.friday,
    saturday: line.saturday,
    sunday: line.sunday,
  },
  totalHours: DAY_KEYS.reduce((s, d) => s + (line[d] ?? 0), 0),
  favourited: line.favourited,
  liked: line.liked,
  attachments: line.attachments ? (JSON.parse(line.attachments) as string[]) : null,
  dayExternalNotes: parseDayNotes(line.dayExternalNotes),
  dayInternalNotes: parseDayNotes(line.dayInternalNotes),
});

/**
 * Service for the My Timesheet endpoints.
 * All week-scoped operations are user-bound; the controller passes
 * req.user.id through here.
 */
export class TimesheetService extends BaseService<
  Timesheet,
  CreateTimesheetLineDto,
  UpdateTimesheetLineDto
> {
  /** Concrete repository — exposes the week-scoped operations the base IBaseRepository doesn't. */
  private readonly tsRepo: TimesheetRepository;

  constructor(repository: TimesheetRepository) {
    super(repository, 'Timesheet');
    this.tsRepo = repository;
  }

  /** GET the sheet for a week — auto-creates an open sheet on first access. */
  async getForWeek(userId: number, params: GetTimesheetParamsDto): Promise<TimesheetResponseDto> {
    const weekStart = params.weekStart ?? currentWeekStart();
    const sheet = await this.tsRepo.findByUserAndWeek(userId, weekStart);
    if (!sheet) {
      // no sheet yet for this week — a fresh open one with no lines
      return {
        id: '',
        weekStart,
        status: 'open',
        externalNote: null,
        internalNote: null,
        rejectedBy: null,
        rejectionReason: null,
        totals: computeTotals([]),
        lines: [],
      };
    }
    return this.toResponse(sheet);
  }

  /** Persist the full sheet (save/draft), recomputing totals from lines. */
  async save(userId: number, data: SaveTimesheetDto): Promise<TimesheetResponseDto> {
    const sheet = await this.tsRepo.getOrCreateForWeek(userId, data.weekStart);
    const totals = computeTotals(data.lines.map((l) => l as unknown as TimesheetLine));
    const createdLines = await this.tsRepo.replaceLines(sheet.id, data.lines);
    /* A reworked sheet drops the stale rejection stamp unless it is saved
       back as rejected (the manager's reject() sets the fresh values). */
    const clearRejection =
      sheet.status === 'rejected' && data.status !== 'rejected'
        ? { rejectedAt: null, rejectedBy: null, rejectionReason: null }
        : {};
    const updated = await this.tsRepo.updateSheet(sheet.id, {
      status: data.status,
      externalNote: data.externalNote ?? null,
      internalNote: data.internalNote ?? null,
      totalHours: totals.grand.all,
      billableHours: totals.grand.billable,
      nonBillableHours: totals.grand.nonBillable,
      submittedAt: data.status === 'submitted' ? new Date() : sheet.submittedAt,
      submittedBy: data.status === 'submitted' ? String(userId) : sheet.submittedBy,
      ...clearRejection,
    });
    return this.toResponse({ ...updated, lines: createdLines });
  }

  /** Mark the sheet submitted for approval. A week that was only viewed
   *  (GET returns an in-memory empty sheet and never persists a row) is
   *  created as an open sheet first, so submit never 404s. */
  async submit(userId: number, weekStart: string): Promise<TimesheetResponseDto> {
    const existing = await this.tsRepo.findByUserAndWeek(userId, weekStart);
    const sheet = existing ?? {
      ...(await this.tsRepo.getOrCreateForWeek(userId, weekStart)),
      lines: [],
    };
    if (['approved', 'rejected'].includes(sheet.status)) {
      throw new BadRequestException(`Timesheet is ${sheet.status} and cannot be resubmitted`);
    }
    const totals = computeTotals(sheet.lines as unknown as TimesheetLine[]);
    const updated = await this.tsRepo.updateSheet(sheet.id, {
      status: 'submitted',
      totalHours: totals.grand.all,
      billableHours: totals.grand.billable,
      nonBillableHours: totals.grand.nonBillable,
      submittedAt: new Date(),
      submittedBy: String(userId),
    });
    return this.toResponse({ ...updated, lines: sheet.lines as unknown as TimesheetLine[] });
  }

  /** Withdraw a submitted/pending timesheet back to open status with an optional comment. */
  async withdraw(
    userId: number,
    weekStart: string,
    comment?: string,
  ): Promise<TimesheetResponseDto> {
    const sheet = await this.tsRepo.findByUserAndWeek(userId, weekStart);
    if (!sheet) throw new NotFoundException('Timesheet not found');
    if (sheet.status === 'open') {
      throw new BadRequestException('This timesheet is already open');
    }
    if (sheet.status === 'approved') {
      throw new BadRequestException('An approved timesheet cannot be withdrawn');
    }
    const note = comment ? `Withdrawn: ${comment}` : 'Withdrawn';
    /* Withdraw moves the sheet back to open — a rejected sheet loses its
       stale rejection stamp with it. */
    const clearRejection =
      sheet.status === 'rejected' ? { rejectedAt: null, rejectedBy: null, rejectionReason: null } : {};
    const updated = await this.tsRepo.updateSheet(sheet.id, {
      status: 'open',
      externalNote: sheet.externalNote ?? undefined,
      internalNote: note,
      ...clearRejection,
    });
    return this.toResponse({ ...updated, lines: sheet.lines as unknown as TimesheetLine[] });
  }

  async addLine(
    userId: number,
    weekStart: string,
    data: CreateTimesheetLineDto,
  ): Promise<TimesheetLineResponseDto> {
    const sheet = await this.tsRepo.getOrCreateForWeek(userId, weekStart);
    const line = await this.tsRepo.createLine(sheet.id, data);
    return toLineDto(line);
  }

  async updateLine(
    userId: number,
    weekStart: string,
    lineId: string,
    data: UpdateTimesheetLineDto,
  ): Promise<TimesheetLineResponseDto> {
    const sheet = await this.tsRepo.findByUserAndWeek(userId, weekStart);
    if (!sheet) throw new NotFoundException('Timesheet not found');
    if (sheet.status === 'approved') {
      throw new BadRequestException('This timesheet is approved and cannot be edited');
    }
    const line = await this.tsRepo.updateLine(sheet.id, lineId, data);
    return toLineDto(line);
  }

  async removeLine(userId: number, weekStart: string, lineId: string): Promise<void> {
    const sheet = await this.tsRepo.findByUserAndWeek(userId, weekStart);
    if (!sheet) throw new NotFoundException('Timesheet not found');
    if (sheet.status === 'approved') {
      throw new BadRequestException('Lines of an approved timesheet cannot be removed');
    }
    await this.tsRepo.deleteLine(sheet.id, lineId);
  }

  /** Manager approves a submitted/pending sheet. Deciding is idempotent: a
   *  sheet already in that state returns as-is, while any other state
   *  (open, draft, or a different decision) is rejected. */
  async approve(
    userId: number,
    sheetId: string,
    decidedBy: string,
  ): Promise<TimesheetDecisionResponseDto> {
    const sheet = await this.decideSheet(userId, sheetId);
    if (sheet.status === 'approved') {
      return this.decisionResponse(sheet);
    }
    if (!['submitted', 'pending'].includes(sheet.status)) {
      throw new BadRequestException(
        `Only a submitted timesheet can be approved (this one is ${sheet.status})`,
      );
    }
    const now = new Date();
    const updated = await this.tsRepo.updateSheet(sheet.id, {
      status: 'approved',
      approvedAt: now,
      approvedBy: decidedBy,
      rejectedAt: null,
      rejectedBy: null,
      rejectionReason: null,
    });
    return this.decisionResponse({ ...updated, decidedBy, decidedAt: now });
  }

  /** Manager rejects a submitted/pending sheet; the reason is stored so the
   *  owner can see it back on the sheet and resubmit. */
  async reject(
    userId: number,
    sheetId: string,
    reason: string,
    decidedBy: string,
  ): Promise<TimesheetDecisionResponseDto> {
    const sheet = await this.decideSheet(userId, sheetId);
    if (sheet.status === 'rejected') {
      return this.decisionResponse(sheet);
    }
    if (!['submitted', 'pending'].includes(sheet.status)) {
      throw new BadRequestException(
        `Only a submitted timesheet can be rejected (this one is ${sheet.status})`,
      );
    }
    const now = new Date();
    const updated = await this.tsRepo.updateSheet(sheet.id, {
      status: 'rejected',
      rejectedAt: now,
      rejectedBy: decidedBy,
      rejectionReason: reason,
      approvedAt: null,
      approvedBy: null,
    });
    return this.decisionResponse({ ...updated, decidedBy, decidedAt: now });
  }

  /** Shared lookup for both decisions: the sheet must exist and belong to the
   *  deciding user's approval queue (the page lists their own submitted
   *  sheets; a foreign sheet id is a 404, not a 403). */
  private async decideSheet(userId: number, sheetId: string): Promise<Timesheet> {
    const sheet = await this.tsRepo.findSheetById(sheetId);
    if (!sheet || sheet.userId !== userId) {
      throw new NotFoundException('Timesheet not found');
    }
    return sheet;
  }

  private decisionResponse(
    sheet: Timesheet & { decidedBy?: string; decidedAt?: Date },
  ): TimesheetDecisionResponseDto {
    const decidedAt = sheet.decidedAt ?? sheet.approvedAt ?? sheet.rejectedAt ?? new Date();
    return {
      id: sheet.id,
      weekStart: sheet.weekStart,
      status: sheet.status as TimesheetLineStatus,
      decidedBy: sheet.decidedBy ?? sheet.approvedBy ?? sheet.rejectedBy ?? '—',
      decidedAt: decidedAt.toISOString(),
      rejectionReason: sheet.rejectionReason,
    };
  }

  /** Approval queue: the user's non-open sheets, newest first. For the
   *  manager-review table it also carries the owner's identity (the sheets
   *  are keyed on the caller's user id; names resolve in one user fetch)
   *  and the hours/notes/lines so the approvals page renders everything
   *  from this single endpoint. */
  async approvalHistory(userId: number): Promise<TimesheetApprovalHistoryItemDto[]> {
    const [sheets, users] = await Promise.all([
      this.tsRepo.findApprovalHistory(userId),
      this.tsRepo.findUsers(),
    ]);
    /* This endpoint is self-scoped — every sheet belongs to `userId` — so
       the owner's name + employee id are the same for the whole list. */
    const ownerRow = users.find((u) => u.id === userId);
    const ownerName = ownerRow?.name ?? '—';
    const ownerEmpId = ownerRow?.employeeId ?? '—';
    return sheets.map((sheet) => ({
      id: sheet.id,
      weekStart: sheet.weekStart,
      /* Display band = the week's Saturday-to-Friday range (bandStart =
         Monday − 2, bandEnd = Monday + 4) — the same band the dashboard
         calendar and submit page label, so the Period column reads
         "03 Oct 2026  -  09 Oct 2026" instead of Monday-to-Sunday. */
      period: bandPeriodLabel(sheet.weekStart),
      status: sheet.status as TimesheetLineStatus,
      submittedOn: sheet.submittedAt
        ? `${new Date(sheet.submittedAt).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })} · ${new Date(sheet.submittedAt).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          })}`
        : '—',
      submittedBy: sheet.submittedBy ?? '—',
      approvedBy: sheet.approvedBy ?? '—',
      ownerName,
      ownerEmployeeId: ownerEmpId,
      rejectedBy: sheet.rejectedBy,
      rejectionReason: sheet.rejectionReason,
      totalHours: sheet.totalHours,
      billableHours: sheet.billableHours,
      nonBillableHours: sheet.nonBillableHours,
      externalNote: sheet.externalNote,
      internalNote: sheet.internalNote,
      lines: sheet.lines.map(toLineDto),
    }));
  }

  /** Scan every week from the timesheet start (Oct 2026) through the week
   *  containing today — the current week is listed too: empty → missed,
   *  with hours → draft, sent back → rejected — and return ONE entry per
   *  week that needs attention:
   *  missed (no timesheet, no lines, or zero hours logged Mon–Fri), draft
   *  (hours logged but the sheet is open/draft, not submitted) or rejected
   *  (the sheet was sent back and must be re-worked). Consecutive flagged
   *  weeks stay separate rows — the dashboard lists each week's Sat–Fri band
   *  individually. Settled weeks (submitted / pending / approved) are never
   *  flagged. The rules live in missedEntries.ts so they can be unit tested
   *  without a repository; the fetched Prisma rows structurally fit
   *  TimesheetWeekSheet (weekStart + status + the Mon–Fri hours on each line). */
  async getMissedEntries(userId: number): Promise<MissedEntryResponseDto[]> {
    /* One query for every sheet from the timesheet start onward (the helper
       filters to the completed weeks) — avoids a per-week round trip. */
    const sheets = await this.tsRepo.findByUserFrom(userId, TIMESHEET_START_WEEK);
    return buildMissedEntries(sheets);
  }

  private toResponse(sheet: Timesheet & { lines?: TimesheetLine[] }): TimesheetResponseDto {
    const lines = (sheet.lines ?? []) as TimesheetLine[];
    return {
      id: sheet.id,
      weekStart: sheet.weekStart,
      status: sheet.status as TimesheetLineStatus,
      externalNote: sheet.externalNote,
      internalNote: sheet.internalNote,
      rejectedBy: sheet.rejectedBy,
      rejectionReason: sheet.rejectionReason,
      totals: computeTotals(lines),
      lines: lines.map(toLineDto),
    };
  }
}
