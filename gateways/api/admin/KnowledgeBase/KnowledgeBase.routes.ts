import { Router } from 'express';
import { KnowledgeBaseController } from './KnowledgeBase.controller';
import { requireAdmin } from '@serviceops/middleware';

const router = Router();
const controller = new KnowledgeBaseController();

// Reads are available to any authenticated user; writes are admin-only.
router.get('/articles', controller.list);
router.get('/articles/:id', controller.getById);
router.post('/articles', requireAdmin, controller.create);
router.put('/articles/:id', requireAdmin, controller.update);
router.delete('/articles/:id', requireAdmin, controller.delete);

export default router;
