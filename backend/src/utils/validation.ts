import { z } from 'zod';

// Auth validation schemas
export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must not exceed 100 characters'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100, 'Password must not exceed 100 characters'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

// Node validation schemas
export const createNodeSchema = z.object({
  name: z.string().min(1, 'Node name is required').max(100, 'Name must not exceed 100 characters'),
  ip: z.string().ip('Invalid IP address'),
  description: z.string().max(500, 'Description must not exceed 500 characters').optional(),
  snmpEnabled: z.boolean().optional().default(false),
  community: z.string().max(50, 'Community must not exceed 50 characters').nullable().optional(),
  version: z.string().max(10, 'Version must not exceed 10 characters').nullable().optional(),
  cpuTempOid: z.string().max(200, 'OID must not exceed 200 characters').nullable().optional(),
  cpuUtilOid: z.string().max(200, 'OID must not exceed 200 characters').nullable().optional(),
  ramUtilOid: z.string().max(200, 'OID must not exceed 200 characters').nullable().optional(),
}).transform((data) => {
  // If SNMP is disabled, set all SNMP fields to null
  if (!data.snmpEnabled) {
    return {
      ...data,
      community: null,
      version: null,
      cpuTempOid: null,
      cpuUtilOid: null,
      ramUtilOid: null,
    };
  }
  return data;
});

export const updateNodeSchema = z.object({
  name: z.string().min(1, 'Node name is required').max(100, 'Name must not exceed 100 characters').optional(),
  ip: z.string().ip('Invalid IP address').optional(),
  description: z.string().max(500, 'Description must not exceed 500 characters').optional(),
  snmpEnabled: z.boolean().optional(),
  community: z.string().max(50, 'Community must not exceed 50 characters').nullable().optional(),
  version: z.string().max(10, 'Version must not exceed 10 characters').nullable().optional(),
  cpuTempOid: z.string().max(200, 'OID must not exceed 200 characters').nullable().optional(),
  cpuUtilOid: z.string().max(200, 'OID must not exceed 200 characters').nullable().optional(),
  ramUtilOid: z.string().max(200, 'OID must not exceed 200 characters').nullable().optional(),
}).transform((data) => {
  // If SNMP is explicitly disabled, set all SNMP fields to null
  if (data.snmpEnabled === false) {
    return {
      ...data,
      community: null,
      version: null,
      cpuTempOid: null,
      cpuUtilOid: null,
      ramUtilOid: null,
    };
  }
  return data;
});

// Settings validation schemas
export const updateSettingsSchema = z.object({
  key: z.string().min(1, 'Setting key is required'),
  value: z.string().min(1, 'Setting value is required'),
});

// Background job settings validation
export const jobSettingsSchema = z.object({
  pingIntervalSec: z.number().min(10).max(3600).optional(), // 10 seconds to 1 hour
  snmpIntervalSec: z.number().min(30).max(7200).optional(), // 30 seconds to 2 hours
  logRetentionDays: z.number().min(1).max(365).optional(),
  metricRetentionDays: z.number().min(1).max(365).optional(),
  maxConcurrentPings: z.number().min(1).max(100).optional(),
  maxConcurrentSnmpRequests: z.number().min(1).max(50).optional(),
});

// SNMP settings validation
export const snmpConfigSchema = z.object({
  community: z.string().min(1, 'SNMP community is required'),
  version: z.enum(['v1', 'v2c', 'v3']),
  port: z.number().min(1).max(65535).optional().default(161),
  timeout: z.number().min(1000).max(30000).optional().default(5000),
  retries: z.number().min(0).max(5).optional().default(1),
});

// Ping settings validation
export const pingConfigSchema = z.object({
  timeout: z.number().min(1000).max(30000).optional().default(5000),
  attempts: z.number().min(1).max(5).optional().default(3),
  interval: z.number().min(10).max(3600).optional().default(60),
});

// Monitoring thresholds validation
export const thresholdSchema = z.object({
  cpuTempMax: z.number().min(0).max(200).optional().default(80),
  cpuUtilMax: z.number().min(0).max(100).optional().default(90),
  ramUtilMax: z.number().min(0).max(100).optional().default(95),
  latencyMax: z.number().min(1).max(10000).optional().default(1000),
});

// System settings validation
export const systemSettingsSchema = z.object({
  app_name: z.string().min(1).max(100).optional(),
  ping_interval: z.string().regex(/^\d+$/).optional(),
  snmp_interval: z.string().regex(/^\d+$/).optional(),
  log_retention_days: z.string().regex(/^\d+$/).optional(),
  metric_retention_days: z.string().regex(/^\d+$/).optional(),
  dashboard_refresh_interval: z.string().regex(/^\d+$/).optional(),
  email_notifications: z.enum(['true', 'false']).optional(),
  max_nodes: z.string().regex(/^\d+$/).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateNodeInput = z.infer<typeof createNodeSchema>;
export type UpdateNodeInput = z.infer<typeof updateNodeSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type JobSettingsInput = z.infer<typeof jobSettingsSchema>;
export type SnmpConfigInput = z.infer<typeof snmpConfigSchema>;
export type PingConfigInput = z.infer<typeof pingConfigSchema>;
export type ThresholdInput = z.infer<typeof thresholdSchema>;
export type SystemSettingsInput = z.infer<typeof systemSettingsSchema>;