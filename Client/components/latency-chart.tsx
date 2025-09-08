"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface LatencyChartProps {
  data: Array<{
    ts: string
    latency: number
  }>
}

export function LatencyChart({ data }: LatencyChartProps) {
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  }

  const formatTooltipTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  // Show loading state or empty state
  const hasData = data && data.length > 0
  const sortedData = hasData ? [...data].sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime()) : []

  return (
    <Card>
      <CardHeader>
        <CardTitle>Network Latency</CardTitle>
        <CardDescription>
          {hasData 
            ? `Average response time over time (${data.length} data points)`
            : "Waiting for latency data..."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          {hasData ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sortedData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="ts" tickFormatter={formatTime} className="text-xs fill-muted-foreground" />
                <YAxis
                  label={{ value: "Latency (ms)", angle: -90, position: "insideLeft" }}
                  className="text-xs fill-muted-foreground"
                />
                <Tooltip
                  labelFormatter={formatTooltipTime}
                  formatter={(value: number) => [`${value}ms`, "Latency"]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="latency"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: "hsl(var(--primary))", strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <div className="text-center space-y-2">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="text-sm">Loading network latency data...</p>
                <p className="text-xs">Make sure ping jobs are running and nodes are online</p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
