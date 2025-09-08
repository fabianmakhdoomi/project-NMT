import { Router } from 'express';
import { settingsController } from '../controllers/settingsController';
import { authenticateToken } from '../middleware/auth';
import { requireAdmin } from '../middleware/roles';

const router = Router();

// All settings routes require authentication
router.use(authenticateToken);

// Public routes (for authenticated users)
router.get('/app', settingsController.getApplicationSettings.bind(settingsController));
router.get('/snmp', settingsController.getSnmpSettings.bind(settingsController));
router.get('/ping', settingsController.getPingSettings.bind(settingsController));
router.get('/', settingsController.getAllSettings.bind(settingsController));
router.get('/:key', settingsController.getSettingByKey.bind(settingsController));

// Admin-only routes
router.put('/', requireAdmin, settingsController.updatePingSettings.bind(settingsController)); // Add general settings route
router.put('/ping', requireAdmin, settingsController.updatePingSettings.bind(settingsController)); // Add ping settings route
router.put('/snmp', requireAdmin, settingsController.updateSnmpSettings.bind(settingsController));
router.put('/batch', requireAdmin, settingsController.updateMultipleSettings.bind(settingsController));
router.put('/:key', requireAdmin, settingsController.updateSetting.bind(settingsController));
router.delete('/:key', requireAdmin, settingsController.deleteSetting.bind(settingsController));
router.post('/reset', requireAdmin, settingsController.resetToDefaults.bind(settingsController));

export default router;