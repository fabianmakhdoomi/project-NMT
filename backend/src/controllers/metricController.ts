import { Request, Response, NextFunction } from 'express';
import { metricService } from '../services/metricService';

export class MetricController {
  async getLatencyMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const { nodeId } = req.params;
      const {
        from,
        to,
        limit,
        aggregation
      } = req.query;

      const parsedNodeId = parseInt(nodeId, 10);
      if (isNaN(parsedNodeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid node ID'
        });
      }

      // Parse filters
      const filters: any = {};

      if (from) {
        const fromDate = new Date(from as string);
        if (isNaN(fromDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid from date parameter'
          });
        }
        filters.from = fromDate;
      }

      if (to) {
        const toDate = new Date(to as string);
        if (isNaN(toDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid to date parameter'
          });
        }
        filters.to = toDate;
      }

      if (limit) {
        const parsedLimit = parseInt(limit as string, 10);
        if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 1000) {
          return res.status(400).json({
            success: false,
            message: 'Invalid limit parameter. Must be between 1 and 1000'
          });
        }
        filters.limit = parsedLimit;
      }

      if (aggregation) {
        if (!['raw', 'hourly', 'daily'].includes(aggregation as string)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid aggregation parameter. Must be raw, hourly, or daily'
          });
        }
        filters.aggregation = aggregation;
      }

      const metrics = await metricService.getLatencyMetrics(parsedNodeId, filters);

      res.status(200).json({
        success: true,
        message: 'Latency metrics retrieved successfully',
        data: metrics
      });
    } catch (error) {
      next(error);
    }
  }

  async getSnmpMetrics(req: Request, res: Response, next: NextFunction) {
    try {
      const { nodeId } = req.params;
      const {
        from,
        to,
        limit,
        aggregation
      } = req.query;

      const parsedNodeId = parseInt(nodeId, 10);
      if (isNaN(parsedNodeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid node ID'
        });
      }

      // Parse filters
      const filters: any = {};

      if (from) {
        const fromDate = new Date(from as string);
        if (isNaN(fromDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid from date parameter'
          });
        }
        filters.from = fromDate;
      }

      if (to) {
        const toDate = new Date(to as string);
        if (isNaN(toDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid to date parameter'
          });
        }
        filters.to = toDate;
      }

      if (limit) {
        const parsedLimit = parseInt(limit as string, 10);
        if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 1000) {
          return res.status(400).json({
            success: false,
            message: 'Invalid limit parameter. Must be between 1 and 1000'
          });
        }
        filters.limit = parsedLimit;
      }

      if (aggregation) {
        if (!['raw', 'hourly', 'daily'].includes(aggregation as string)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid aggregation parameter. Must be raw, hourly, or daily'
          });
        }
        filters.aggregation = aggregation;
      }

      const metrics = await metricService.getSnmpMetrics(parsedNodeId, filters);

      res.status(200).json({
        success: true,
        message: 'SNMP metrics retrieved successfully',
        data: metrics
      });
    } catch (error) {
      next(error);
    }
  }

  async getMetricsSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const { nodeId } = req.params;
      const { hours } = req.query;

      const parsedNodeId = parseInt(nodeId, 10);
      if (isNaN(parsedNodeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid node ID'
        });
      }

      let parsedHours = 24;
      if (hours) {
        parsedHours = parseInt(hours as string, 10);
        if (isNaN(parsedHours) || parsedHours < 1 || parsedHours > 168) { // Max 7 days
          return res.status(400).json({
            success: false,
            message: 'Invalid hours parameter. Must be between 1 and 168'
          });
        }
      }

      const summary = await metricService.getMetricsSummary(parsedNodeId, parsedHours);

      res.status(200).json({
        success: true,
        message: 'Metrics summary retrieved successfully',
        data: summary
      });
    } catch (error) {
      next(error);
    }
  }

  async getAllNodeMetricsSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const summaries = await metricService.getAllNodeMetricsSummary();

      res.status(200).json({
        success: true,
        message: 'All node metrics summaries retrieved successfully',
        data: summaries
      });
    } catch (error) {
      next(error);
    }
  }

  async createSnmpMetric(req: Request, res: Response, next: NextFunction) {
    try {
      const { nodeId } = req.params;
      const { cpuTemp, cpuUtil, ramUtil } = req.body;

      const parsedNodeId = parseInt(nodeId, 10);
      if (isNaN(parsedNodeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid node ID'
        });
      }

      // Validate metric values
      const validateMetric = (value: any, name: string, min: number, max: number) => {
        if (value !== undefined && value !== null) {
          const parsed = parseFloat(value);
          if (isNaN(parsed) || parsed < min || parsed > max) {
            throw new Error(`Invalid ${name}: must be between ${min} and ${max}`);
          }
          return parsed;
        }
        return undefined;
      };

      const validatedCpuTemp = validateMetric(cpuTemp, 'CPU temperature', -50, 150);
      const validatedCpuUtil = validateMetric(cpuUtil, 'CPU utilization', 0, 100);
      const validatedRamUtil = validateMetric(ramUtil, 'RAM utilization', 0, 100);

      if (!validatedCpuTemp && !validatedCpuUtil && !validatedRamUtil) {
        return res.status(400).json({
          success: false,
          message: 'At least one metric value must be provided'
        });
      }

      const metric = await metricService.createSnmpMetric(
        parsedNodeId,
        validatedCpuTemp,
        validatedCpuUtil,
        validatedRamUtil
      );

      res.status(201).json({
        success: true,
        message: 'SNMP metric created successfully',
        data: metric
      });
    } catch (error) {
      next(error);
    }
  }
}

export const metricController = new MetricController();
