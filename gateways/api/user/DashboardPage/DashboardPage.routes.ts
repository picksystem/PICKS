import { Router } from 'express';
import { DashboardPageController } from './DashboardPage.controller';
import { DashboardPageService } from './DashboardPage.service';
import { DashboardPageRepository } from './DashboardPage.repository';

// Dependency injection
const repository = new DashboardPageRepository();
const service = new DashboardPageService(repository);
const controller = new DashboardPageController(service);

const router = Router();

router.get('/', controller.getAll);
router.get('/search', controller.search);
router.get('/:id', controller.getById);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

export default router;
