"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { AppLayout } from "@/components/app-layout"
import { StatusCard } from "@/components/status-card"
import { LatencyChart } from "@/components/latency-chart"
import { UptimeDonut } from "@/components/uptime-donut"
import { LogsTable } from "@/components/logs-table"
import { QuickActionsCard } from "@/components/quick-actions-card"
import { SettingsOverviewCard } from "@/components/settings-overview-card"
import { AdminStatsCard } from "@/components/admin-stats-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, Shield, AlertTriangle } from "lucide-react"
import { api } from "@/lib/api"
import { SnmpCharts } from "@/components/snmp-charts"

export default function AdminDashboardPage() {
  const [nodes, setNodes] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [latencyData, setLatencyData] = useState<Array<{ ts: string; latency: number }>>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSnmpLoading, setIsSnmpLoading] = useState(false)
  const [snmpEnabledGlobal, setSnmpEnabledGlobal] = useState<boolean>(false)
  const [pollSec, setPollSec] = useState<number>(30)
  const [snmpNodeId, setSnmpNodeId] = useState<number | null>(null)
  const [cpuTempSeries, setCpuTempSeries] = useState<Array<{ ts: string; value: number }>>([])
  const [cpuUtilSeries, setCpuUtilSeries] = useState<Array<{ ts: string; value: number }>>([])
  const [ramUtilSeries, setRamUtilSeries] = useState<Array<{ ts: string; value: number }>>([])
  const [latencyRefreshInterval, setLatencyRefreshInterval] = useState<number>(30) // seconds (faster for admin)

  // Function to fetch latest SNMP data
  const fetchSnmpData = async () => {
    if (!snmpEnabledGlobal || !snmpNodeId) {
      console.log('🔧 Admin: SNMP fetch skipped: global disabled or no SNMP node');
      setCpuTempSeries([]);
      setCpuUtilSeries([]);
      setRamUtilSeries([]);
      return;
    }
    
    setIsSnmpLoading(true);
    try {
      console.log(`🔄 Admin: Fetching SNMP metrics for node ${snmpNodeId}...`);
      const response = await api.getSnmpMetrics(snmpNodeId, { 
        limit: 100, // More data points for admin
        aggregation: 'raw' 
      });
      
      if (response.success) {
        setCpuTempSeries(response.cpuTempSeries || []);
        setCpuUtilSeries(response.cpuUtilSeries || []);
        setRamUtilSeries(response.ramUtilSeries || []);
        
        const totalPoints = (response.cpuTempSeries?.length || 0) + 
                           (response.cpuUtilSeries?.length || 0) + 
                           (response.ramUtilSeries?.length || 0);
        console.log(`✅ Admin: Updated SNMP charts with ${totalPoints} total data points`);
      } else {
        console.warn('⚠️ Admin: No SNMP data received or request failed');
      }
    } catch (error) {
      console.error('❌ Admin: Failed to fetch SNMP data:', error);
    } finally {
      setIsSnmpLoading(false);
    }
  }

  // Function to fetch latest latency data
  const fetchLatencyData = async () => {
    try {
      console.log('🔄 Admin: Fetching combined latency data...')
      const response = await api.getCombinedLatencyMetrics({ 
        limit: 100, // More data points for admin
        aggregation: 'raw' 
      })
      
      if (response.success && response.latencyData) {
        setLatencyData(response.latencyData)
        console.log(`✅ Admin: Updated latency chart with ${response.latencyData.length} data points`)
      } else {
        console.warn('⚠️ Admin: No latency data received')
        setLatencyData([])
      }
    } catch (error) {
      console.error('❌ Admin: Failed to fetch latency data:', error)
    }
  }

  const fetchData = async () => {
    try {
      const [nodesResponse, logsResponse] = await Promise.all([api.getNodes(), api.getLogs({ limit: 20 })])

      let snmpSettings: { enabled: boolean; pollIntervalSec: number } = { enabled: false, pollIntervalSec: 30 }
      try {
        const maybeFn = (api as any)?.getSnmpSettings
        if (typeof maybeFn === "function") {
          snmpSettings = await maybeFn()
        }
      } catch (error) {
        console.error("Failed to fetch SNMP settings:", error)
      }

      setNodes(nodesResponse.nodes)
      setLogs(logsResponse.logs)
      setSnmpEnabledGlobal(!!snmpSettings.enabled)
      setPollSec(snmpSettings.pollIntervalSec ?? 30)
      const firstSnmpNode = nodesResponse.nodes.find((n: any) => n.snmpEnabled)
      setSnmpNodeId(firstSnmpNode ? firstSnmpNode.id : null)
      
      // Fetch initial latency data
      await fetchLatencyData()
      
      // Fetch initial SNMP data if available
      if (snmpSettings.enabled && firstSnmpNode) {
        await fetchSnmpData()
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleNodeAdded = () => {
    fetchData()
  }

  // Real-time latency data polling
  useEffect(() => {
    let latencyTimer: any
    
    if (latencyRefreshInterval >= 10) { // Minimum 10 seconds for admin
      latencyTimer = setInterval(fetchLatencyData, latencyRefreshInterval * 1000)
      console.log(`🔄 Admin: Latency auto-refresh set to ${latencyRefreshInterval} seconds`)
    }
    
    return () => {
      if (latencyTimer) {
        clearInterval(latencyTimer)
      }
    }
  }, [latencyRefreshInterval])

  // Real-time SNMP metrics polling
  useEffect(() => {
    let snmpTimer: any
    
    if (snmpEnabledGlobal && snmpNodeId && pollSec >= 5) {
      snmpTimer = setInterval(fetchSnmpData, pollSec * 1000)
      console.log(`🔄 Admin: SNMP auto-refresh set to ${pollSec} seconds for node ${snmpNodeId}`)
    }
    
    return () => {
      if (snmpTimer) {
        clearInterval(snmpTimer)
      }
    }
  }, [snmpEnabledGlobal, snmpNodeId, pollSec])

  if (isLoading) {
    return (
      <ProtectedRoute allowedRoles={["admin"]}>
        <AppLayout>
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-3 text-muted-foreground">Loading...</span>
          </div>
        </AppLayout>
      </ProtectedRoute>
    )
  }

  const totalNodes = nodes.length
  const onlineNodes = nodes.filter((node) => node.status === "online").length
  const offlineNodes = totalNodes - onlineNodes
  const uptimePercentage = totalNodes > 0 ? Math.round((onlineNodes / totalNodes) * 100) : 0
  const recentAlerts = logs.filter((log) => log.status === "offline").length
  const snmpEnabledCount = nodes.filter((n: any) => n.snmpEnabled).length
  const snmpMisconfigured = nodes
    .filter((n: any) => n.snmpEnabled)
    .some((n: any) => !n.snmpParams || !n.snmpParams.cpuTempOid || !n.snmpParams.cpuUtilOid || !n.snmpParams.ramUtilOid)

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                <Shield className="h-8 w-8 text-primary" />
                Admin Dashboard
              </h1>
              <p className="text-muted-foreground">Comprehensive network monitoring and management</p>
            </div>
          </div>

          {/* Admin-specific overview cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatusCard
              title="Total Nodes"
              value={totalNodes}
              subValue="Monitored devices"
              sparklineData={[]}
            />
            <StatusCard
              title="Nodes Online"
              value={onlineNodes}
              subValue={`${uptimePercentage}% uptime`}
              sparklineData={[]}
            />
            <StatusCard
              title="Nodes Offline"
              value={offlineNodes}
              subValue={offlineNodes > 0 ? "Requires attention" : "All systems operational"}
              sparklineData={[]}
            />
            <StatusCard
              title="Recent Alerts"
              value={recentAlerts}
              subValue="Last 24 hours"
              sparklineData={[]}
            />
          </div>

          {/* Admin Quick Actions and Settings */}
          <div className="grid gap-6 lg:grid-cols-3">
            <QuickActionsCard onNodeAdded={handleNodeAdded} />
            <SettingsOverviewCard />
            <AdminStatsCard
              totalNodes={totalNodes}
              onlineNodes={onlineNodes}
              offlineNodes={offlineNodes}
              recentAlerts={recentAlerts}
            />
          </div>

          {/* Performance Metrics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Performance Metrics
              </CardTitle>
              <CardDescription>Network latency and availability trends</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 lg:grid-cols-2">
                <LatencyChart data={latencyData} />
                <UptimeDonut onlinePct={uptimePercentage} />
              </div>
            </CardContent>
          </Card>

          {/* SNMP quick status card and charts panel */}
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>SNMP Status</CardTitle>
                <CardDescription>Overview of SNMP configuration across nodes</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground">Nodes with SNMP enabled</div>
                    <div className="text-2xl font-bold">{snmpEnabledCount}</div>
                  </div>
                  <div>
                    {!snmpEnabledGlobal && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        SNMP monitoring disabled globally
                      </div>
                    )}
                    {snmpEnabledGlobal && snmpMisconfigured && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <AlertTriangle className="h-4 w-4 text-orange-500" />
                        Some nodes have missing OIDs
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {snmpEnabledGlobal && snmpNodeId ? (
              <SnmpCharts 
                cpuTempSeries={cpuTempSeries} 
                cpuUtilSeries={cpuUtilSeries} 
                ramUtilSeries={ramUtilSeries}
                isLoading={isSnmpLoading}
              />
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>SNMP Metrics</CardTitle>
                  <CardDescription>
                    {snmpEnabledGlobal
                      ? "No nodes with SNMP enabled found."
                      : "SNMP monitoring disabled. Enable in Settings."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {snmpEnabledGlobal
                      ? "Enable SNMP on a node to view CPU and RAM metrics."
                      : "Turn on SNMP in Admin Settings to begin collecting metrics."}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Recent Activity */}
          <LogsTable logs={logs} />
        </div>
      </AppLayout>
    </ProtectedRoute>
  )
}