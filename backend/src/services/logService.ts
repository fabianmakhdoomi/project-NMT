import prisma from '../config/database';
import { NodeStatus } from '@prisma/client';
import { ApiError } from '../middleware/errorHandler';

export interface LogFilters {
  nodeId?: number;
  status?: NodeStatus;
  from?: Date;
  to?: Date;
  page?: number;
  limit?: number;
}

export class LogService {
  async getLogs(filters: LogFilters = {}) {
    const {
      nodeId,
      status,
      from,
      to,
      page = 1,
      limit = 50
    } = filters;

    // Validate pagination
    const pageNum = Math.max(1, page);
    const limitNum = Math.min(Math.max(1, limit), 100); // Max 100 logs per page
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where: any = {};
    
    if (nodeId) {
      where.nodeId = nodeId;
    }
    
    if (status) {
      where.status = status;
    }
    
    if (from || to) {
      where.timestamp = {};
      if (from) {
        where.timestamp.gte = from;
      }
      if (to) {
        where.timestamp.lte = to;
      }
    }

    // Get logs with pagination
    const [logs, total] = await Promise.all([
      prisma.log.findMany({
        where,
        include: {
          node: {
            select: {
              id: true,
              name: true,
              ip: true
            }
          }
        },
        orderBy: {
          timestamp: 'desc'
        },
        skip,
        take: limitNum
      }),
      prisma.log.count({ where })
    ]);

    const totalPages = Math.ceil(total / limitNum);

    return {
      data: logs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1
      }
    };
  }

  async getLogById(id: number) {
    const log = await prisma.log.findUnique({
      where: { id },
      include: {
        node: {
          select: {
            id: true,
            name: true,
            ip: true
          }
        }
      }
    });

    if (!log) {
      throw new ApiError('Log entry not found', 404);
    }

    return log;
  }

  async createLog(nodeId: number, status: NodeStatus, latencyMs?: number, message?: string) {
    // Verify node exists
    const node = await prisma.node.findUnique({
      where: { id: nodeId }
    });

    if (!node) {
      throw new ApiError('Node not found', 404);
    }

    const log = await prisma.log.create({
      data: {
        nodeId,
        status,
        latencyMs,
        message
      },
      include: {
        node: {
          select: {
            id: true,
            name: true,
            ip: true
          }
        }
      }
    });

    return log;
  }

  async getLogStatistics(nodeId?: number) {
    const where: any = nodeId ? { nodeId } : {};

    const [statusStats, latencyStats] = await Promise.all([
      // Status distribution
      prisma.log.groupBy({
        by: ['status'],
        where,
        _count: {
          status: true
        }
      }),
      // Latency statistics
      prisma.log.aggregate({
        where: {
          ...where,
          latencyMs: {
            not: null
          }
        },
        _avg: {
          latencyMs: true
        },
        _min: {
          latencyMs: true
        },
        _max: {
          latencyMs: true
        }
      })
    ]);

    const totalLogs = await prisma.log.count({ where });

    return {
      total: totalLogs,
      statusDistribution: {
        online: statusStats.find(s => s.status === 'ONLINE')?._count.status || 0,
        offline: statusStats.find(s => s.status === 'OFFLINE')?._count.status || 0
      },
      latency: {
        average: latencyStats._avg.latencyMs,
        minimum: latencyStats._min.latencyMs,
        maximum: latencyStats._max.latencyMs
      }
    };
  }

  async deleteOldLogs(olderThanDays: number = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const result = await prisma.log.deleteMany({
      where: {
        timestamp: {
          lt: cutoffDate
        }
      }
    });

    return { deletedCount: result.count };
  }

  async getRecentLogsByNode(nodeId: number, limit: number = 10) {
    const logs = await prisma.log.findMany({
      where: { nodeId },
      orderBy: {
        timestamp: 'desc'
      },
      take: limit,
      select: {
        id: true,
        timestamp: true,
        status: true,
        latencyMs: true,
        message: true
      }
    });

    return logs;
  }
}

export const logService = new LogService();
