import ping from 'ping';
import { NodeStatus } from '@prisma/client';
import prisma from '../config/database';
import logger from '../utils/logger';
import { settingsService } from '../services/settingsService';

export interface PingResult {
  nodeId: number;
  host: string;
  alive: boolean;
  time: number | null;
  error?: string;
}

export class PingJob {
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;
  private concurrentPings = 0;
  private maxConcurrentPings = 10;

  async start() {
    if (this.isRunning) {
      logger.warn('[PING JOB] Job is already running');
      return;
    }

    this.isRunning = true;
    logger.info('[PING JOB] Starting ping monitoring job');

    // Get initial interval from settings
    await this.scheduleNextRun();
  }

  async stop() {
    if (!this.isRunning) {
      logger.warn('[PING JOB] Job is not running');
      return;
    }

    this.isRunning = false;
    
    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }

    logger.info('[PING JOB] Ping monitoring job stopped');
  }

  private async scheduleNextRun() {
    if (!this.isRunning) return;

    try {
      // Get ping interval from settings
      const settings = await settingsService.getAllSettings();
      const pingInterval = parseInt(settings.settings.ping_interval || '60', 10) * 1000;
      const maxConcurrent = parseInt(settings.settings.max_concurrent_pings || '10', 10);

      this.maxConcurrentPings = maxConcurrent;

      this.intervalId = setTimeout(async () => {
        await this.runPingCheck();
        await this.scheduleNextRun();
      }, pingInterval);

      logger.debug(`[PING JOB] Next run scheduled in ${pingInterval / 1000} seconds`);
    } catch (error) {
      logger.error('[PING JOB] Error scheduling next run:', error);
      // Fallback to 60 seconds
      this.intervalId = setTimeout(async () => {
        await this.runPingCheck();
        await this.scheduleNextRun();
      }, 60000);
    }
  }

  private async runPingCheck() {
    if (!this.isRunning) return;

    try {
      logger.job('Starting ping check for all nodes');

      // Get all nodes that need to be pinged
      const nodes = await prisma.node.findMany({
        select: {
          id: true,
          name: true,
          ip: true
        }
      });

      if (nodes.length === 0) {
        logger.debug('[PING JOB] No nodes found to ping');
        return;
      }

      logger.job(`Pinging ${nodes.length} nodes`);

      // Process nodes in batches to respect concurrency limits
      const batches = this.chunkArray(nodes, this.maxConcurrentPings);
      
      for (const batch of batches) {
        await Promise.all(
          batch.map(node => this.pingNode(node.id, node.ip, node.name))
        );
      }

      logger.job(`Completed ping check for ${nodes.length} nodes`);
    } catch (error) {
      logger.error('[PING JOB] Error during ping check:', error);
    }
  }

  private async pingNode(nodeId: number, ip: string, nodeName: string): Promise<void> {
    if (this.concurrentPings >= this.maxConcurrentPings) {
      logger.warn(`[PING JOB] Max concurrent pings reached, skipping ${ip}`);
      return;
    }

    this.concurrentPings++;

    try {
      logger.debug(`[PING JOB] Pinging node ${nodeName} (${ip})`);

      const result = await ping.promise.probe(ip, {
        timeout: 5, // 5 seconds timeout
        //extra: ['-c', '1'], // Send only 1 ping packet
        extra: process.platform === "win32" ? ["-n", "1"] : ["-c", "1"],
      });

      const latencyMs = result.alive && result.time !== 'unknown' 
        ? parseFloat(result.time as string) 
        : null;

      const status = result.alive ? NodeStatus.ONLINE : NodeStatus.OFFLINE;
      const message = result.alive 
        ? `Ping successful - ${latencyMs}ms` 
        : 'Host unreachable';

      // Update node status
      await prisma.node.update({
        where: { id: nodeId },
        data: {
          status,
          lastSeen: result.alive ? new Date() : undefined
        }
      });

      // Create log entry
      await prisma.log.create({
        data: {
          nodeId,
          status,
          latencyMs,
          message
        }
      });

      if (result.alive) {
        logger.debug(`[PING JOB] ${nodeName} (${ip}) is ONLINE - ${latencyMs}ms`);
      } else {
        logger.monitor(`[PING JOB] ${nodeName} (${ip}) is OFFLINE`);
      }

    } catch (error) {
      logger.error(`[PING JOB] Error pinging ${ip}:`, error);
      
      // Update node as offline due to error
      await prisma.node.update({
        where: { id: nodeId },
        data: { status: NodeStatus.OFFLINE }
      });

      // Create error log entry
      await prisma.log.create({
        data: {
          nodeId,
          status: NodeStatus.OFFLINE,
          message: `Ping error: ${error instanceof Error ? error.message : 'Unknown error'}`
        }
      });
    } finally {
      this.concurrentPings--;
    }
  }

  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }

  // Manual trigger for testing
  async triggerManualPing(): Promise<PingResult[]> {
    logger.info('[PING JOB] Manual ping trigger requested');
    
    const nodes = await prisma.node.findMany({
      select: { id: true, name: true, ip: true }
    });

    const results: PingResult[] = [];

    for (const node of nodes.slice(0, 5)) { // Limit to 5 for manual trigger
      try {
        const result = await ping.promise.probe(node.ip, {
          timeout: 5,
          extra: ['-c', '1'],
        });

        const pingResult: PingResult = {
          nodeId: node.id,
          host: node.ip,
          alive: result.alive,
          time: result.alive && result.time !== 'unknown' 
            ? parseFloat(result.time as string) 
            : null
        };

        results.push(pingResult);
      } catch (error) {
        results.push({
          nodeId: node.id,
          host: node.ip,
          alive: false,
          time: null,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    return results;
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      concurrentPings: this.concurrentPings,
      maxConcurrentPings: this.maxConcurrentPings
    };
  }
}

export const pingJob = new PingJob();
