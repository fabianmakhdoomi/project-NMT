"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"

interface UptimeDonutProps {
  onlinePct: number
}

export function UptimeDonut({ onlinePct }: UptimeDonutProps) {
  const data = [
    { name: "Online", value: onlinePct, color: "hsl(var(--chart-1))" },
    { name: "Offline", value: 100 - onlinePct, color: "hsl(var(--chart-2))" },
  ]

  const renderCustomLabel = ({ cx, cy }: { cx: number; cy: number }) => {
    return (
      <text x={cx} y={cy} fill="hsl(var(--foreground))" textAnchor="middle" dominantBaseline="central">
        <tspan x={cx} dy="-0.5em" className="text-2xl font-bold">
          {onlinePct}%
        </tspan>
        <tspan x={cx} dy="1.2em" className="text-sm fill-muted-foreground">
          Uptime
        </tspan>
      </text>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>System Uptime</CardTitle>
        <CardDescription>Overall network availability</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={renderCustomLabel}
                outerRadius={80}
                innerRadius={50}
                fill="#8884d8"
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [`${value}%`, ""]}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "var(--radius)",
                }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
