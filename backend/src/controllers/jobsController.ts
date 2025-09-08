import { Request, Response, NextFunction } from 'express';
import { jobManager } from '../jobs/jobManager';
import logger from '../utils/logger';

export class JobsController {
  async getAllJobsStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const jobsStatus = jobManager.getAllJobsStatus();

      res.status(200).json({
        success: true,
        message: 'Jobs status retrieved successfully',
        data: jobsStatus
      });
    } catch (error) {
      next(error);
    }
  }

  async getJobStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobName } = req.params;
      const jobStatus = jobManager.getJobStatus(jobName);

      if (!jobStatus) {
        return res.status(404).json({
          success: false,
          message: `Job '${jobName}' not found`
        });
      }

      res.status(200).json({
        success: true,
        message: 'Job status retrieved successfully',
        data: jobStatus
      });
    } catch (error) {
      next(error);
    }
  }

  async startJob(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobName } = req.params;

      await jobManager.startJob(jobName);

      res.status(200).json({
        success: true,
        message: `Job '${jobName}' started successfully`
      });
    } catch (error) {
      next(error);
    }
  }

  async stopJob(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobName } = req.params;

      await jobManager.stopJob(jobName);

      res.status(200).json({
        success: true,
        message: `Job '${jobName}' stopped successfully`
      });
    } catch (error) {
      next(error);
    }
  }

  async restartJob(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobName } = req.params;

      await jobManager.restartJob(jobName);

      res.status(200).json({
        success: true,
        message: `Job '${jobName}' restarted successfully`
      });
    } catch (error) {
      next(error);
    }
  }

  async triggerJob(req: Request, res: Response, next: NextFunction) {
    try {
      const { jobName } = req.params;

      logger.info(`[API] Manual trigger requested for job: ${jobName} by user: ${req.user?.email}`);

      const result = await jobManager.triggerManualRun(jobName);

      res.status(200).json({
        success: true,
        message: `Job '${jobName}' triggered successfully`,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async startAllJobs(req: Request, res: Response, next: NextFunction) {
    try {
      await jobManager.startAllJobs();

      res.status(200).json({
        success: true,
        message: 'All jobs started successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  async stopAllJobs(req: Request, res: Response, next: NextFunction) {
    try {
      await jobManager.stopAllJobs();

      res.status(200).json({
        success: true,
        message: 'All jobs stopped successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  async getAvailableJobs(req: Request, res: Response, next: NextFunction) {
    try {
      const jobs = jobManager.getAvailableJobs();

      res.status(200).json({
        success: true,
        message: 'Available jobs retrieved successfully',
        data: jobs
      });
    } catch (error) {
      next(error);
    }
  }
}

export const jobsController = new JobsController();
