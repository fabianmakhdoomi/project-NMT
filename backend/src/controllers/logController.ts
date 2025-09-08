import { Request, Response, NextFunction } from 'express';
import { logService } from '../services/logService';
import { NodeStatus } from '@prisma/client';

export class LogController {
  async getLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        nodeId,
        status,
        from,
        to,
        page,
        limit
      } = req.query;

      // Parse and validate query parameters
      const filters: any = {};

      if (nodeId) {
        const parsedNodeId = parseInt(nodeId as string, 10);
        if (isNaN(parsedNodeId)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid nodeId parameter'
          });
        }
        filters.nodeId = parsedNodeId;
      }

      if (status) {
        if (!['ONLINE', 'OFFLINE'].includes(status as string)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid status parameter. Must be ONLINE or OFFLINE'
          });
        }
        filters.status = status as NodeStatus;
      }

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

      if (page) {
        const parsedPage = parseInt(page as string, 10);
        if (isNaN(parsedPage) || parsedPage < 1) {
          return res.status(400).json({
            success: false,
            message: 'Invalid page parameter'
          });
        }
        filters.page = parsedPage;
      }

      if (limit) {
        const parsedLimit = parseInt(limit as string, 10);
        if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
          return res.status(400).json({
            success: false,
            message: 'Invalid limit parameter. Must be between 1 and 100'
          });
        }
        filters.limit = parsedLimit;
      }

      const result = await logService.getLogs(filters);

      // Transform logs for frontend compatibility
      const transformedLogs = result.data.map((log: any) => ({
        ts: log.timestamp || log.createdAt,
        nodeIp: log.node?.ip || log.nodeIp || '',
        nodeName: log.node?.name || log.nodeName || '',
        status: (log.status || 'OFFLINE').toLowerCase(),
        latencyMs: log.latencyMs,
        message: log.message || ''
      }));

      res.status(200).json({
        success: true,
        message: 'Logs retrieved successfully',
        logs: transformedLogs,
        pagination: result.pagination
      });
    } catch (error) {
      next(error);
    }
  }

  async getLogById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const logId = parseInt(id, 10);

      if (isNaN(logId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid log ID'
        });
      }

      const log = await logService.getLogById(logId);

      res.status(200).json({
        success: true,
        message: 'Log retrieved successfully',
        data: log
      });
    } catch (error) {
      next(error);
    }
  }

  async getLogStatistics(req: Request, res: Response, next: NextFunction) {
    try {
      const { nodeId } = req.query;

      let parsedNodeId: number | undefined;
      if (nodeId) {
        parsedNodeId = parseInt(nodeId as string, 10);
        if (isNaN(parsedNodeId)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid nodeId parameter'
          });
        }
      }

      const stats = await logService.getLogStatistics(parsedNodeId);

      res.status(200).json({
        success: true,
        message: 'Log statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  async getRecentLogsByNode(req: Request, res: Response, next: NextFunction) {
    try {
      const { nodeId } = req.params;
      const { limit } = req.query;

      const parsedNodeId = parseInt(nodeId, 10);
      if (isNaN(parsedNodeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid node ID'
        });
      }

      let parsedLimit = 10;
      if (limit) {
        parsedLimit = parseInt(limit as string, 10);
        if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
          return res.status(400).json({
            success: false,
            message: 'Invalid limit parameter. Must be between 1 and 50'
          });
        }
      }

      const logs = await logService.getRecentLogsByNode(parsedNodeId, parsedLimit);

      res.status(200).json({
        success: true,
        message: 'Recent logs retrieved successfully',
        data: logs
      });
    } catch (error) {
      next(error);
    }
  }
}

export const logController = new LogController();