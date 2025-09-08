import { PrismaClient, NodeStatus } from '@prisma/client';
import { logService } from '../services/logService';
import { metricService } from '../services/metricService';

const prisma = new PrismaClient();

export class DataGeneratorService {
  // Generate sample nodes
  async generateSampleNodes() {
    const sampleNodes = [
      {
        name: 'Router-01',
        ip: '192.168.1.1',
        description: 'Main gateway router',
        snmpEnabled: true,
        community: 'public',
        version: 'v2c',
        cpuTempOid: '1.3.6.1.4.1.9.2.1.56.0',
        cpuUtilOid: '1.3.6.1.4.1.9.2.1.57.0',
        ramUtilOid: '1.3.6.1.4.1.9.2.1.8.0'
      },
      {
        name: 'Switch-01',
        ip: '192.168.1.10',
        description: 'Core network switch',
        snmpEnabled: true,
        community: 'public',
        version: 'v2c',
        cpuTempOid: '1.3.6.1.4.1.9.2.1.56.0',
        cpuUtilOid: '1.3.6.1.4.1.9.2.1.57.0',
        ramUtilOid: '1.3.6.1.4.1.9.2.1.8.0'
      },
      {
        name: 'Server-01',
        ip: '192.168.1.100',
        description: 'Application server',
        snmpEnabled: false
      },
      {
        name: 'Firewall-01',
        ip: '192.168.1.2',
        description: 'Network firewall',
        snmpEnabled: true,
        community: 'private',
        version: 'v2c'
      },
      {
        name: 'Access-Point-01',
        ip: '192.168.1.20',
        description: 'Wireless access point',
        snmpEnabled: false
      }
    ];

    const createdNodes = [];
    for (const nodeData of sampleNodes) {
      try {
        // Check if node already exists
        const existing = await prisma.node.findUnique({
          where: { ip: nodeData.ip }
        });

        if (!existing) {
          const node = await prisma.node.create({
            data: nodeData
          });
          createdNodes.push(node);
          console.log(`✅ Created node: ${node.name} (${node.ip})`);
        } else {
          console.log(`ℹ️  Node already exists: ${existing.name} (${existing.ip})`);
        }
      } catch (error) {
        console.error(`❌ Failed to create node ${nodeData.name}:`, error);
      }
    }

    return createdNodes;
  }

  // Generate sample logs for a node
  async generateSampleLogs(nodeId: number, days: number = 7, entriesPerDay: number = 24) {
    const logs = [];
    const now = new Date();
    
    for (let day = 0; day < days; day++) {
      for (let entry = 0; entry < entriesPerDay; entry++) {
        const timestamp = new Date(now);
        timestamp.setDate(now.getDate() - day);
        timestamp.setHours(Math.floor((entry * 24) / entriesPerDay));
        timestamp.setMinutes(Math.floor(Math.random() * 60));
        timestamp.setSeconds(Math.floor(Math.random() * 60));

        // 85% chance of being online, 15% offline
        const isOnline = Math.random() > 0.15;
        const status = isOnline ? NodeStatus.ONLINE : NodeStatus.OFFLINE;
        
        // Generate realistic latency (10-100ms for online, null for offline)
        const latencyMs = isOnline ? Math.random() * 90 + 10 : null;
        
        const message = isOnline 
          ? `Ping successful - ${latencyMs?.toFixed(1)}ms`
          : 'Node unreachable';

        const logData = {
          nodeId,
          timestamp,
          status,
          latencyMs,
          message
        };

        try {
          const log = await prisma.log.create({
            data: logData
          });
          logs.push(log);
        } catch (error) {
          console.error('Failed to create log:', error);
        }
      }
    }

    return logs;
  }

