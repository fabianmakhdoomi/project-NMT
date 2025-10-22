import logger from '../utils/logger';
import { pingJob } from './pingJob';
import { snmpJob } from './snmpJob';
import { dataCleanupJob } from './dataCleanupJob';
import { emailNotificationJob } from './emailNotificationJob';

export interface JobStatus {
  name: string;
  isRunning: boolean;
  details?: any;
}

export class JobManager {
  private jobs = new Map<string, any>();

  constructor() {
    // Register all available jobs
    this.jobs.set('ping', pingJob);
    this.jobs.set('snmp', snmpJob);
    this.jobs.set('cleanup', dataCleanupJob);
    this.jobs.set('email-notifications', emailNotificationJob);
  }

  async startAllJobs() {
    logger.info('[JOB MANAGER] Starting all background jobs');

    try {
      await pingJob.start();
      await snmpJob.start();
      await dataCleanupJob.start();
      await emailNotificationJob.start();

      logger.info('[JOB MANAGER] All background jobs started successfully');
    } catch (error) {
      logger.error('[JOB MANAGER] Error starting background jobs:', error);
      throw error;
    }
  }

  async stopAllJobs() {
    logger.info('[JOB MANAGER] Stopping all background jobs');

    try {
      await pingJob.stop();
      await snmpJob.stop();
      await dataCleanupJob.stop();
      await emailNotificationJob.stop();

      logger.info('[JOB MANAGER] All background jobs stopped successfully');
    } catch (error) {
      logger.error('[JOB MANAGER] Error stopping background jobs:', error);
      throw error;
    }
  }

  async startJob(jobName: string) {
    const job = this.jobs.get(jobName);
    if (!job) {
      throw new Error(`Job '${jobName}' not found`);
    }

    await job.start();
    logger.info(`[JOB MANAGER] Started job: ${jobName}`);
  }

  async stopJob(jobName: string) {
    const job = this.jobs.get(jobName);
    if (!job) {
      throw new Error(`Job '${jobName}' not found`);
    }

    await job.stop();
    logger.info(`[JOB MANAGER] Stopped job: ${jobName}`);
  }

  async restartJob(jobName: string) {
    const job = this.jobs.get(jobName);
    if (!job) {
      throw new Error(`Job '${jobName}' not found`);
    }

    await job.stop();
    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
    await job.start();
    
    logger.info(`[JOB MANAGER] Restarted job: ${jobName}`);
  }

  getJobStatus(jobName: string): JobStatus | null {
    const job = this.jobs.get(jobName);
    if (!job) {
      return null;
    }

    return {
      name: jobName,
      isRunning: job.getStatus().isRunning,
      details: job.getStatus()
    };
  }

  getAllJobsStatus(): JobStatus[] {
    const statuses: JobStatus[] = [];

    for (const [name, job] of this.jobs.entries()) {
      statuses.push({
        name,
        isRunning: job.getStatus().isRunning,
        details: job.getStatus()
      });
    }

    return statuses;
  }

  async triggerManualRun(jobName: string): Promise<any> {
    const job = this.jobs.get(jobName);
    if (!job) {
      throw new Error(`Job '${jobName}' not found`);
    }

    logger.info(`[JOB MANAGER] Manual trigger requested for job: ${jobName}`);

    switch (jobName) {
      case 'ping':
        return await pingJob.triggerManualPing();
      case 'snmp':
        return await snmpJob.triggerManualSnmp();
      case 'cleanup':
        return await dataCleanupJob.triggerManualCleanup();
      default:
        throw new Error(`Manual trigger not supported for job: ${jobName}`);
    }
  }

  getAvailableJobs(): string[] {
    return Array.from(this.jobs.keys());
  }

  async gracefulShutdown() {
    logger.info('[JOB MANAGER] Initiating graceful shutdown of all jobs');

    const shutdownPromises = Array.from(this.jobs.values()).map(async (job) => {
      try {
        await job.stop();
      } catch (error) {
        logger.error(`[JOB MANAGER] Error stopping job during shutdown:`, error);
      }
    });

    await Promise.allSettled(shutdownPromises);
    logger.info('[JOB MANAGER] Graceful shutdown completed');
  }
}

export const jobManager = new JobManager();
