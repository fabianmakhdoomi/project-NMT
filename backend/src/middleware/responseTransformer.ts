import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';

// Middleware to transform backend responses to match frontend expectations
export const responseTransformer = (req: Request, res: Response, next: NextFunction) => {
  const originalJson = res.json;

  res.json = function (body: any) {
    // Log the original response for debugging
    if (process.env.NODE_ENV === 'development') {
      logger.debug('Response Transform Check:', {
        path: req.path,
        url: req.url,
        method: req.method,
        hasData: !!body?.data,
        dataType: Array.isArray(body?.data) ? 'array' : typeof body?.data
      });
    }

    // Don't transform login responses - they already have the correct format
    if (req.path === '/auth/login' && req.method === 'POST') {
      return originalJson.call(this, body);
    }

    // Don't transform if response is not successful
    if (!body || !body.success) {
      return originalJson.call(this, body);
    }

    let transformedBody = body;

    try {
      // Transform nodes endpoints (now req.path will be /nodes, not /api/nodes)
      if (req.path === '/nodes' && req.method === 'GET') {
        if (body.data && Array.isArray(body.data)) {
          transformedBody = {
            success: true,
            message: body.message,
            nodes: body.data.map((node: any) => ({
              id: node.id,
              name: node.name,
              ip: node.ip,
              description: node.description || '',
              status: (node.status || 'OFFLINE').toLowerCase(),
              lastSeen: node.lastSeen,
              snmpEnabled: node.snmpEnabled || false,
              snmpParams: node.snmpEnabled ? {
                community: node.community,
                version: node.version,
                cpuTempOid: node.cpuTempOid,
                cpuUtilOid: node.cpuUtilOid,
                ramUtilOid: node.ramUtilOid,
              } : null
            }))
          };
          
          logger.info('✅ Nodes response transformed:', {
            originalCount: body.data.length,
            transformedCount: transformedBody.nodes.length
          });
        }
      }

      // Transform single node endpoints
      if (req.path.match(/^\/nodes\/\d+$/) && req.method === 'GET') {
        if (body.data && !Array.isArray(body.data)) {
          const node = body.data;
          transformedBody = {
            success: true,
            message: body.message,
            node: {
              id: node.id,
              name: node.name,
              ip: node.ip,
              description: node.description || '',
              status: (node.status || 'OFFLINE').toLowerCase(),
              lastSeen: node.lastSeen,
              snmpEnabled: node.snmpEnabled || false,
              snmpParams: node.snmpEnabled ? {
                community: node.community,
                version: node.version,
                cpuTempOid: node.cpuTempOid,
                cpuUtilOid: node.cpuUtilOid,
                ramUtilOid: node.ramUtilOid,
              } : null
            }
          };
        }
      }

      // Transform logs endpoints
      if (req.path === '/logs' && req.method === 'GET') {
        if (body.data && Array.isArray(body.data)) {
          transformedBody = {
            success: true,
            message: body.message,
            logs: body.data.map((log: any) => ({
              ts: log.timestamp || log.createdAt,
              nodeIp: log.node?.ip || log.nodeIp || '',
              nodeName: log.node?.name || log.nodeName || '',
              status: (log.status || 'OFFLINE').toLowerCase(),
              latencyMs: log.latencyMs,
              message: log.message || ''
            })),
            total: body.pagination?.total || body.total || body.data.length
          };
          
          logger.info('✅ Logs response transformed:', {
            originalCount: body.data.length,
            transformedCount: transformedBody.logs.length,
            total: transformedBody.total
          });
        } else {
          transformedBody = {
            success: true,
            message: body.message,
            logs: [],
            total: 0
          };
        }
      }

      // Transform settings endpoints - flatten data structure for frontend
      if (req.path === '/settings' && req.method === 'GET') {
        if (body.data) {
          // Frontend expects flattened settings object
          transformedBody = body.data;
          logger.info('✅ Settings GET response transformed');
        }
      }

      if (req.path === '/settings' && req.method === 'PUT') {
        if (body.data) {
          // Frontend expects the updated settings data directly
          transformedBody = body.data;
          logger.info('✅ Settings PUT response transformed');
        }
      }

      // Transform ping settings endpoints
      if (req.path === '/settings/ping') {
        if (body.data) {
          // Frontend expects the settings data directly
          transformedBody = body.data;
          logger.info('✅ Ping settings response transformed');
        }
      }

      // Transform node creation/update responses
      if ((req.path.match(/^\/nodes\/\d+$/) || req.path === '/nodes') && 
          (req.method === 'POST' || req.method === 'PUT')) {
        if (body.data) {
          const node = body.data;
          transformedBody = {
            success: true,
            message: body.message,
            node: {
              id: node.id,
              name: node.name,
              ip: node.ip,
              description: node.description || '',
              status: (node.status || 'OFFLINE').toLowerCase(),
              lastSeen: node.lastSeen,
              snmpEnabled: node.snmpEnabled || false,
              snmpParams: node.snmpEnabled ? {
                community: node.community,
                version: node.version,
                cpuTempOid: node.cpuTempOid,
                cpuUtilOid: node.cpuUtilOid,
                ramUtilOid: node.ramUtilOid,
              } : null
            }
          };
        }
      }

      // Transform SNMP node update responses
      if (req.path.match(/^\/nodes\/\d+\/snmp$/) && req.method === 'PUT') {
        // This endpoint has its own response format, don't transform
        // Just ensure status is lowercase if present
        if (transformedBody.node && transformedBody.node.status) {
          transformedBody.node.status = transformedBody.node.status.toLowerCase();
        }
      }

      // Transform SNMP settings responses
      if (req.path === '/settings/snmp') {
        if (req.method === 'GET' && body.data) {
          transformedBody = {
            success: true,
            message: body.message,
            enabled: body.data.enabled || false,
            pollIntervalSec: body.data.pollIntervalSec || 300
          };
        } else if ((req.method === 'PUT' || req.method === 'POST') && body.data) {
          transformedBody = {
            success: true,
            message: body.message,
            enabled: body.data.enabled || false,
            pollIntervalSec: body.data.pollIntervalSec || 300
          };
        }
      }

      // Transform SNMP metrics endpoints
      if (req.path.match(/^\/metrics\/\d+\/snmp$/) && req.method === 'GET') {
        const nodeIdMatch = req.path.match(/^\/metrics\/(\d+)\/snmp$/);
        const nodeId = nodeIdMatch ? parseInt(nodeIdMatch[1], 10) : 0;
        
        if (body.data && Array.isArray(body.data)) {
          transformedBody = {
            success: true,
            message: body.message,
            nodeId,
            cpuTempSeries: body.data
              .filter((m: any) => m.cpuTemp !== null && m.cpuTemp !== undefined)
              .map((m: any) => ({ ts: m.timestamp || m.createdAt, value: m.cpuTemp })),
            cpuUtilSeries: body.data
              .filter((m: any) => m.cpuUtil !== null && m.cpuUtil !== undefined)
              .map((m: any) => ({ ts: m.timestamp || m.createdAt, value: m.cpuUtil })),
            ramUtilSeries: body.data
              .filter((m: any) => m.ramUtil !== null && m.ramUtil !== undefined)
              .map((m: any) => ({ ts: m.timestamp || m.createdAt, value: m.ramUtil }))
          };
        } else {
          transformedBody = {
            success: true,
            message: body.message,
            nodeId,
            cpuTempSeries: [],
            cpuUtilSeries: [],
            ramUtilSeries: []
          };
        }
      }

    } catch (error) {
      logger.error('Response transformation error:', error);
      // Fall back to original response if transformation fails
      transformedBody = body;
    }

    return originalJson.call(this, transformedBody);
  };

  next();
};