import { Router } from 'express';
import { prisma } from '@serviceops/database';
import { requireAdmin } from '@serviceops/middleware';
import { DailyHoursController } from './DailyHours.controller';

const controller = new DailyHoursController(prisma);
const router = Router();

// Both reads and writes are admin-only — daily-hour overrides are an
// admin-managed configuration surface.
router.get('/', requireAdmin, controller.get);
router.put('/', requireAdmin, controller.update);

export default router;
