"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { AppLayout } from "@/components/app-layout"
import { StatusCard } from "@/components/status-card"
import { LatencyChart } from "@/components/latency-chart"
import { UptimeDonut } from "@/components/uptime-donut"
import { LogsTable } from "@/components/logs-table"
import { SnmpCharts } from "@/components/snmp-charts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"

export default function UserDashboardPage() {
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
  const [latencyRefreshInterval, setLatencyRefreshInterval] = useState<number>(60) // seconds

  // Function to fetch latest SNMP data
  const fetchSnmpData = async () => {
    if (!snmpEnabledGlobal || !snmpNodeId) {
      console.log('🔧 SNMP fetch skipped: global disabled or no SNMP node');
      setCpuTempSeries([]);
      setCpuUtilSeries([]);
      setRamUtilSeries([]);
      return;
    }
    
    setIsSnmpLoading(true);
    try {
      console.log(`🔄 Fetching SNMP metrics for node ${snmpNodeId}...`);
      
      const response = await api.getSnmpMetrics(snmpNodeId, { 
        limit: 50, 
        aggregation: 'raw' 
      });
      
      if (response.success && response.realDataConfirmed) {
        const tempCount = response.cpuTempSeries?.length || 0;
        const utilCount = response.cpuUtilSeries?.length || 0;
        const ramCount = response.ramUtilSeries?.length || 0;
        const totalPoints = tempCount + utilCount + ramCount;
        
        if (totalPoints > 0) {
          console.log(`✅ Setting ${totalPoints} real data points in charts`);
          setCpuTempSeries(response.cpuTempSeries || []);
          setCpuUtilSeries(response.cpuUtilSeries || []);
          setRamUtilSeries(response.ramUtilSeries || []);
        }
      } else {
        console.warn('⚠️ API request failed or no real data available');
      }
    } catch (error) {
      console.error('❌ Failed to fetch SNMP data:', error);
    } finally {
      setIsSnmpLoading(false);
    }
  }

  // Function to fetch latest latency data
  const fetchLatencyData = async () => {
    try {
      console.log('🔄 Fetching combined latency data...')
      const response = await api.getCombinedLatencyMetrics({ 
        limit: 50, 
        aggregation: 'raw' 
      })
      
      if (response.success && response.latencyData && response.latencyData.length > 0) {
        console.log(`✅ Updated latency chart with ${response.latencyData.length} real data points`)
        setLatencyData(response.latencyData)
      } else {
        console.warn('⚠️ No real latency data received')
        setLatencyData([])
      }
    } catch (error) {
      console.error('❌ Failed to fetch latency data:', error)
    }
  }

  // Initial data loading
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [nodesResponse, logsResponse, snmpSettings] = await Promise.all([
          api.getNodes(),
          api.getLogs({ limit: 20 }),
          api.getSnmpSettings(),
        ])
        
        setNodes(nodesResponse.nodes || [])
        setLogs(logsResponse.logs || [])
        setSnmpEnabledGlobal(!!snmpSettings.enabled)
        setPollSec(snmpSettings.pollIntervalSec ?? 30)
        
        const firstSnmpNode = (nodesResponse.nodes || []).find((n: any) => n.snmpEnabled)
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
    fetchData()
  }, [])

  // Real-time latency data polling
  useEffect(() => {
    let latencyTimer: any
    
    if (latencyRefreshInterval >= 30) {
      latencyTimer = setInterval(fetchLatencyData, latencyRefreshInterval * 1000)
      console.log(`🔄 Latency auto-refresh set to ${latencyRefreshInterval} seconds`)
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
      console.log(`🔄 SNMP auto-refresh set to ${pollSec} seconds for node ${snmpNodeId}`)
    }
    
    return () => {
      if (snmpTimer) {
        clearInterval(snmpTimer)
      }
    }
  }, [snmpEnabledGlobal, snmpNodeId, pollSec])

  if (isLoading) {
    return (
      <ProtectedRoute allowedRoles={["user"]}>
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

  return (
    <ProtectedRoute allowedRoles={["user"]}>
      <AppLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">Monitor your network infrastructure and performance</p>
          </div>

          {/* Status Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <LatencyChart data={latencyData} />
            <UptimeDonut onlinePct={uptimePercentage} />
          </div>

          {/* SNMP Metrics Panel */}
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
                    ? "Ask an admin to enable SNMP on one or more nodes."
                    : "Admins can enable SNMP globally in Admin Settings."}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Recent Logs */}
          <LogsTable logs={logs} />
        </div>
      </AppLayout>
    </ProtectedRoute>
  )
}