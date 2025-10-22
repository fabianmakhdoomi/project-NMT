"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, ResponsiveContainer } from "recharts"

interface StatusCardProps {
  title: string
  value: string | number
  subValue?: string
  sparklineData?: Array<{ value: number }>
  className?: string
}

export function StatusCard({ title, value, subValue, sparklineData, className }: StatusCardProps) {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div>
            <div className={`${title === "Nodes Online" ? "text-2xl font-bold text-green-400" : `${title === "Nodes Offline" ? "text-2xl font-bold text-red-500": "text-2xl font-bold text-muted-foreground"}`}`}>{value}</div>
            {subValue && <p className={`${title === "Nodes Online" ? "text-xs text-green-400" : `${title === "Nodes Offline" ? "text-xs text-red-500": "text-xs text-muted-foreground"}`}`}>{subValue}</p>}
          </div>
          {sparklineData && (
            <div className="w-20 h-12">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparklineData}>
                  <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
