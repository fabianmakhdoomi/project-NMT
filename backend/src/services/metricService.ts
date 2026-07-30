import prisma from '../config/database';
import { ApiError } from '../middleware/errorHandler';

export interface MetricFilters {
  from?: Date;
  to?: Date;
  limit?: number;
  aggregation?: 'raw' | 'hourly' | 'daily';
}

export interface LatencyMetric {
  timestamp: Date;
  latencyMs: number;
}

export interface SnmpMetric {
  timestamp: Date;
  cpuTemp?: number;
  cpuUtil?: number;
  ramUtil?: number;
}

export class MetricService {
  async getLatencyMetrics(nodeId: number, filters: MetricFilters = {}): Promise<LatencyMetric[]> {
    const {
      from,
      to,
      limit = 100,
      aggregation = 'raw'
    } = filters;

    // Verify node exists
    const node = await prisma.node.findUnique({
      where: { id: nodeId }
    });

    if (!node) {
      throw new ApiError('Node not found', 404);
    }

    // Build where clause
    const where: any = {
      nodeId,
      latencyMs: {
        not: null
      }
    };

    if (from || to) {
      where.timestamp = {};
      if (from) {
        where.timestamp.gte = from;
      }
      if (to) {
        where.timestamp.lte = to;
      }
    }

    if (aggregation === 'raw') {
      // Return raw latency data from logs
      const logs = await prisma.log.findMany({
        where,
        select: {
          timestamp: true,
          latencyMs: true
        },
        orderBy: {
          timestamp: 'desc'
        },
        take: Math.min(limit, 1000) // Max 1000 points
      });

      return logs
        .filter(log => log.latencyMs !== null)
        .map(log => ({
          timestamp: log.timestamp,
          latencyMs: log.latencyMs!
        }));
    }

    // For hourly/daily aggregation, we'll use raw SQL for better performance
    const interval = aggregation === 'hourly' ? '1 HOUR' : '1 DAY';
    const dateFormat = aggregation === 'hourly' ? '%Y-%m-%d %H:00:00' : '%Y-%m-%d 00:00:00';

    const query = `
      SELECT 
        STR_TO_DATE(DATE_FORMAT(timestamp, '${dateFormat}'), '%Y-%m-%d %H:%i:%s') as timestamp,
        AVG(latency_ms) as latencyMs
      FROM logs 
      WHERE node_id = ? 
        AND latency_ms IS NOT NULL
        ${from ? 'AND timestamp >= ?' : ''}
        ${to ? 'AND timestamp <= ?' : ''}
      GROUP BY DATE_FORMAT(timestamp, '${dateFormat}')
      ORDER BY timestamp DESC
      LIMIT ?
    `;

    const params: Array<number | Date> = [nodeId];
    if (from) params.push(from);
    if (to) params.push(to);
    params.push(Math.min(limit, 1000));

    const results = await prisma.$queryRawUnsafe(query, ...params) as any[];

    return results.map(row => ({
      timestamp: new Date(row.timestamp),
      latencyMs: parseFloat(row.latencyMs)
    }));
  }

  async getSnmpMetrics(nodeId: number, filters: MetricFilters = {}): Promise<SnmpMetric[]> {
    const {
      from,
      to,
      limit = 100,
      aggregation = 'raw'
    } = filters;

    // Verify node exists and has SNMP enabled
    const node = await prisma.node.findUnique({
      where: { id: nodeId }
    });

    if (!node) {
      throw new ApiError('Node not found', 404);
    }

    if (!node.snmpEnabled) {
      throw new ApiError('SNMP is not enabled for this node', 400);
    }

    // Build where clause
    const where: any = { nodeId };

    if (from || to) {
      where.timestamp = {};
      if (from) {
        where.timestamp.gte = from;
      }
      if (to) {
        where.timestamp.lte = to;
      }
    }

    if (aggregation === 'raw') {
      const metrics = await prisma.snmpMetric.findMany({
        where,
        select: {
          timestamp: true,
          cpuTemp: true,
          cpuUtil: true,
          ramUtil: true
        },
        orderBy: {
          timestamp: 'desc'
        },
        take: Math.min(limit, 1000)
      });

      return metrics.map(metric => ({
        timestamp: metric.timestamp,
        cpuTemp: metric.cpuTemp || undefined,
        cpuUtil: metric.cpuUtil || undefined,
        ramUtil: metric.ramUtil || undefined
      }));
    }

    // For aggregated data
    const interval = aggregation === 'hourly' ? '1 HOUR' : '1 DAY';
    const dateFormat = aggregation === 'hourly' ? '%Y-%m-%d %H:00:00' : '%Y-%m-%d 00:00:00';

    const query = `
      SELECT 
        STR_TO_DATE(DATE_FORMAT(timestamp, '${dateFormat}'), '%Y-%m-%d %H:%i:%s') as timestamp,
        AVG(cpu_temp) as cpuTemp,
        AVG(cpu_util) as cpuUtil,
        AVG(ram_util) as ramUtil
      FROM snmp_metrics 
      WHERE node_id = ?
        ${from ? 'AND timestamp >= ?' : ''}
        ${to ? 'AND timestamp <= ?' : ''}
      GROUP BY DATE_FORMAT(timestamp, '${dateFormat}')
      ORDER BY timestamp DESC
      LIMIT ?
    `;

    const params: Array<number | Date> = [nodeId];
    if (from) params.push(from);
    if (to) params.push(to);
    params.push(Math.min(limit, 1000));

    const results = await prisma.$queryRawUnsafe(query, ...params) as any[];

    return results.map(row => ({
      timestamp: new Date(row.timestamp),
      cpuTemp: row.cpuTemp ? parseFloat(row.cpuTemp) : undefined,
      cpuUtil: row.cpuUtil ? parseFloat(row.cpuUtil) : undefined,
      ramUtil: row.ramUtil ? parseFloat(row.ramUtil) : undefined
    }));
  }

