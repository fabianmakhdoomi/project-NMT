"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { AppLayout } from "@/components/app-layout"
import { LogsTable } from "@/components/logs-table"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Download, RefreshCw, Shield } from "lucide-react"
import { api } from "@/lib/api"

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalLogs, setTotalLogs] = useState(0)
  const LOGS_PER_PAGE = 100 // Maximum allowed by backend

  const fetchLogs = async (page: number = 1) => {
    try {
      // Use 100 as the maximum allowed limit (backend limit is 1-100)
      const response = await api.getLogs({ 
        limit: LOGS_PER_PAGE,
        page: page
      })
      setLogs(response.logs)
      setTotalLogs(response.total || response.logs.length)
      console.log(`📊 Fetched ${response.logs.length} logs (page ${page}, total: ${response.total})`);
    } catch (error) {
      console.error("Failed to fetch logs:", error)
    }
  }

  useEffect(() => {
    const loadLogs = async () => {
      await fetchLogs(currentPage)
      setIsLoading(false)
    }
    loadLogs()
  }, [currentPage])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await fetchLogs(currentPage)
    setIsRefreshing(false)
  }

  const exportToCSV = () => {
    const headers = ["Timestamp", "Node Name", "IP Address", "Status", "Response Time", "Message"]
    const csvContent = [
      headers.join(","),
      ...logs.map((log) =>
        [log.ts, log.nodeName, log.nodeIp, log.status, log.latencyMs || "", `"${log.message}"`].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `network-logs-admin-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <ProtectedRoute allowedRoles={["admin"]}>
        <AppLayout>
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </AppLayout>
      </ProtectedRoute>
    )
  }

  const onlineEvents = logs.filter((l) => l.status === "online").length
  const offlineEvents = logs.filter((l) => l.status === "offline").length
  const avgLatency =
    logs.filter((l) => l.latencyMs).reduce((sum, l) => sum + l.latencyMs, 0) / logs.filter((l) => l.latencyMs).length

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                <Shield className="h-8 w-8 text-primary" />
                Admin Logs
              </h1>
              <p className="text-muted-foreground">Comprehensive monitoring logs and system analysis</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="gap-2 bg-transparent"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button onClick={exportToCSV} className="gap-2">
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </div>
          </div>

          {/* Enhanced Admin Stats */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Current Page</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{logs.length}</div>
                <p className="text-xs text-muted-foreground">of {totalLogs} total logs</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Online Events</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{onlineEvents}</div>
                <p className="text-xs text-muted-foreground">Successful connections</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Offline Events</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{offlineEvents}</div>
                <p className="text-xs text-muted-foreground">Failed connections</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Avg Latency</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{avgLatency ? Math.round(avgLatency) : 0}ms</div>
                <p className="text-xs text-muted-foreground">Response time</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Activity Overview</CardTitle>
            <CardDescription className="flex items-center gap-4">
                <span>Showing {logs.length} of {totalLogs} logs (Page {currentPage})</span>
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  Online: {onlineEvents}
                </Badge>
                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                  Offline: {offlineEvents}
                </Badge>
                <Badge variant="outline">
                  Success Rate: {logs.length > 0 ? Math.round((onlineEvents / logs.length) * 100) : 0}%
                </Badge>
              </CardDescription>
            </CardHeader>
          </Card>

          <LogsTable logs={logs} />
        </div>
      </AppLayout>
    </ProtectedRoute>
  )
}
