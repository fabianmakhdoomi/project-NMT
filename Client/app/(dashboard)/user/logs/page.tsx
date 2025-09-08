"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { AppLayout } from "@/components/app-layout"
import { LogsTable } from "@/components/logs-table"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Download } from "lucide-react"
import { api } from "@/lib/api"

export default function UserLogsPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const response = await api.getLogs({ limit: 100 })
        setLogs(response.logs)
      } catch (error) {
        console.error("Failed to fetch logs:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchLogs()
  }, [])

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
    a.download = `network-logs-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <ProtectedRoute allowedRoles={["user"]}>
        <AppLayout>
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </AppLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute allowedRoles={["user"]}>
      <AppLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Network Logs</h1>
              <p className="text-muted-foreground">Comprehensive monitoring logs and activity history</p>
            </div>
            <Button onClick={exportToCSV} className="gap-2">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Activity Overview</CardTitle>
              <CardDescription>
                Total logs: {logs.length} | Online events: {logs.filter((l) => l.status === "online").length} | Offline
                events: {logs.filter((l) => l.status === "offline").length}
              </CardDescription>
            </CardHeader>
          </Card>

          <LogsTable logs={logs} />
        </div>
      </AppLayout>
    </ProtectedRoute>
  )
}
