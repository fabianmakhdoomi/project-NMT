import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import authRoutes from './authRoutes';
import nodeRoutes from './nodeRoutes';
import logRoutes from './logRoutes';
import metricRoutes from './metricRoutes';
import settingsRoutes from './settingsRoutes';
import jobRoutes from './jobRoutes';
import swaggerSpec, { getOpenApiSpec } from '../utils/swagger';
import { responseTransformer } from '../middleware/responseTransformer';

const router = Router();

// Apply response transformer to all API routes
router.use(responseTransformer);

// Mount all route modules
router.use('/auth', authRoutes);
router.use('/nodes', nodeRoutes);
router.use('/logs', logRoutes);
router.use('/metrics', metricRoutes);
router.use('/settings', settingsRoutes);
router.use('/jobs', jobRoutes);

// API Documentation
router.get('/docs.json', getOpenApiSpec);
router.use('/docs', swaggerUi.serve);
router.get('/docs', swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'NMS API Documentation',
  customfavIcon: '/favicon.ico',
  customCss: '.swagger-ui .topbar { display: none }',
  explorer: true
}));

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

export default router;
