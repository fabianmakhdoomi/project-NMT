"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"

type Point = { ts: string; value: number }

export function SnmpCharts({
  cpuTempSeries,
  cpuUtilSeries,
  ramUtilSeries,
  isLoading = false,
}: {
  cpuTempSeries: Point[]
  cpuUtilSeries: Point[]
  ramUtilSeries: Point[]
  isLoading?: boolean
}) {
  const formatTime = (timestamp: string) =>
    new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  const formatTooltipTime = (timestamp: string) => new Date(timestamp).toLocaleString()

  // Helper function to create chart content or empty state
  const renderChart = (
    data: Point[],
    ChartComponent: any,
    title: string,
    description: string,
    unit: string,
    color: string,
    chartType?: 'line' | 'area' | 'bar',
    isOptional: boolean = false
  ) => {
    const hasData = data && data.length > 0
    const sortedData = hasData ? [...data].sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime()) : []

    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {title}
            {isOptional && (
              <span className="text-xs bg-muted px-2 py-1 rounded-full text-muted-foreground">
                Optional
              </span>
            )}
            {isLoading && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
            )}
          </CardTitle>
          <CardDescription>
            {hasData
              ? `${description} (${data.length} data points)`
              : isOptional && !hasData
              ? "No temperature data available - continuing with other metrics"
              : "Waiting for SNMP data..."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80 relative">
            {isLoading && (
              <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-10">
                <div className="text-center space-y-2">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="text-sm text-muted-foreground">Refreshing data...</p>
                </div>
              </div>
            )}
            {hasData ? (
              <ResponsiveContainer width="100%" height="100%">
                <ChartComponent data={sortedData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="ts" tickFormatter={formatTime} className="text-xs fill-muted-foreground" />
                  <YAxis
                    label={{ value: unit, angle: -90, position: "insideLeft" }}
                    className="text-xs fill-muted-foreground"
                  />
                  <Tooltip
                    labelFormatter={formatTooltipTime}
                    formatter={(v: number) => {
                      if (title === "CPU Utilization") {
                        return [`${v}${unit}`, "CPU Usage"];
                      }
                      return [`${v}${unit}`, title.split(' ')[0]];
                    }}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)",
                    }}
                  />
                  {chartType === 'line' && (
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke={color}
                      strokeWidth={2}
                      dot={{ fill: color, strokeWidth: 2, r: 3 }}
                      activeDot={{ r: 5, stroke: color, strokeWidth: 2 }}
                      connectNulls={false}
                    />
                  )}
                  {chartType === 'area' && (
                    <Area 
                      type="monotone" 
                      dataKey="value" 
                      stroke={color} 
                      fill={color} 
                      connectNulls={false}
                    />
                  )}
                  {chartType === 'bar' && (
                    <Bar dataKey="value" fill={color} />
                  )}
                </ChartComponent>
              </ResponsiveContainer>
            ) : isOptional ? (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <div className="text-center space-y-2">
                  <div className="text-4xl">🌡️</div>
                  <p className="text-sm">Temperature data not available</p>
                  <p className="text-xs">This metric is optional and other charts can still function</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <div className="text-center space-y-2">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="text-sm">Loading SNMP {title.toLowerCase()} data...</p>
                  <p className="text-xs">Make sure SNMP jobs are running and nodes are configured</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  // Check if we have the minimum required data (cpuUtil + ramUtil)
  const hasMinimumData = cpuUtilSeries.length > 0 && ramUtilSeries.length > 0;

  return (
    <div className="space-y-4">
      {!hasMinimumData && !isLoading && (
        <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
            <div className="text-lg">⚠️</div>
            <div>
              <p className="font-medium">Insufficient SNMP Data</p>
              <p className="text-sm">Both CPU utilization and RAM utilization are required. CPU temperature is optional.</p>
            </div>
          </div>
        </div>
      )}
      
      <div className="grid gap-6 lg:grid-cols-3">
        {renderChart(
          cpuTempSeries,
          LineChart,
          "CPU Temperature",
          "Device CPU temperature over time",
          "°C",
          "hsl(var(--chart-1))",
          'line',
          true // CPU temperature is optional
        )}
        {renderChart(
          cpuUtilSeries,
          AreaChart,
          "CPU Utilization",
          "Percentage CPU usage (actual utilization from SNMP)",
          "%",
          "hsl(var(--chart-2))",
          'area',
          false // CPU utilization is required
        )}
        {renderChart(
          ramUtilSeries,
          BarChart,
          "RAM Utilization",
          "Percentage memory usage",
          "%",
          "hsl(var(--chart-3))",
          'bar',
          false // RAM utilization is required
        )}
      </div>
    </div>
  )
}