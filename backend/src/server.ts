import app from './app';
import config from './config/config';
import prisma from './config/database';
import logger from './utils/logger';
import { jobManager } from './jobs/jobManager';
import { settingsService } from './services/settingsService';

async function startServer() {
  try {
    // Test database connection
    await prisma.$connect();
    logger.info('Database connected successfully');

    // Initialize default settings
    try {
      await settingsService.ensurePingSettingsExist();
      logger.info('Default ping settings initialized');
    } catch (error) {
      logger.error('Failed to initialize default settings:', error);
      // Don't fail server startup if settings initialization fails
    }

    // Start the server
    const server = app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port}`);
      logger.info(`Environment: ${config.nodeEnv}`);
      logger.info(`API URL: http://localhost:${config.port}/api`);
      logger.info(`Health check: http://localhost:${config.port}/api/health`);
      logger.info(`API Docs: http://localhost:${config.port}/api/docs`);
    });

    // Start background jobs
    if (config.nodeEnv !== 'test') {
      try {
        await jobManager.startAllJobs();
        logger.info('Background jobs started successfully');
      } catch (error) {
        logger.error('Failed to start background jobs:', error);
        // Don't fail server startup if jobs fail
      }
    }

    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      logger.warn(`Received ${signal}. Starting graceful shutdown...`);
      
      // Stop background jobs first
      if (config.nodeEnv !== 'test') {
        try {
          await jobManager.gracefulShutdown();
          logger.info('Background jobs stopped');
        } catch (error) {
          logger.error('Error stopping background jobs:', error);
        }
      }
      
      server.close(async () => {
        logger.info('HTTP server closed');
        
        try {
          await prisma.$disconnect();
          logger.info('Database connection closed');
          process.exit(0);
        } catch (error) {
          logger.error('Error during database disconnect:', error);
          process.exit(1);
        }
      });

      // Force close after 10 seconds
      setTimeout(() => {
        logger.error('Forcing shutdown after 10 seconds');
        process.exit(1);
      }, 10000);
    };

    // Listen for termination signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Start the server
startServer();