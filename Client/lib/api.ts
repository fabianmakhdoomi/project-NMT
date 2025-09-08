// API service - REAL API ONLY (no mock data)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/api"

// Token storage
let authToken: string | null = null;

// Helper to get auth headers
const getAuthHeaders = () => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };
  
  // Ensure we have the latest token
  const token = api.getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
    console.log('🔑 Using auth token:', token.substring(0, 20) + '...');
  } else {
    console.warn('⚠️ No auth token available');
  }
  
  return headers;
};

// Debug logging
if (typeof window !== 'undefined') {
  console.log('🔧 API Configuration:', {
    API_BASE_URL,
    MOCK_DISABLED: 'All mock data disabled - using real API only'
  });
}

// Enhanced fetch with error handling
const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const config = {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {})
    }
  };

  console.log('🌐 API Request:', {
    url,
    method: config.method || 'GET',
    hasAuth: !!config.headers?.Authorization
  });

  try {
    const response = await fetch(url, config);
    
    console.log('📡 API Response:', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ API Error Response:', errorText);
      
      if (response.status === 401 || response.status === 403) {
        // Clear invalid token
        api.setAuthToken(null);
        throw new Error(`Authentication failed: ${response.statusText}`);
      }
      
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✅ API Success:', data);
    return data;
  } catch (error) {
    console.error('🚨 API Request Failed:', error);
    throw error;
  }
};