  // Generate sample SNMP metrics for a node
  async generateSampleSnmpMetrics(nodeId: number, days: number = 7, entriesPerDay: number = 24) {
    // Check if node has SNMP enabled
    const node = await prisma.node.findUnique({
      where: { id: nodeId }
    });

    if (!node || !node.snmpEnabled) {
      throw new Error('Node not found or SNMP not enabled');
    }

    const metrics = [];
    const now = new Date();
    
    for (let day = 0; day < days; day++) {
      for (let entry = 0; entry < entriesPerDay; entry++) {
        const timestamp = new Date(now);
        timestamp.setDate(now.getDate() - day);
        timestamp.setHours(Math.floor((entry * 24) / entriesPerDay));
        timestamp.setMinutes(Math.floor(Math.random() * 60));
        timestamp.setSeconds(Math.floor(Math.random() * 60));

        // Generate realistic metrics
        const cpuTemp = 35 + Math.random() * 30; // 35-65°C
        const cpuUtil = Math.random() * 80; // 0-80% CPU usage
        const ramUtil = 20 + Math.random() * 60; // 20-80% RAM usage

        const metricData = {
          nodeId,
          timestamp,
          cpuTemp: Math.round(cpuTemp * 10) / 10,
          cpuUtil: Math.round(cpuUtil * 10) / 10,
          ramUtil: Math.round(ramUtil * 10) / 10
        };

        try {
          const metric = await prisma.snmpMetric.create({
            data: metricData
          });
          metrics.push(metric);
        } catch (error) {
          console.error('Failed to create metric:', error);
        }
      }
    }

    return metrics;
  }

  // Generate complete sample data set
  async generateAllSampleData() {
    console.log('🌱 Generating sample data...');
    
    try {
      // 1. Generate sample nodes
      console.log('📍 Creating sample nodes...');
      const nodes = await this.generateSampleNodes();
      
      if (nodes.length === 0) {
        console.log('ℹ️  No new nodes created, using existing nodes');
        const existingNodes = await prisma.node.findMany();
        nodes.push(...existingNodes);
      }

      // 2. Generate logs for each node
      console.log('📊 Generating sample logs...');
      for (const node of nodes.slice(0, 5)) { // Limit to first 5 nodes
        console.log(`   Generating logs for ${node.name}...`);
        await this.generateSampleLogs(node.id, 7, 24);
      }

      // 3. Generate SNMP metrics for SNMP-enabled nodes
      console.log('📈 Generating sample SNMP metrics...');
      const snmpNodes = nodes.filter(node => node.snmpEnabled);
      for (const node of snmpNodes.slice(0, 3)) { // Limit to first 3 SNMP nodes
        console.log(`   Generating SNMP metrics for ${node.name}...`);
        await this.generateSampleSnmpMetrics(node.id, 7, 12); // 12 entries per day for SNMP
      }

      // 4. Update some nodes to ONLINE status
      console.log('🔄 Updating node statuses...');
      for (const node of nodes.slice(0, 3)) {
        await prisma.node.update({
          where: { id: node.id },
          data: {
            status: NodeStatus.ONLINE,
            lastSeen: new Date()
          }
        });
      }

      console.log('✅ Sample data generation completed!');
      console.log(`   Created logs for ${nodes.slice(0, 5).length} nodes`);
      console.log(`   Created SNMP metrics for ${snmpNodes.slice(0, 3).length} nodes`);
      
      return {
        nodes: nodes.length,
        logsGenerated: true,
        snmpMetricsGenerated: true
      };

    } catch (error) {
      console.error('❌ Failed to generate sample data:', error);
      throw error;
    }
  }

  // Clean up sample data
  async cleanupSampleData() {
    console.log('🧹 Cleaning up sample data...');
    
    try {
      // Delete all logs (cascaded from nodes)
      await prisma.log.deleteMany({});
      console.log('✅ Deleted all logs');

      // Delete all SNMP metrics
      await prisma.snmpMetric.deleteMany({});
      console.log('✅ Deleted all SNMP metrics');

      // Delete all sample nodes (except keep some for structure)
      const sampleIPs = [
        '192.168.1.1',
        '192.168.1.10',
        '192.168.1.100',
        '192.168.1.2',
        '192.168.1.20'
      ];

      for (const ip of sampleIPs) {
        await prisma.node.deleteMany({
          where: { ip }
        });
      }
      console.log('✅ Deleted sample nodes');

      console.log('🎉 Sample data cleanup completed!');

    } catch (error) {
      console.error('❌ Failed to cleanup sample data:', error);
      throw error;
    }
  }
}

export const dataGeneratorService = new DataGeneratorService();
