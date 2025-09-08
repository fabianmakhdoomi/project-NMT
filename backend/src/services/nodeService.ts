import prisma from '../config/database';
import { CreateNodeInput, UpdateNodeInput } from '../utils/validation';
import { ApiError } from '../middleware/errorHandler';
import { NodeStatus } from '@prisma/client';

export class NodeService {
  async getAllNodes(userId?: number, role?: string) {
    // Always include SNMP config for proper frontend display
    const nodes = await prisma.node.findMany({
      select: {
        id: true,
        name: true,
        ip: true,
        description: true,
        status: true,
        lastSeen: true,
        createdAt: true,
        updatedAt: true,
        snmpEnabled: true,
        community: true,
        version: true,
        cpuTempOid: true,
        cpuUtilOid: true,
        ramUtilOid: true,
      },
      orderBy: {
        name: 'asc'
      }
    });

    return nodes;
  }

  async getNodeById(id: number, userId?: number, role?: string) {
    const node = await prisma.node.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        ip: true,
        description: true,
        status: true,
        lastSeen: true,
        createdAt: true,
        updatedAt: true,
        snmpEnabled: true,
        community: true,
        version: true,
        cpuTempOid: true,
        cpuUtilOid: true,
        ramUtilOid: true,
      }
    });

    if (!node) {
      throw new ApiError('Node not found', 404);
    }

    return node;
  }

  async createNode(data: CreateNodeInput) {
    console.log('🔧 NodeService.createNode - Input data:', JSON.stringify(data, null, 2));

    // Check if IP already exists
    const existingNode = await prisma.node.findUnique({
      where: { ip: data.ip }
    });

    if (existingNode) {
      throw new ApiError('Node with this IP address already exists', 409);
    }

    // Prepare the data for database insertion
    const nodeData = {
      name: data.name,
      ip: data.ip,
      description: data.description,
      snmpEnabled: data.snmpEnabled || false,
      community: data.community || null,
      version: data.version || null,
      cpuTempOid: data.cpuTempOid || null,
      cpuUtilOid: data.cpuUtilOid || null,
      ramUtilOid: data.ramUtilOid || null,
      status: NodeStatus.OFFLINE // New nodes start as offline
    };

    console.log('🔧 NodeService.createNode - Database data:', JSON.stringify(nodeData, null, 2));

    const node = await prisma.node.create({
      data: nodeData
    });

    console.log('🔧 NodeService.createNode - Created node:', JSON.stringify(node, null, 2));

    return node;
  }

  async updateNode(id: number, data: UpdateNodeInput) {
    console.log('🔧 NodeService.updateNode - Input data:', JSON.stringify(data, null, 2));

    // Check if node exists
    const existingNode = await prisma.node.findUnique({
      where: { id }
    });

    if (!existingNode) {
      throw new ApiError('Node not found', 404);
    }

    // If IP is being updated, check for conflicts
    if (data.ip && data.ip !== existingNode.ip) {
      const conflictingNode = await prisma.node.findUnique({
        where: { ip: data.ip }
      });

      if (conflictingNode) {
        throw new ApiError('Node with this IP address already exists', 409);
      }
    }

    // Build the update data object
    const updateData: any = {};
    
    if (data.name !== undefined) updateData.name = data.name;
    if (data.ip !== undefined) updateData.ip = data.ip;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.snmpEnabled !== undefined) updateData.snmpEnabled = data.snmpEnabled;
    if (data.community !== undefined) updateData.community = data.community;
    if (data.version !== undefined) updateData.version = data.version;
    if (data.cpuTempOid !== undefined) updateData.cpuTempOid = data.cpuTempOid;
    if (data.cpuUtilOid !== undefined) updateData.cpuUtilOid = data.cpuUtilOid;
    if (data.ramUtilOid !== undefined) updateData.ramUtilOid = data.ramUtilOid;

    console.log('🔧 NodeService.updateNode - Update data:', JSON.stringify(updateData, null, 2));

    const node = await prisma.node.update({
      where: { id },
      data: updateData
    });

    console.log('🔧 NodeService.updateNode - Updated node:', JSON.stringify(node, null, 2));

    return node;
  }

  async deleteNode(id: number) {
    // Check if node exists
    const existingNode = await prisma.node.findUnique({
      where: { id }
    });

    if (!existingNode) {
      throw new ApiError('Node not found', 404);
    }

    // Delete the node (logs and metrics will be cascade deleted due to schema relations)
    await prisma.node.delete({
      where: { id }
    });

    return { message: 'Node deleted successfully' };
  }

  async getNodeStatistics() {
    const stats = await prisma.node.groupBy({
      by: ['status'],
      _count: {
        status: true
      }
    });

    const totalNodes = await prisma.node.count();
    
    const formattedStats = {
      total: totalNodes,
      online: stats.find(s => s.status === 'ONLINE')?._count.status || 0,
      offline: stats.find(s => s.status === 'OFFLINE')?._count.status || 0
    };

    return formattedStats;
  }

  async updateNodeStatus(id: number, status: NodeStatus, latencyMs?: number, message?: string) {
    const node = await prisma.node.update({
      where: { id },
      data: {
        status,
        lastSeen: status === NodeStatus.ONLINE ? new Date() : undefined
      }
    });

    // Create a log entry
    await prisma.log.create({
      data: {
        nodeId: id,
        status,
        latencyMs,
        message
      }
    });

    return node;
  }
}

export const nodeService = new NodeService();