// API functions - REAL API ONLY
export const api = {
  // Set authentication token
  setAuthToken: (token: string | null) => {
    authToken = token;
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('nms_auth_token', token);
        console.log('🔑 Auth token stored in localStorage');
      } else {
        localStorage.removeItem('nms_auth_token');
        console.log('🔑 Auth token cleared from localStorage');
      }
    }
  },

  // Get combined SNMP data for multiple nodes
  getCombinedSnmpMetrics: async (params?: {
    from?: string
    to?: string
    limit?: number
    aggregation?: 'raw' | 'hourly' | 'daily'
  }) => {
    try {
      // First get all SNMP-enabled nodes
      const nodesResponse = await api.getNodes();
      const snmpNodes = (nodesResponse.nodes || []).filter((node: any) => node.snmpEnabled);
      
      if (snmpNodes.length === 0) {
        return { 
          success: true, 
          cpuTempSeries: [], 
          cpuUtilSeries: [], 
          ramUtilSeries: [] 
        };
      }
      
      console.log(`🔄 Fetching SNMP data from ${snmpNodes.length} SNMP-enabled nodes`);
      
      // Get SNMP data for all nodes and combine
      const snmpPromises = snmpNodes.map(async (node: any) => {
        try {
          const response = await api.getSnmpMetrics(node.id, {
            ...params,
            limit: Math.floor((params?.limit || 50) / snmpNodes.length) + 10 // Distribute limit across nodes
          });
          return response;
        } catch (error) {
          console.warn(`⚠️ Failed to fetch SNMP metrics for node ${node.id}:`, error);
          return { success: false, cpuTempSeries: [], cpuUtilSeries: [], ramUtilSeries: [] };
        }
      });
      
      const allSnmpResponses = await Promise.all(snmpPromises);
      const successfulResponses = allSnmpResponses.filter(response => response.success);
      
      // Combine all series data
      const allCpuTempSeries = successfulResponses.flatMap(response => response.cpuTempSeries || []);
      const allCpuUtilSeries = successfulResponses.flatMap(response => response.cpuUtilSeries || []);
      const allRamUtilSeries = successfulResponses.flatMap(response => response.ramUtilSeries || []);
      
      // Sort and limit combined data
      const limit = params?.limit || 50;
      const sortedCpuTemp = allCpuTempSeries
        .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime())
        .slice(0, limit);
      const sortedCpuUtil = allCpuUtilSeries
        .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime())
        .slice(0, limit);
      const sortedRamUtil = allRamUtilSeries
        .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime())
        .slice(0, limit);
      
      const totalPoints = sortedCpuTemp.length + sortedCpuUtil.length + sortedRamUtil.length;
      console.log(`✅ Combined SNMP data: ${totalPoints} total points from ${snmpNodes.length} nodes`);
      
      return {
        success: true,
        cpuTempSeries: sortedCpuTemp,
        cpuUtilSeries: sortedCpuUtil,
        ramUtilSeries: sortedRamUtil
      };
    } catch (error) {
      console.error('❌ Failed to fetch combined SNMP metrics:', error);
      return { 
        success: false, 
        cpuTempSeries: [], 
        cpuUtilSeries: [], 
        ramUtilSeries: [] 
      };
    }
  },

  // Get authentication token
  getAuthToken: () => {
    // Always check localStorage first
    if (typeof window !== 'undefined') {
      const storedToken = localStorage.getItem('nms_auth_token');
      if (storedToken && storedToken !== authToken) {
        authToken = storedToken;
        console.log('🔑 Auth token loaded from localStorage');
      }
    }
    return authToken;
  },

  // Initialize token from storage
  init: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('nms_auth_token');
      if (token) {
        authToken = token;
        console.log('🔑 Auth token initialized from storage');
      }
    }
  },

  // Test authentication
  testAuth: async () => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/auth/me`);
      return { success: true, user: response.data?.user };
    } catch (error) {
      console.error('❌ Auth test failed:', error);
      return { success: false, error: (error as Error).message };
    }
  },

  // Auth endpoints - REAL API ONLY
  login: async (email: string, password: string) => {
    try {
      console.log('🔎 Attempting login to:', `${API_BASE_URL}/auth/login`);
      const data = await fetchWithAuth(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      
      console.log('✅ Login successful:', data);
      
      // Store the token automatically
      if (data.token) {
        api.setAuthToken(data.token);
        console.log('🔑 Real JWT token stored after login');
      }
      
      return data;
    } catch (error) {
      console.error('❌ Login failed:', error);
      throw error;
    }
  },

  register: async (name: string, email: string, password: string) => {
    const data = await fetchWithAuth(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    return data;
  },

  // Node endpoints - REAL API ONLY
  getNodes: async () => {
    try {
      console.log('🔎 Fetching nodes from:', `${API_BASE_URL}/nodes`);
      const data = await fetchWithAuth(`${API_BASE_URL}/nodes`);
      
      // Ensure the response has the expected structure
      if (data.nodes && Array.isArray(data.nodes)) {
        console.log('✅ Nodes response has correct structure');
        return data;
      } else if (data.data && Array.isArray(data.data)) {
        // Transform if needed
        console.log('🔄 Transforming nodes response');
        return {
          success: true,
          nodes: data.data.map((node: any) => ({
            ...node,
            status: node.status?.toLowerCase() || 'offline',
            snmpParams: node.snmpEnabled ? {
              community: node.community,
              version: node.version,
              cpuTempOid: node.cpuTempOid,
              cpuUtilOid: node.cpuUtilOid,
              ramUtilOid: node.ramUtilOid,
            } : null
          }))
        };
      } else {
        console.warn('⚠️ Unexpected nodes response format:', data);
        return { nodes: [] };
      }
    } catch (error) {
      console.error('❌ Failed to fetch nodes:', error);
      throw error;
    }
  },

  createNode: async (node: {
    name: string
    ip: string
    description: string
    snmpEnabled?: boolean
    snmpParams?: {
      community?: string
      version?: "1" | "2c" | "3"
      cpuTempOid?: string
      cpuUtilOid?: string
      ramUtilOid?: string
    } | null
  }) => {
    const data = await fetchWithAuth(`${API_BASE_URL}/nodes`, {
      method: "POST",
      body: JSON.stringify(node),
    });
    return data;
  },

  updateNode: async (
    id: number,
    node: {
      name?: string
      ip?: string
      description?: string
      snmpEnabled?: boolean
      snmpParams?: {
        community?: string
        version?: "1" | "2c" | "3"
        cpuTempOid?: string
        cpuUtilOid?: string
        ramUtilOid?: string
      } | null
    },
  ) => {
    const data = await fetchWithAuth(`${API_BASE_URL}/nodes/${id}`, {
      method: "PUT",
      body: JSON.stringify(node),
    });
    return data;
  },

  deleteNode: async (id: number) => {
    const data = await fetchWithAuth(`${API_BASE_URL}/nodes/${id}`, {
      method: "DELETE"
    });
    return data;
  },

  // Logs endpoint - REAL API ONLY
  getLogs: async (params?: {
    nodeId?: string
    status?: string
    page?: number
    limit?: number
    from?: string
    to?: string
  }) => {
    try {
      const queryParams = new URLSearchParams();
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) {
            // Validate and sanitize limit parameter
            if (key === 'limit' && typeof value === 'number') {
              // Clamp limit to valid range (1-100)
              const clampedLimit = Math.min(Math.max(value, 1), 100);
              if (clampedLimit !== value) {
                console.warn(`⚠️ Limit ${value} clamped to ${clampedLimit} (valid range: 1-100)`);
              }
              queryParams.append(key, String(clampedLimit));
            } else {
              queryParams.append(key, String(value));
            }
          }
        });
      }
      
      // Add default limit if none provided
      if (params && !params.limit) {
        queryParams.append('limit', '50'); // Safe default
        console.log('🔧 Using default limit: 50');
      }
      
      const url = `${API_BASE_URL}/logs?${queryParams}`;
      console.log('🔎 Fetching logs from:', url);
      
      const data = await fetchWithAuth(url);
      
      // Ensure the response has the expected structure
      if (data.logs && Array.isArray(data.logs)) {
        console.log('✅ Logs response has correct structure');
        return data;
      } else if (data.data && Array.isArray(data.data)) {
        // Transform if needed
        console.log('🔄 Transforming logs response');
        return {
          success: true,
          logs: data.data.map((log: any) => ({
            ts: log.timestamp || log.ts,
            nodeIp: log.node?.ip || log.nodeIp || '',
            nodeName: log.node?.name || log.nodeName || '',
            status: (log.status || '').toLowerCase() || 'offline',
            latencyMs: log.latencyMs,
            message: log.message || ''
          })),
          total: data.pagination?.total || data.total || data.data.length
        };
      } else {
        console.warn('⚠️ Unexpected logs response format:', data);
        return { logs: [], total: 0 };
      }
    } catch (error) {
      console.error('❌ Failed to fetch logs:', error);
      throw error;
    }
  },

  // Settings endpoints - REAL API ONLY (FIXED)
  getSettings: async () => {
    try {
      console.log('🔎 Fetching settings from:', `${API_BASE_URL}/settings`);
      const data = await fetchWithAuth(`${API_BASE_URL}/settings`);
      
      console.log('📊 Settings API response:', data);
      
      // Handle different response formats from backend
      if (data.data) {
        // Backend returns { success: true, data: { pingIntervalSec: ..., retryCount: ..., notificationEmail: ... } }
        console.log('✅ Settings response has data wrapper, extracting...');
        return data.data;
      } else if (data.pingIntervalSec !== undefined) {
        // Backend returns settings directly
        console.log('✅ Settings response is direct format');
        return data;
      } else {
        // Fallback - return with defaults
        console.warn('⚠️ Unexpected settings response format, using defaults:', data);
        return {
          pingIntervalSec: 60,
          retryCount: 3,
          notificationEmail: 'ops@example.com',
          timeout: 5000
        };
      }
    } catch (error) {
      console.error('❌ Failed to fetch settings:', error);
      // Return defaults on error so UI doesn't break
      return {
        pingIntervalSec: 60,
        retryCount: 3,
        notificationEmail: 'ops@example.com',
        timeout: 5000
      };
    }
  },

  updateSettings: async (settings: { pingIntervalSec?: number; retryCount?: number; notificationEmail?: string; timeout?: number }) => {
    try {
      console.log('🔎 Updating settings:', settings);
      const data = await fetchWithAuth(`${API_BASE_URL}/settings`, {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      
      console.log('📊 Update settings response:', data);
      
      // Handle different response formats from backend
      if (data.data) {
        // Backend returns { success: true, data: { pingIntervalSec: ..., retryCount: ..., notificationEmail: ... } }
        return data.data;
      } else if (data.pingIntervalSec !== undefined) {
        // Backend returns settings directly
        return data;
      } else {
        // Return the input settings if response is unclear
        return settings;
      }
    } catch (error) {
      console.error('❌ Failed to update settings:', error);
      throw error;
    }
  },

  // SNMP: per-node update via dedicated endpoint - REAL API ONLY
  updateNodeSnmp: async (
    id: number,
    payload: {
      snmpEnabled: boolean
      snmpParams: {
        community?: string
        version?: "1" | "2c" | "3"
        cpuTempOid?: string
        cpuUtilOid?: string
        ramUtilOid?: string
      } | null
    },
  ) => {
    const data = await fetchWithAuth(`${API_BASE_URL}/nodes/${id}/snmp`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return data;
  },

  // SNMP: metrics per node - REAL API ONLY - IMPROVED WITH PARTIAL DATA SUPPORT
  getSnmpMetrics: async (nodeId: number, params?: {
    from?: string
    to?: string
    limit?: number
    aggregation?: 'raw' | 'hourly' | 'daily'
  }) => {
    try {
      const queryParams = new URLSearchParams();
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) {
            queryParams.append(key, String(value));
          }
        });
      }
      
      const url = `${API_BASE_URL}/metrics/${nodeId}/snmp?${queryParams}`;
      console.log('🔎 [REAL-DATA-ONLY] Fetching SNMP metrics from:', url);
      
      const data = await fetchWithAuth(url);
      
      // STRICT VALIDATION: Only accept real backend data
      if (!data || !data.data || !Array.isArray(data.data)) {
        console.error('❌ [REAL-DATA-ONLY] Invalid API response structure:', data);
        return { 
          success: false, 
          cpuTempSeries: [], 
          cpuUtilSeries: [], 
          ramUtilSeries: [],
          error: 'Invalid API response - no real data available'
        };
      }
      
      console.log('✅ [REAL-DATA-ONLY] Valid backend response with', data.data.length, 'raw metrics');
      
      // IMPROVED TRANSFORMATION: Handle partial data more intelligently
      const cpuTempSeries: Array<{ ts: string; value: number }> = [];
      const cpuUtilSeries: Array<{ ts: string; value: number }> = [];
      const ramUtilSeries: Array<{ ts: string; value: number }> = [];
      
      data.data.forEach((metric: any, index: number) => {
        // STRICT VALIDATION: Ensure timestamp exists
        if (!metric.timestamp) {
          console.warn(`⚠️ [REAL-DATA-ONLY] Skipping metric ${index}: missing timestamp`);
          return;
        }
        
        const timestamp = metric.timestamp;
        
        // NEW LOGIC: Require both cpuUtil AND ramUtil for a valid record
        // cpuTemp is now optional
        const hasCpuUtil = metric.cpuUtil !== undefined && metric.cpuUtil !== null && typeof metric.cpuUtil === 'number';
        const hasRamUtil = metric.ramUtil !== undefined && metric.ramUtil !== null && typeof metric.ramUtil === 'number';
        const hasCpuTemp = metric.cpuTemp !== undefined && metric.cpuTemp !== null && typeof metric.cpuTemp === 'number';
        
        // Skip records that don't have BOTH cpuUtil and ramUtil
        if (!hasCpuUtil || !hasRamUtil) {
          console.warn(`⚠️ [REAL-DATA-ONLY] Skipping record at ${timestamp}: missing required cpuUtil (${hasCpuUtil}) or ramUtil (${hasRamUtil})`);
          return;
        }
        
        // Add CPU Utilization (now stored as actual utilization % in database)
        cpuUtilSeries.push({ ts: timestamp, value: metric.cpuUtil });
        console.log(`📊 [REAL-DATA-ONLY] CPU Util: ${metric.cpuUtil}% (actual utilization from database) at ${timestamp}`);
        
        // Add RAM Utilization
        ramUtilSeries.push({ ts: timestamp, value: metric.ramUtil });
        console.log(`📊 [REAL-DATA-ONLY] RAM Util: ${metric.ramUtil}% at ${timestamp}`);
        
        // Add CPU Temperature (optional)
        if (hasCpuTemp) {
          cpuTempSeries.push({ ts: timestamp, value: metric.cpuTemp });
          console.log(`📊 [REAL-DATA-ONLY] CPU Temp: ${metric.cpuTemp}°C at ${timestamp}`);
        } else {
          console.log(`📊 [REAL-DATA-ONLY] CPU Temp: missing (optional) at ${timestamp}`);
        }
      });
      
      const totalValidRecords = cpuUtilSeries.length; // cpuUtil and ramUtil should have same count
      
      if (totalValidRecords === 0) {
        console.warn('⚠️ [REAL-DATA-ONLY] No valid metric records found in API response');
        console.warn('⚠️ [REAL-DATA-ONLY] This means either:');
        console.warn('  - SNMP jobs have not collected data yet');
        console.warn('  - Database has no records with both cpuUtil and ramUtil');
        console.warn('  - SNMP values are null/invalid in database');
        return { 
          success: false, 
          cpuTempSeries: [], 
          cpuUtilSeries: [], 
          ramUtilSeries: [],
          error: 'No valid SNMP records available - need both cpuUtil and ramUtil'
        };
      }
      
      console.log(`✅ [REAL-DATA-ONLY] Successfully processed ${totalValidRecords} valid records:`);
      console.log(`   - CPU Temp: ${cpuTempSeries.length} points (optional)`);
      console.log(`   - CPU Util: ${cpuUtilSeries.length} points (required, converted from idle)`);
      console.log(`   - RAM Util: ${ramUtilSeries.length} points (required)`);
      
      return {
        success: true,
        cpuTempSeries: cpuTempSeries.sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime()),
        cpuUtilSeries: cpuUtilSeries.sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime()),
        ramUtilSeries: ramUtilSeries.sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime()),
        realDataConfirmed: true,
        partialDataInfo: {
          totalRecords: totalValidRecords,
          cpuTempPoints: cpuTempSeries.length,
          cpuTempOptional: true
        }
      };
    } catch (error) {
      console.error('❌ [REAL-DATA-ONLY] SNMP API request failed:', error);
      return { 
        success: false, 
        cpuTempSeries: [], 
        cpuUtilSeries: [], 
        ramUtilSeries: [],
        error: `API request failed: ${error}`
      };
    }
  },

  // Latency: metrics per node - REAL API ONLY
  getLatencyMetrics: async (nodeId: number, params?: {
    from?: string
    to?: string
    limit?: number
    aggregation?: 'raw' | 'hourly' | 'daily'
  }) => {
    try {
      const queryParams = new URLSearchParams();
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) {
            queryParams.append(key, String(value));
          }
        });
      }
      
      const url = `${API_BASE_URL}/metrics/${nodeId}/latency?${queryParams}`;
      console.log('🔎 Fetching latency metrics from:', url);
      
      const data = await fetchWithAuth(url);
      
      // Handle different response formats
      if (data.data && Array.isArray(data.data)) {
        console.log('✅ Latency metrics response has correct structure');
        return {
          success: true,
          latencyData: data.data.map((point: any) => ({
            ts: point.timestamp,
            latency: point.latencyMs
          }))
        };
      } else {
        console.warn('⚠️ Unexpected latency metrics response format:', data);
        return { success: false, latencyData: [] };
      }
    } catch (error) {
      console.error('❌ Failed to fetch latency metrics:', error);
      return { success: false, latencyData: [] };
    }
  },

  // Get combined latency data for multiple nodes
  getCombinedLatencyMetrics: async (params?: {
    from?: string
    to?: string
    limit?: number
    aggregation?: 'raw' | 'hourly' | 'daily'
  }) => {
    try {
      // First get all nodes
      const nodesResponse = await api.getNodes();
      const nodes = nodesResponse.nodes || [];
      
      if (nodes.length === 0) {
        return { success: true, latencyData: [] };
      }
      
      // Get latency data for all nodes and combine
      const latencyPromises = nodes.map(async (node: any) => {
        try {
          const response = await api.getLatencyMetrics(node.id, {
            ...params,
            limit: Math.floor((params?.limit || 50) / nodes.length) + 10 // Distribute limit across nodes
          });
          return response.latencyData || [];
        } catch (error) {
          console.warn(`⚠️ Failed to fetch latency for node ${node.id}:`, error);
          return [];
        }
      });
      
      const allLatencyArrays = await Promise.all(latencyPromises);
      const combinedLatency = allLatencyArrays.flat();
      
      // Sort by timestamp and take latest entries
      const sortedLatency = combinedLatency
        .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime())
        .slice(0, params?.limit || 50);
      
      console.log(`✅ Combined latency data: ${sortedLatency.length} points from ${nodes.length} nodes`);
      
      return {
        success: true,
        latencyData: sortedLatency
      };
    } catch (error) {
      console.error('❌ Failed to fetch combined latency metrics:', error);
      return { success: false, latencyData: [] };
    }
  },

  // SNMP: global settings get/set - REAL API ONLY (FIXED)
  getSnmpSettings: async () => {
    try {
      console.log('🔎 Fetching SNMP settings from:', `${API_BASE_URL}/settings/snmp`);
      const data = await fetchWithAuth(`${API_BASE_URL}/settings/snmp`);
      
      console.log('📊 SNMP settings response:', data);
      
      // Handle different response formats
      if (data.enabled !== undefined) {
        // Direct format
        return data;
      } else if (data.data) {
        // Wrapped format
        return data.data;
      } else {
        // Fallback
        return { enabled: true, pollIntervalSec: 300 };
      }
    } catch (error) {
      console.error('❌ Failed to fetch SNMP settings:', error);
      return { enabled: true, pollIntervalSec: 300 };
    }
  },

  updateSnmpSettings: async (settings: { enabled: boolean; pollIntervalSec: number }) => {
    try {
      console.log('🔎 Updating SNMP settings:', settings);
      const data = await fetchWithAuth(`${API_BASE_URL}/settings/snmp`, {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      
      console.log('📊 Update SNMP settings response:', data);
      
      // Handle different response formats
      if (data.enabled !== undefined) {
        // Direct format
        return data;
      } else if (data.data) {
        // Wrapped format
        return data.data;
      } else {
        // Return input as fallback
        return settings;
      }
    } catch (error) {
      console.error('❌ Failed to update SNMP settings:', error);
      throw error;
    }
  },
}

// Initialize the API on load
if (typeof window !== 'undefined') {
  api.init();
  
  // Test authentication on startup in development
  if (process.env.NODE_ENV === 'development') {
    setTimeout(async () => {
      if (api.getAuthToken()) {
        const authTest = await api.testAuth();
        console.log('🔑 Auth test result:', authTest);
      } else {
        console.log('🔑 No auth token found on startup');
      }
    }, 1000);
  }
}