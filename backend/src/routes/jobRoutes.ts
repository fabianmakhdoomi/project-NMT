import { Router } from 'express';
import { jobsController } from '../controllers/jobsController';
import { authenticateToken } from '../middleware/auth';
import { requireAdmin } from '../middleware/roles';

const router = Router();

// All job routes require admin authentication
router.use(authenticateToken);
router.use(requireAdmin);

// Job management routes
router.get('/', jobsController.getAllJobsStatus.bind(jobsController));
router.get('/available', jobsController.getAvailableJobs.bind(jobsController));
router.get('/:jobName', jobsController.getJobStatus.bind(jobsController));

// Job control routes
router.post('/start-all', jobsController.startAllJobs.bind(jobsController));
router.post('/stop-all', jobsController.stopAllJobs.bind(jobsController));
router.post('/:jobName/start', jobsController.startJob.bind(jobsController));
router.post('/:jobName/stop', jobsController.stopJob.bind(jobsController));
router.post('/:jobName/restart', jobsController.restartJob.bind(jobsController));
router.post('/:jobName/trigger', jobsController.triggerJob.bind(jobsController));

export default router;
