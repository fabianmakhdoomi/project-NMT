import * as snmp from 'net-snmp';
import prisma from '../config/database';
import logger from '../utils/logger';
import { settingsService } from '../services/settingsService';

export interface SnmpResult {
  nodeId: number;
  host: string;
  success: boolean;
  cpuTemp?: number;
  cpuUtil?: number;
  ramUtil?: number;
  error?: string;
}

export class SnmpJob {
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;
  private concurrentRequests = 0;
  private maxConcurrentRequests = 5;

  async start() {
    if (this.isRunning) {
      logger.warn('[SNMP JOB] Job is already running');
      return;
    }

    this.isRunning = true;
    logger.info('[SNMP JOB] Starting SNMP monitoring job');

    // Get initial interval from settings
    await this.scheduleNextRun();
  }

  async stop() {
    if (!this.isRunning) {
      logger.warn('[SNMP JOB] Job is not running');
      return;
    }

    this.isRunning = false;
    
    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }

    logger.info('[SNMP JOB] SNMP monitoring job stopped');
  }

  private async scheduleNextRun() {
    if (!this.isRunning) return;

    try {
      // Get SNMP interval from settings
      const settings = await settingsService.getAllSettings();
      const snmpInterval = parseInt(settings.settings.snmp_interval || '300', 10) * 1000; // Default 5 minutes
      const maxConcurrent = parseInt(settings.settings.max_concurrent_snmp || '5', 10);

      this.maxConcurrentRequests = maxConcurrent;

      this.intervalId = setTimeout(async () => {
        await this.runSnmpCheck();
        await this.scheduleNextRun();
      }, snmpInterval);

      logger.debug(`[SNMP JOB] Next run scheduled in ${snmpInterval / 1000} seconds`);
    } catch (error) {
      logger.error('[SNMP JOB] Error scheduling next run:', error);
      // Fallback to 5 minutes
      this.intervalId = setTimeout(async () => {
        await this.runSnmpCheck();
        await this.scheduleNextRun();
      }, 300000);
    }
  }

  private async runSnmpCheck() {
    if (!this.isRunning) return;

    try {
      logger.job('Starting SNMP check for enabled nodes');

      // Get all nodes with SNMP enabled
      const nodes = await prisma.node.findMany({
        where: {
          snmpEnabled: true
        },
        select: {
          id: true,
          name: true,
          ip: true,
          community: true,
          version: true,
          cpuTempOid: true,
          cpuUtilOid: true,
          ramUtilOid: true
        }
      });

      if (nodes.length === 0) {
        logger.debug('[SNMP JOB] No SNMP-enabled nodes found');
        return;
      }

      logger.job(`Collecting SNMP metrics from ${nodes.length} nodes`);

      // Process nodes in batches to respect concurrency limits
      const batches = this.chunkArray(nodes, this.maxConcurrentRequests);
      
      for (const batch of batches) {
        await Promise.all(
          batch.map(node => this.collectSnmpMetrics(node))
        );
      }

      logger.job(`Completed SNMP check for ${nodes.length} nodes`);
    } catch (error) {
      logger.error('[SNMP JOB] Error during SNMP check:', error);
    }
  }

  private async collectSnmpMetrics(node: any): Promise<void> {
    if (this.concurrentRequests >= this.maxConcurrentRequests) {
      logger.warn(`[SNMP JOB] Max concurrent requests reached, skipping ${node.ip}`);
      return;
    }

    this.concurrentRequests++;

    try {
      logger.debug(`[SNMP JOB] Collecting SNMP metrics from ${node.name} (${node.ip})`);

      const session = snmp.createSession(node.ip, node.community || 'public', {
        port: 161,
        retries: 1,
        timeout: 5000,
        version: this.getSnmpVersion(node.version || 'v2c'),
      });

      // Prepare OIDs to query
      const oids: string[] = [];
      if (node.cpuTempOid) oids.push(node.cpuTempOid);
      if (node.cpuUtilOid) oids.push(node.cpuUtilOid);
      if (node.ramUtilOid) oids.push(node.ramUtilOid);

      if (oids.length === 0) {
        logger.debug(`[SNMP JOB] No OIDs configured for ${node.name}, skipping`);
        session.close();
        return;
      }

      // Perform SNMP GET
      const results = await new Promise<any[]>((resolve, reject) => {
        session.get(oids, (error, varbinds) => {
          if (error) {
            reject(error);
          } else {
            resolve(varbinds);
          }
        });
      });

      session.close();

      // Parse results
      const metrics: any = {};
      
      for (let i = 0; i < results.length; i++) {
        const varbind = results[i];
        const oid = oids[i];

        if (snmp.isVarbindError(varbind)) {
          logger.warn(`[SNMP JOB] Error for OID ${oid}: ${snmp.varbindError(varbind)}`);
          continue;
        }

        const value = this.parseSnmpValue(varbind.value);

        if (oid === node.cpuTempOid && value !== undefined) {
          metrics.cpuTemp = value;
          logger.debug(`[SNMP JOB] CPU Temp: ${value}°C`);
        } else if (oid === node.cpuUtilOid && value !== undefined) {
          // CRITICAL FIX: Convert CPU idle to utilization at collection time
          const cpuIdlePercent = value;
          const cpuUtilPercent = Math.max(0, Math.min(100, 100 - cpuIdlePercent));
          
          metrics.cpuUtil = cpuUtilPercent;
          logger.debug(`[SNMP JOB] CPU Idle: ${cpuIdlePercent}% -> CPU Util: ${cpuUtilPercent}%`);
        } else if (oid === node.ramUtilOid && value !== undefined) {
          metrics.ramUtil = value;
          logger.debug(`[SNMP JOB] RAM Util: ${value}%`);
        }
      }

      // Save if we have the minimum required metrics (cpuUtil AND ramUtil)
      const hasCpuUtil = metrics.cpuUtil !== undefined;
      const hasRamUtil = metrics.ramUtil !== undefined;
      const hasCpuTemp = metrics.cpuTemp !== undefined;

      // Check if we have the minimum required metrics
      if (hasCpuUtil && hasRamUtil) {
        await prisma.snmpMetric.create({
          data: {
            nodeId: node.id,
            cpuTemp: metrics.cpuTemp || null, // cpuTemp can be null (optional)
            cpuUtil: metrics.cpuUtil,         // required (now stores actual utilization %)
            ramUtil: metrics.ramUtil          // required
          }
        });

        const metricsInfo = [
          hasCpuTemp ? `cpuTemp: ${metrics.cpuTemp}°C` : 'cpuTemp: null (optional)',
          `cpuUtil: ${metrics.cpuUtil}% (calculated utilization, ready for frontend)`,
          `ramUtil: ${metrics.ramUtil}%`
        ].join(', ');
        
        logger.debug(`[SNMP JOB] ✅ Saved metrics for ${node.name}: ${metricsInfo}`);
      } else {
        logger.warn(`[SNMP JOB] ❌ Insufficient metrics from ${node.name}: missing ${!hasCpuUtil ? 'cpuUtil ' : ''}${!hasRamUtil ? 'ramUtil' : ''} (both required, cpuTemp optional)`);
      }

    } catch (error) {
      logger.error(`[SNMP JOB] Error collecting SNMP metrics from ${node.ip}:`, error);
    } finally {
      this.concurrentRequests--;
    }
  }

  private getSnmpVersion(version: string): snmp.Version {
    switch (version.toLowerCase()) {
      case 'v1':
        return snmp.Version1;
      case 'v2c':
        return snmp.Version2c;
      case 'v3':
        return snmp.Version3;
      default:
        return snmp.Version2c;
    }
  }

  private parseSnmpValue(value: any): number | undefined {
    if (value === null || value === undefined) {
      return undefined;
    }

    // Handle different SNMP value types
    if (typeof value === 'number') {
      return value;
    }

    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      return isNaN(parsed) ? undefined : parsed;
    }

    if (Buffer.isBuffer(value)) {
      // Try to parse buffer as number
      try {
        const str = value.toString('ascii');
        const parsed = parseFloat(str);
        return isNaN(parsed) ? undefined : parsed;
      } catch {
        return undefined;
      }
    }

    // For objects, try to extract numeric value
    if (typeof value === 'object' && value.value !== undefined) {
      return this.parseSnmpValue(value.value);
    }

    return undefined;
  }

  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }

  // Manual trigger for testing - UPDATED with CPU utilization conversion
  async triggerManualSnmp(): Promise<SnmpResult[]> {
    logger.info('[SNMP JOB] Manual SNMP trigger requested');
    
    const nodes = await prisma.node.findMany({
      where: { snmpEnabled: true },
      select: {
        id: true,
        name: true,
        ip: true,
        community: true,
        version: true,
        cpuTempOid: true,
        cpuUtilOid: true,
        ramUtilOid: true
      }
    });

    const results: SnmpResult[] = [];

    for (const node of nodes.slice(0, 3)) { // Limit to 3 for manual trigger
      try {
        const session = snmp.createSession(node.ip, node.community || 'public', {
          port: 161,
          retries: 1,
          timeout: 5000,
          version: this.getSnmpVersion(node.version || 'v2c'),
        });

        const oids: string[] = [];
        if (node.cpuTempOid) oids.push(node.cpuTempOid);
        if (node.cpuUtilOid) oids.push(node.cpuUtilOid);
        if (node.ramUtilOid) oids.push(node.ramUtilOid);

        if (oids.length === 0) {
          results.push({
            nodeId: node.id,
            host: node.ip,
            success: false,
            error: 'No OIDs configured'
          });
          continue;
        }

        const varbinds = await new Promise<any[]>((resolve, reject) => {
          session.get(oids, (error, varbinds) => {
            if (error) {
              reject(error);
            } else {
              resolve(varbinds);
            }
          });
        });

        session.close();

        const snmpResult: SnmpResult = {
          nodeId: node.id,
          host: node.ip,
          success: true
        };

        // Parse results with CPU utilization conversion
        for (let i = 0; i < varbinds.length; i++) {
          const varbind = varbinds[i];
          const oid = oids[i];

          if (!snmp.isVarbindError(varbind)) {
            const value = this.parseSnmpValue(varbind.value);
            
            if (oid === node.cpuTempOid) {
              snmpResult.cpuTemp = value;
            } else if (oid === node.cpuUtilOid && value !== undefined) {
              // Convert CPU idle to utilization for manual trigger results too
              const cpuIdlePercent = value;
              const cpuUtilPercent = Math.max(0, Math.min(100, 100 - cpuIdlePercent));
              snmpResult.cpuUtil = cpuUtilPercent;
              logger.debug(`[MANUAL SNMP] ${node.name}: CPU Idle ${cpuIdlePercent}% -> Util ${cpuUtilPercent}%`);
            } else if (oid === node.ramUtilOid) {
              snmpResult.ramUtil = value;
            }
          }
        }

        results.push(snmpResult);

      } catch (error) {
        results.push({
          nodeId: node.id,
          host: node.ip,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return results;
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      concurrentRequests: this.concurrentRequests,
      maxConcurrentRequests: this.maxConcurrentRequests
    };
  }
}

export const snmpJob = new SnmpJob();