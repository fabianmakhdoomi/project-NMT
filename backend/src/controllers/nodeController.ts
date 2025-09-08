import { Request, Response, NextFunction } from 'express';
import { nodeService } from '../services/nodeService';
import { createNodeSchema, updateNodeSchema } from '../utils/validation';

export class NodeController {
  async getAllNodes(req: Request, res: Response, next: NextFunction) {
    try {
      const nodes = await nodeService.getAllNodes(req.user?.id, req.user?.role);

      // Transform nodes for frontend compatibility
      const transformedNodes = nodes.map((node: any) => ({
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
      }));

      res.status(200).json({
        success: true,
        message: 'Nodes retrieved successfully',
        nodes: transformedNodes
      });
    } catch (error) {
      next(error);
    }
  }

  async getNodeById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const nodeId = parseInt(id, 10);

      if (isNaN(nodeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid node ID'
        });
      }

      const nodeData = await nodeService.getNodeById(nodeId, req.user?.id, req.user?.role);

      // Transform single node for frontend compatibility
      const transformedNode = {
        id: nodeData.id,
        name: nodeData.name,
        ip: nodeData.ip,
        description: nodeData.description || '',
        status: (nodeData.status || 'OFFLINE').toLowerCase(),
        lastSeen: nodeData.lastSeen,
        snmpEnabled: nodeData.snmpEnabled || false,
        snmpParams: nodeData.snmpEnabled ? {
          community: nodeData.community,
          version: nodeData.version,
          cpuTempOid: nodeData.cpuTempOid,
          cpuUtilOid: nodeData.cpuUtilOid,
          ramUtilOid: nodeData.ramUtilOid,
        } : null
      };

      res.status(200).json({
        success: true,
        message: 'Node retrieved successfully',
        node: transformedNode
      });
    } catch (error) {
      next(error);
    }
  }

  async createNode(req: Request, res: Response, next: NextFunction) {
    try {
      console.log('🔧 Create Node - Raw request body:', JSON.stringify(req.body, null, 2));

      // Handle nested snmpParams structure from frontend
      const requestData = { ...req.body };
      
      // If snmpParams is provided as an object, extract its properties
      if (requestData.snmpParams && typeof requestData.snmpParams === 'object') {
        const { snmpParams } = requestData;
        requestData.community = snmpParams.community;
        requestData.version = snmpParams.version;
        requestData.cpuTempOid = snmpParams.cpuTempOid;
        requestData.cpuUtilOid = snmpParams.cpuUtilOid;
        requestData.ramUtilOid = snmpParams.ramUtilOid;
        
        // Remove the nested object since we've flattened it
        delete requestData.snmpParams;
        
        console.log('🔧 Create Node - Flattened SNMP data:', {
          snmpEnabled: requestData.snmpEnabled,
          community: requestData.community,
          version: requestData.version,
          cpuTempOid: requestData.cpuTempOid,
          cpuUtilOid: requestData.cpuUtilOid,
          ramUtilOid: requestData.ramUtilOid
        });
      }

      // If SNMP is disabled, clear all SNMP fields
      if (!requestData.snmpEnabled) {
        requestData.community = null;
        requestData.version = null;
        requestData.cpuTempOid = null;
        requestData.cpuUtilOid = null;
        requestData.ramUtilOid = null;
      }

      const validatedData = createNodeSchema.parse(requestData);
      console.log('🔧 Create Node - Validated data:', JSON.stringify(validatedData, null, 2));
      
      const nodeData = await nodeService.createNode(validatedData);
      console.log('🔧 Create Node - Created node:', JSON.stringify(nodeData, null, 2));

      // Transform created node for frontend compatibility
      const transformedNode = {
        id: nodeData.id,
        name: nodeData.name,
        ip: nodeData.ip,
        description: nodeData.description || '',
        status: (nodeData.status || 'OFFLINE').toLowerCase(),
        lastSeen: nodeData.lastSeen,
        snmpEnabled: nodeData.snmpEnabled || false,
        snmpParams: nodeData.snmpEnabled ? {
          community: nodeData.community,
          version: nodeData.version,
          cpuTempOid: nodeData.cpuTempOid,
          cpuUtilOid: nodeData.cpuUtilOid,
          ramUtilOid: nodeData.ramUtilOid,
        } : null
      };

      res.status(201).json({
        success: true,
        message: 'Node created successfully',
        node: transformedNode
      });
    } catch (error) {
      console.error('❌ Create Node error:', error);
      next(error);
    }
  }

  async updateNode(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const nodeId = parseInt(id, 10);

      if (isNaN(nodeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid node ID'
        });
      }

      console.log('🔧 Update Node - Raw request body:', JSON.stringify(req.body, null, 2));

      // Handle nested snmpParams structure from frontend
      const requestData = { ...req.body };
      
      // If snmpParams is provided as an object, extract its properties
      if (requestData.snmpParams && typeof requestData.snmpParams === 'object') {
        const { snmpParams } = requestData;
        requestData.community = snmpParams.community;
        requestData.version = snmpParams.version;
        requestData.cpuTempOid = snmpParams.cpuTempOid;
        requestData.cpuUtilOid = snmpParams.cpuUtilOid;
        requestData.ramUtilOid = snmpParams.ramUtilOid;
        
        // Remove the nested object since we've flattened it
        delete requestData.snmpParams;
        
        console.log('🔧 Update Node - Flattened SNMP data:', {
          snmpEnabled: requestData.snmpEnabled,
          community: requestData.community,
          version: requestData.version,
          cpuTempOid: requestData.cpuTempOid,
          cpuUtilOid: requestData.cpuUtilOid,
          ramUtilOid: requestData.ramUtilOid
        });
      }

      // If SNMP is disabled, clear all SNMP fields
      if (requestData.snmpEnabled === false) {
        requestData.community = null;
        requestData.version = null;
        requestData.cpuTempOid = null;
        requestData.cpuUtilOid = null;
        requestData.ramUtilOid = null;
      }

      const validatedData = updateNodeSchema.parse(requestData);
      console.log('🔧 Update Node - Validated data:', JSON.stringify(validatedData, null, 2));

      const nodeData = await nodeService.updateNode(nodeId, validatedData);
      console.log('🔧 Update Node - Updated node:', JSON.stringify(nodeData, null, 2));

      // Transform updated node for frontend compatibility
      const transformedNode = {
        id: nodeData.id,
        name: nodeData.name,
        ip: nodeData.ip,
        description: nodeData.description || '',
        status: (nodeData.status || 'OFFLINE').toLowerCase(),
        lastSeen: nodeData.lastSeen,
        snmpEnabled: nodeData.snmpEnabled || false,
        snmpParams: nodeData.snmpEnabled ? {
          community: nodeData.community,
          version: nodeData.version,
          cpuTempOid: nodeData.cpuTempOid,
          cpuUtilOid: nodeData.cpuUtilOid,
          ramUtilOid: nodeData.ramUtilOid,
        } : null
      };

      res.status(200).json({
        success: true,
        message: 'Node updated successfully',
        node: transformedNode
      });
    } catch (error) {
      console.error('❌ Update Node error:', error);
      next(error);
    }
  }

  async deleteNode(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const nodeId = parseInt(id, 10);

      if (isNaN(nodeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid node ID'
        });
      }

      const result = await nodeService.deleteNode(nodeId);

      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  }

  async updateNodeSnmp(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const nodeId = parseInt(id, 10);

      if (isNaN(nodeId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid node ID'
        });
      }

      console.log('🔧 Update Node SNMP - Raw request body:', JSON.stringify(req.body, null, 2));

      const { snmpEnabled, snmpParams } = req.body;

      // Build update data from snmpParams
      const updateData: any = {
        snmpEnabled: snmpEnabled ?? false
      };

      if (snmpEnabled && snmpParams) {
        updateData.community = snmpParams.community;
        updateData.version = snmpParams.version;
        updateData.cpuTempOid = snmpParams.cpuTempOid;
        updateData.cpuUtilOid = snmpParams.cpuUtilOid;
        updateData.ramUtilOid = snmpParams.ramUtilOid;
      } else if (!snmpEnabled) {
        // Clear all SNMP fields when disabled
        updateData.community = null;
        updateData.version = null;
        updateData.cpuTempOid = null;
        updateData.cpuUtilOid = null;
        updateData.ramUtilOid = null;
      }

      console.log('🔧 Update Node SNMP - Update data:', JSON.stringify(updateData, null, 2));

      const nodeData = await nodeService.updateNode(nodeId, updateData);
      console.log('🔧 Update Node SNMP - Updated node:', JSON.stringify(nodeData, null, 2));

      res.status(200).json({
        success: true,
        message: 'Node SNMP settings updated successfully',
        node: {
          id: nodeData.id,
          snmpEnabled: nodeData.snmpEnabled,
          snmpParams: nodeData.snmpEnabled ? {
            community: nodeData.community,
            version: nodeData.version,
            cpuTempOid: nodeData.cpuTempOid,
            cpuUtilOid: nodeData.cpuUtilOid,
            ramUtilOid: nodeData.ramUtilOid,
          } : null
        }
      });
    } catch (error) {
      console.error('❌ Update Node SNMP error:', error);
      next(error);
    }
  }

  async getNodeStatistics(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await nodeService.getNodeStatistics();

      res.status(200).json({
        success: true,
        message: 'Node statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }
}

export const nodeController = new NodeController();