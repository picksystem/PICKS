import { Router } from 'express';
import { DashboardWidgetController } from './DashboardWidget.controller';
import { DashboardWidgetService } from './DashboardWidget.service';
import { DashboardWidgetRepository } from './DashboardWidget.repository';

// Dependency injection
const repository = new DashboardWidgetRepository();
const service = new DashboardWidgetService(repository);
const controller = new DashboardWidgetController(service);

const router = Router();

// Page-scoped listing first (query-param based, so it must precede "/:id").
router.get('/', controller.listByPage);
router.get('/:id', controller.getById);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

export default router;
