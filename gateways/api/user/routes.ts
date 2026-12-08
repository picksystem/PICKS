import { Router } from 'express';

import notFoundRoutes from './NotFound/NotFound.routes';
import timesheetRoutes from './Timesheet/Timesheet.routes';
import leaveRoutes from './Leave/Leave.routes';
import dashboardPageRoutes from './DashboardPage/DashboardPage.routes';
import { USER_PATHS } from '@serviceops/constants';

const router = Router();

router.use(`/${USER_PATHS.NOT_FOUND}`, notFoundRoutes);
router.use(`/${USER_PATHS.TIMESHEET}`, timesheetRoutes);
router.use(`/${USER_PATHS.LEAVE}`, leaveRoutes);
router.use(`/${USER_PATHS.DASHBOARD_PAGE}`, dashboardPageRoutes);

export default router;
