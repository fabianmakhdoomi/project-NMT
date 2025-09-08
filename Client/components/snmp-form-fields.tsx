"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export type SnmpParams = {
  community?: string
  version?: "1" | "2c" | "3"
  cpuTempOid?: string
  cpuUtilOid?: string
  ramUtilOid?: string
}

export function SnmpFormFields({
  params,
  onChange,
}: {
  params: SnmpParams
  onChange: (next: SnmpParams) => void
}) {
  const handle = (key: keyof SnmpParams, value: string) => onChange({ ...params, [key]: value })

  return (
    <div className="space-y-4 border rounded-md p-3">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="snmp-community">Community</Label>
          <Input
            id="snmp-community"
            placeholder="public"
            value={params.community || ""}
            onChange={(e) => handle("community", e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="snmp-version">SNMP Version</Label>
          <Select value={params.version || "2c"} onValueChange={(v) => handle("version", v as "1" | "2c" | "3")}>
            <SelectTrigger id="snmp-version">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">v1</SelectItem>
              <SelectItem value="2c">v2c</SelectItem>
              <SelectItem value="3">v3</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="snmp-cpu-temp">CPU Temp OID</Label>
          <Input
            id="snmp-cpu-temp"
            placeholder="1.3.6.1.4.1.x.x"
            value={params.cpuTempOid || ""}
            onChange={(e) => handle("cpuTempOid", e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="snmp-cpu-util">CPU Util OID</Label>
          <Input
            id="snmp-cpu-util"
            placeholder="1.3.6.1.4.1.y.y"
            value={params.cpuUtilOid || ""}
            onChange={(e) => handle("cpuUtilOid", e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="snmp-ram-util">RAM Util OID</Label>
          <Input
            id="snmp-ram-util"
            placeholder="1.3.6.1.4.1.z.z"
            value={params.ramUtilOid || ""}
            onChange={(e) => handle("ramUtilOid", e.target.value)}
          />
        </div>
      </div>
    </div>
  )
}