  async createSnmpMetric(nodeId: number, cpuTemp?: number, cpuUtil?: number, ramUtil?: number) {
    // Verify node exists and has SNMP enabled
    const node = await prisma.node.findUnique({
      where: { id: nodeId }
    });

    if (!node) {
      throw new ApiError('Node not found', 404);
    }

    if (!node.snmpEnabled) {
      throw new ApiError('SNMP is not enabled for this node', 400);
    }

    const metric = await prisma.snmpMetric.create({
      data: {
        nodeId,
        cpuTemp,
        cpuUtil,
        ramUtil
      }
    });

    return metric;
  }

  async getMetricsSummary(nodeId: number, hours: number = 24) {
    const fromDate = new Date();
    fromDate.setHours(fromDate.getHours() - hours);

    // Verify node exists
    const node = await prisma.node.findUnique({
      where: { id: nodeId }
    });

    if (!node) {
      throw new ApiError('Node not found', 404);
    }

    const [latencyStats, snmpStats] = await Promise.all([
      // Latency statistics
      prisma.log.aggregate({
        where: {
          nodeId,
          timestamp: {
            gte: fromDate
          },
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
        },
        _count: {
          latencyMs: true
        }
      }),

      // SNMP statistics (only if SNMP is enabled)
      node.snmpEnabled ? prisma.snmpMetric.aggregate({
        where: {
          nodeId,
          timestamp: {
            gte: fromDate
          }
        },
        _avg: {
          cpuTemp: true,
          cpuUtil: true,
          ramUtil: true
        },
        _min: {
          cpuTemp: true,
          cpuUtil: true,
          ramUtil: true
        },
        _max: {
          cpuTemp: true,
          cpuUtil: true,
          ramUtil: true
        },
        _count: {
          cpuTemp: true
        }
      }) : null
    ]);

    return {
      period: `${hours}h`,
      latency: {
        average: latencyStats._avg.latencyMs,
        minimum: latencyStats._min.latencyMs,
        maximum: latencyStats._max.latencyMs,
        count: latencyStats._count.latencyMs
      },
      snmp: node.snmpEnabled && snmpStats ? {
        cpuTemp: {
          average: snmpStats._avg.cpuTemp,
          minimum: snmpStats._min.cpuTemp,
          maximum: snmpStats._max.cpuTemp
        },
        cpuUtil: {
          average: snmpStats._avg.cpuUtil,
          minimum: snmpStats._min.cpuUtil,
          maximum: snmpStats._max.cpuUtil
        },
        ramUtil: {
          average: snmpStats._avg.ramUtil,
          minimum: snmpStats._min.ramUtil,
          maximum: snmpStats._max.ramUtil
        },
        count: snmpStats._count.cpuTemp
      } : null
    };
  }

  async deleteOldMetrics(olderThanDays: number = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const result = await prisma.snmpMetric.deleteMany({
      where: {
        timestamp: {
          lt: cutoffDate
        }
      }
    });

    return { deletedCount: result.count };
  }

  async getAllNodeMetricsSummary() {
    const nodes = await prisma.node.findMany({
      select: {
        id: true,
        name: true,
        ip: true,
        status: true,
        snmpEnabled: true
      }
    });

    const summaries = await Promise.all(
      nodes.map(async (node) => {
        try {
          const summary = await this.getMetricsSummary(node.id, 24);
          return {
            node: {
              id: node.id,
              name: node.name,
              ip: node.ip,
              status: node.status
            },
            metrics: summary
          };
        } catch (error) {
          return {
            node: {
              id: node.id,
              name: node.name,
              ip: node.ip,
              status: node.status
            },
            metrics: null,
            error: 'Failed to load metrics'
          };
        }
      })
    );

    return summaries;
  }
}

export const metricService = new MetricService();
