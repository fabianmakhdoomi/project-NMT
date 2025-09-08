import { Router } from 'express';
import { logController } from '../controllers/logController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// All log routes require authentication
router.use(authenticateToken);

// Log routes
router.get('/', logController.getLogs.bind(logController));
router.get('/stats', logController.getLogStatistics.bind(logController));
router.get('/node/:nodeId', logController.getRecentLogsByNode.bind(logController));
router.get('/:id', logController.getLogById.bind(logController));

export default router;
