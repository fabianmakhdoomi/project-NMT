import prisma from '../config/database';
import logger from '../utils/logger';
import { settingsService } from '../services/settingsService';

export interface CleanupResult {
  logsDeleted: number;
  metricsDeleted: number;
  totalDeleted: number;
}

export class DataCleanupJob {
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;

  async start() {
    if (this.isRunning) {
      logger.warn('[CLEANUP JOB] Job is already running');
      return;
    }

    this.isRunning = true;
    logger.info('[CLEANUP JOB] Starting data cleanup job');

    // Schedule to run daily at 2 AM
    await this.scheduleNextRun();
  }

  async stop() {
    if (!this.isRunning) {
      logger.warn('[CLEANUP JOB] Job is not running');
      return;
    }

    this.isRunning = false;
    
    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }

    logger.info('[CLEANUP JOB] Data cleanup job stopped');
  }

  private async scheduleNextRun() {
    if (!this.isRunning) return;

    try {
      // Calculate time until next 2 AM
      const now = new Date();
      const next2AM = new Date(now);
      next2AM.setHours(2, 0, 0, 0);

      // If 2 AM has passed today, schedule for tomorrow
      if (next2AM <= now) {
        next2AM.setDate(next2AM.getDate() + 1);
      }

      const msUntil2AM = next2AM.getTime() - now.getTime();

      this.intervalId = setTimeout(async () => {
        await this.runCleanup();
        await this.scheduleNextRun();
      }, msUntil2AM);

      logger.debug(`[CLEANUP JOB] Next cleanup scheduled for: ${next2AM.toISOString()}`);
    } catch (error) {
      logger.error('[CLEANUP JOB] Error scheduling next run:', error);
      // Fallback to 24 hours
      this.intervalId = setTimeout(async () => {
        await this.runCleanup();
        await this.scheduleNextRun();
      }, 24 * 60 * 60 * 1000);
    }
  }

  private async runCleanup(): Promise<CleanupResult> {
    if (!this.isRunning) {
      return { logsDeleted: 0, metricsDeleted: 0, totalDeleted: 0 };
    }

    try {
      logger.job('Starting data cleanup');

      // Get retention settings
      const settings = await settingsService.getAllSettings();
      const logRetentionDays = parseInt(settings.settings.log_retention_days || '30', 10);
      const metricRetentionDays = parseInt(settings.settings.metric_retention_days || '30', 10);

      // Calculate cutoff dates
      const logCutoffDate = new Date();
      logCutoffDate.setDate(logCutoffDate.getDate() - logRetentionDays);

      const metricCutoffDate = new Date();
      metricCutoffDate.setDate(metricCutoffDate.getDate() - metricRetentionDays);

      logger.debug(`[CLEANUP JOB] Deleting logs older than: ${logCutoffDate.toISOString()}`);
      logger.debug(`[CLEANUP JOB] Deleting metrics older than: ${metricCutoffDate.toISOString()}`);

      // Delete old logs
      const logsDeleted = await prisma.log.deleteMany({
        where: {
          timestamp: {
            lt: logCutoffDate
          }
        }
      });

      // Delete old metrics
      const metricsDeleted = await prisma.snmpMetric.deleteMany({
        where: {
          timestamp: {
            lt: metricCutoffDate
          }
        }
      });

      const result: CleanupResult = {
        logsDeleted: logsDeleted.count,
        metricsDeleted: metricsDeleted.count,
        totalDeleted: logsDeleted.count + metricsDeleted.count
      };

      logger.job(`Cleanup completed: ${result.logsDeleted} logs, ${result.metricsDeleted} metrics deleted`);

      return result;

    } catch (error) {
      logger.error('[CLEANUP JOB] Error during cleanup:', error);
      return { logsDeleted: 0, metricsDeleted: 0, totalDeleted: 0 };
    }
  }

  // Manual trigger for testing
  async triggerManualCleanup(): Promise<CleanupResult> {
    logger.info('[CLEANUP JOB] Manual cleanup trigger requested');
    return await this.runCleanup();
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      nextRun: this.intervalId ? 'Scheduled' : 'Not scheduled'
    };
  }

  // Get cleanup statistics
  async getCleanupStats(): Promise<{
    totalLogs: number;
    totalMetrics: number;
    oldestLog: Date | null;
    oldestMetric: Date | null;
  }> {
    const [totalLogs, totalMetrics, oldestLog, oldestMetric] = await Promise.all([
      prisma.log.count(),
      prisma.snmpMetric.count(),
      prisma.log.findFirst({
        orderBy: { timestamp: 'asc' },
        select: { timestamp: true }
      }),
      prisma.snmpMetric.findFirst({
        orderBy: { timestamp: 'asc' },
        select: { timestamp: true }
      })
    ]);

    return {
      totalLogs,
      totalMetrics,
      oldestLog: oldestLog?.timestamp || null,
      oldestMetric: oldestMetric?.timestamp || null
    };
  }
}

export const dataCleanupJob = new DataCleanupJob();
