"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { SnmpFormFields, type SnmpParams } from "@/components/snmp-form-fields"

interface NodeFormData {
  name: string
  ip: string
  description: string
  snmpEnabled?: boolean
  snmpParams?: SnmpParams | null
}

interface NodeFormProps {
  initialValues?: NodeFormData
  onSubmit: (data: NodeFormData) => Promise<void>
  submitLabel: string
  isLoading?: boolean
}

export function NodeForm({ initialValues, onSubmit, submitLabel, isLoading = false }: NodeFormProps) {
  const [formData, setFormData] = useState<NodeFormData>({
    name: "",
    ip: "",
    description: "",
    snmpEnabled: false,
    snmpParams: null,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (initialValues) {
      setFormData({
        ...(initialValues as any),
        name: initialValues.name,
        ip: initialValues.ip,
        description: initialValues.description,
      })
    }
  }, [initialValues])

  const validateIP = (ip: string): boolean => {
    const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
    const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$|^::$/
    return ipv4Regex.test(ip) || ipv6Regex.test(ip)
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = "Name is required"
    }

    if (!formData.ip.trim()) {
      newErrors.ip = "IP address is required"
    } else if (!validateIP(formData.ip.trim())) {
      newErrors.ip = "Please enter a valid IPv4 or IPv6 address"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return
    try {
      await onSubmit({
        name: formData.name.trim(),
        ip: formData.ip.trim(),
        description: formData.description.trim(),
        snmpEnabled: !!formData.snmpEnabled,
        snmpParams: formData.snmpEnabled ? formData.snmpParams || {} : null,
      } as any)
    } catch (error) {
      // Error handling is done in the parent component
    }
  }

  const handleChange = (field: keyof NodeFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field as string]) {
      setErrors((prev) => ({ ...prev, [field as string]: "" }))
    }
  }

  return (
    <DialogContent className="sm:max-w-[560px]">
      <DialogHeader>
        <DialogTitle>{initialValues ? "Edit Node" : "Add New Node"}</DialogTitle>
        <DialogDescription>
          {initialValues
            ? "Update the node information below."
            : "Add a new node to monitor. Enter the node details below."}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">
            Node Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            placeholder="web-server-1"
            aria-describedby={errors.name ? "name-error" : undefined}
          />
          {errors.name && (
            <p id="name-error" className="text-sm text-destructive">
              {errors.name}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="ip">
            IP Address <span className="text-destructive">*</span>
          </Label>
          <Input
            id="ip"
            value={formData.ip}
            onChange={(e) => handleChange("ip", e.target.value)}
            placeholder="192.168.1.100"
            aria-describedby={errors.ip ? "ip-error" : undefined}
          />
          {errors.ip && (
            <p id="ip-error" className="text-sm text-destructive">
              {errors.ip}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => handleChange("description", e.target.value)}
            placeholder="Ubuntu web server (optional)"
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="snmp-enabled">Enable SNMP</Label>
          <div className="flex items-center gap-3">
            <Switch
              id="snmp-enabled"
              checked={!!formData.snmpEnabled}
              onCheckedChange={(v) => handleChange("snmpEnabled", v)}
            />
            <span className="text-sm text-muted-foreground">Collect CPU Temp/Util and RAM Util via SNMP</span>
          </div>
        </div>

        {formData.snmpEnabled ? (
          <SnmpFormFields
            params={formData.snmpParams || { version: "2c", community: "public" }}
            onChange={(next) => handleChange("snmpParams", next)}
          />
        ) : null}

        <DialogFooter>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Saving..." : submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
