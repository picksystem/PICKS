import { Request, Response } from 'express';

const DAY_KEYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
type DayKey = (typeof DAY_KEYS)[number];

const DAY_SELECT = { userId: true, dayKey: true, hours: true } as const;

/**
 * User-specific daily-hour overrides ("User specific daily hours"). One row
 * per user per weekday; an absent row means the AdminControls global default
 * applies. Admin-managed — the routes apply requireAdmin before dispatching.
 */
export class DailyHoursController {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(private prisma: any) {}

  /** GET /api/admin/daily-hours?userId=<id> — that user's overrides. */
  get = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = Number(req.query.userId);
      if (!Number.isInteger(userId) || userId <= 0) {
        res.status(400).json({ message: 'userId query param is required' });
        return;
      }
      const data = await this.prisma.userDailyHours.findMany({
        where: { userId },
        select: DAY_SELECT,
      });
      res.json({ data, message: 'User daily hours retrieved' });
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch user daily hours' });
    }
  };

  /**
   * PUT /api/admin/daily-hours  body { userId, hours: Record<dayKey, number> }
   * Upserts one row per day present in `hours`; absent days are cleared so
   * the stored set always mirrors what the client last sent.
   */
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const { hours } = req.body as { userId?: unknown; hours?: Record<string, unknown> };
      const uid = Number(req.body.userId);
      if (!Number.isInteger(uid) || uid <= 0) {
        res.status(400).json({ message: 'userId is required' });
        return;
      }
      if (typeof hours !== 'object' || hours === null || Array.isArray(hours)) {
        res.status(400).json({
          message: 'hours must be an object keyed by day (monday..sunday)',
        });
        return;
      }

      const entries = DAY_KEYS.filter((dayKey: DayKey) => typeof hours[dayKey] === 'number');
      if (entries.length === 0) {
        res.status(400).json({ message: 'hours must contain at least one valid day key' });
        return;
      }

      // Delete-then-create per user so days omitted from the payload are
      // dropped rather than left stale.
      await this.prisma.userDailyHours.deleteMany({
        where: { userId: uid, dayKey: { in: entries } },
      });
      const { count } = await this.prisma.userDailyHours.createMany({
        data: entries.map((dayKey: DayKey) => ({
          userId: uid,
          dayKey,
          hours: Number(hours[dayKey]),
        })),
      });
      const created = await this.prisma.userDailyHours.findMany({
        where: { userId: uid, dayKey: { in: entries } },
        select: DAY_SELECT,
      });
      res.json({ data: created, message: `User daily hours updated (${count} rows)` });
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to update user daily hours' });
    }
  };
}
