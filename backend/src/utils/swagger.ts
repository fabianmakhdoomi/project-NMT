import swaggerJsdoc from 'swagger-jsdoc';
import { Request, Response } from 'express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Network Management System API',
      version: '1.0.0',
      description: 'A comprehensive Network Management System API for monitoring network devices, collecting metrics, and managing infrastructure.',
      contact: {
        name: 'NMS API Support',
        email: 'support@nms.local'
      },
    },
    servers: [
      {
        url: 'http://localhost:4000/api',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['USER', 'ADMIN'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Node: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            ip: { type: 'string', format: 'ipv4' },
            description: { type: 'string' },
            status: { type: 'string', enum: ['ONLINE', 'OFFLINE'] },
            lastSeen: { type: 'string', format: 'date-time' },
            snmpEnabled: { type: 'boolean' },
            community: { type: 'string' },
            version: { type: 'string' },
            cpuTempOid: { type: 'string' },
            cpuUtilOid: { type: 'string' },
            ramUtilOid: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Log: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            nodeId: { type: 'integer' },
            timestamp: { type: 'string', format: 'date-time' },
            status: { type: 'string', enum: ['ONLINE', 'OFFLINE'] },
            latencyMs: { type: 'number' },
            message: { type: 'string' },
          },
        },
        SnmpMetric: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            nodeId: { type: 'integer' },
            timestamp: { type: 'string', format: 'date-time' },
            cpuTemp: { type: 'number' },
            cpuUtil: { type: 'number' },
            ramUtil: { type: 'number' },
          },
        },
        Settings: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            key: { type: 'string' },
            value: { type: 'string' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        ApiResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        PaginatedResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: { type: 'array' },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
                hasNext: { type: 'boolean' },
                hasPrev: { type: 'boolean' },
              },
            },
          },
        },
        JobStatus: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            isRunning: { type: 'boolean' },
            details: { type: 'object' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
    tags: [
      {
        name: 'Authentication',
        description: 'User authentication and authorization',
      },
      {
        name: 'Nodes',
        description: 'Network device management',
      },
      {
        name: 'Logs',
        description: 'Monitoring logs and events',
      },
      {
        name: 'Metrics',
        description: 'Performance metrics and monitoring data',
      },
      {
        name: 'Settings',
        description: 'System configuration and settings',
      },
      {
        name: 'Jobs',
        description: 'Background job management',
      },
      {
        name: 'Utilities',
        description: 'System utilities and health checks',
      },
    ],
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
  ],
};

const specs = swaggerJsdoc(options);

export const getOpenApiSpec = (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(specs);
};

export default specs;
