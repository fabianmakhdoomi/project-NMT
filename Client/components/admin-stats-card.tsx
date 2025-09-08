"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Activity, AlertTriangle, CheckCircle, Clock } from "lucide-react"

interface AdminStatsCardProps {
  totalNodes: number
  onlineNodes: number
  offlineNodes: number
  recentAlerts: number
}

export function AdminStatsCard({ totalNodes, onlineNodes, offlineNodes, recentAlerts }: AdminStatsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          System Overview
        </CardTitle>
        <CardDescription>Network infrastructure status</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium">Online</span>
            </div>
            <div className="text-2xl font-bold text-green-600">{onlineNodes}</div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <span className="text-sm font-medium">Offline</span>
            </div>
            <div className="text-2xl font-bold text-red-600">{offlineNodes}</div>
          </div>
        </div>

        <div className="pt-4 border-t space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Total Nodes</span>
            <Badge variant="outline">{totalNodes}</Badge>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Recent Alerts</span>
            </div>
            <Badge variant={recentAlerts > 0 ? "destructive" : "secondary"}>{recentAlerts}</Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
