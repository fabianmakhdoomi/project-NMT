import { Router } from 'express';
import { metricController } from '../controllers/metricController';
import { authenticateToken } from '../middleware/auth';
import { requireAdmin } from '../middleware/roles';

const router = Router();

// All metric routes require authentication
router.use(authenticateToken);

// Public routes (for authenticated users)
router.get('/summary', metricController.getAllNodeMetricsSummary.bind(metricController));
router.get('/:nodeId/latency', metricController.getLatencyMetrics.bind(metricController));
router.get('/:nodeId/snmp', metricController.getSnmpMetrics.bind(metricController));
router.get('/:nodeId/summary', metricController.getMetricsSummary.bind(metricController));

// Admin-only routes (for creating test metrics)
router.post('/:nodeId/snmp', requireAdmin, metricController.createSnmpMetric.bind(metricController));

export default router;
