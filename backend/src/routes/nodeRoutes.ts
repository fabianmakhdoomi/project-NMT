import { Router } from 'express';
import { nodeController } from '../controllers/nodeController';
import { authenticateToken } from '../middleware/auth';
import { requireAdmin } from '../middleware/roles';

const router = Router();

// All node routes require authentication
router.use(authenticateToken);

// Public routes (for authenticated users)
router.get('/', nodeController.getAllNodes.bind(nodeController));
router.get('/stats', nodeController.getNodeStatistics.bind(nodeController));
router.get('/:id', nodeController.getNodeById.bind(nodeController));

// SNMP-specific routes for frontend compatibility
router.put('/:id/snmp', requireAdmin, nodeController.updateNodeSnmp.bind(nodeController));

// Admin-only routes
router.post('/', requireAdmin, nodeController.createNode.bind(nodeController));
router.put('/:id', requireAdmin, nodeController.updateNode.bind(nodeController));
router.delete('/:id', requireAdmin, nodeController.deleteNode.bind(nodeController));

export default router;
