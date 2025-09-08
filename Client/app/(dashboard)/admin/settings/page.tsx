"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { AppLayout } from "@/components/app-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Settings, Save, Clock, Mail, RotateCcw, AlertCircle } from "lucide-react"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { Switch } from "@/components/ui/switch"

interface SettingsData {
  pingIntervalSec: number
  retryCount: number
  notificationEmail: string
  emailNotifications?: boolean
}

interface SnmpSettings {
  enabled: boolean
  pollIntervalSec: number
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData>({
    pingIntervalSec: 10,
    retryCount: 3,
    notificationEmail: "",
    emailNotifications: false,
  })
  const [originalSettings, setOriginalSettings] = useState<SettingsData>({
    pingIntervalSec: 10,
    retryCount: 3,
    notificationEmail: "",
    emailNotifications: false,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [hasChanges, setHasChanges] = useState(false)
  const [snmpSettings, setSnmpSettings] = useState<SnmpSettings>({ enabled: true, pollIntervalSec: 30 })
  const [snmpHasChanges, setSnmpHasChanges] = useState(false)
  const [originalSnmp, setOriginalSnmp] = useState<SnmpSettings>({ enabled: true, pollIntervalSec: 30 })

  const { toast } = useToast()

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await api.getSettings()
        const settingsData = {
          pingIntervalSec: response.pingIntervalSec || 10,
          retryCount: response.retryCount || 3,
          notificationEmail: response.notificationEmail || "",
          emailNotifications: response.emailNotifications || false,
        }
        setSettings(settingsData)
        setOriginalSettings(settingsData)
        const snmp = await api.getSnmpSettings()
        setSnmpSettings({ enabled: !!snmp.enabled, pollIntervalSec: snmp.pollIntervalSec ?? 30 })
        setOriginalSnmp({ enabled: !!snmp.enabled, pollIntervalSec: snmp.pollIntervalSec ?? 30 })
        setLastUpdated(new Date().toISOString())
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to load settings",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchSettings()
  }, [toast])

  useEffect(() => {
    const changed =
      settings.pingIntervalSec !== originalSettings.pingIntervalSec ||
      settings.retryCount !== originalSettings.retryCount ||
      settings.notificationEmail !== originalSettings.notificationEmail ||
      settings.emailNotifications !== originalSettings.emailNotifications
    setHasChanges(changed)
  }, [settings, originalSettings])

  useEffect(() => {
    const changed =
      snmpSettings.enabled !== originalSnmp.enabled || snmpSettings.pollIntervalSec !== originalSnmp.pollIntervalSec
    setSnmpHasChanges(changed)
  }, [snmpSettings, originalSnmp])

  const validateEmail = (email: string): boolean => {
    if (!email) return true // Email is optional
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (settings.pingIntervalSec < 5) {
      newErrors.pingIntervalSec = "Ping interval must be at least 5 seconds"
    } else if (settings.pingIntervalSec > 300) {
      newErrors.pingIntervalSec = "Ping interval cannot exceed 300 seconds"
    }

    if (settings.retryCount < 0) {
      newErrors.retryCount = "Retry count cannot be negative"
    } else if (settings.retryCount > 10) {
      newErrors.retryCount = "Retry count cannot exceed 10"
    }

    if (settings.notificationEmail && !validateEmail(settings.notificationEmail)) {
      newErrors.notificationEmail = "Please enter a valid email address"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validateForm()) return
    setIsSaving(true)
    try {
      await api.updateSettings(settings)
      setOriginalSettings(settings)
      setLastUpdated(new Date().toISOString())
      setHasChanges(false)
      toast({
        title: "Settings saved",
        description: "Your monitoring configuration has been updated",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveSnmp = async () => {
    if (snmpSettings.pollIntervalSec < 5 || snmpSettings.pollIntervalSec > 300) {
      setErrors((prev) => ({
        ...prev,
        pollInterval: "Polling interval must be between 5 and 300 seconds",
      }))
      return
    }
    setIsSaving(true)
    try {
      await api.updateSnmpSettings(snmpSettings)
      setOriginalSnmp(snmpSettings)
      setLastUpdated(new Date().toISOString())
      setSnmpHasChanges(false)
      toast({ title: "SNMP settings saved", description: "Global SNMP configuration updated" })
    } catch (e) {
      toast({ title: "Error", description: "Failed to save SNMP settings", variant: "destructive" })
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    setSettings(originalSettings)
    setErrors({})
    setHasChanges(false)
  }

  const handleResetSnmp = () => {
    setSnmpSettings(originalSnmp)
    setErrors((prev) => ({ ...prev, pollInterval: "" }))
    setSnmpHasChanges(false)
  }

  const handleChange = (field: keyof SettingsData, value: string | number) => {
    setSettings((prev) => {
      const updated = { ...prev, [field]: value };
      
      // AUTO-SYNC: Update emailNotifications flag when email changes
      if (field === 'notificationEmail') {
        const emailValue = value as string;
        const hasValidEmail = emailValue.trim() !== '' && validateEmail(emailValue);
        updated.emailNotifications = hasValidEmail;
        console.log('📧 AUTO-SYNC: Email changed to:', emailValue, '-> emailNotifications:', hasValidEmail);
      }
      
      return updated;
    });
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  const handleChangeSnmp = (field: keyof SnmpSettings, value: boolean | number) => {
    setSnmpSettings((prev) => ({ ...prev, [field]: value }))
    // Clear error when user starts typing
    if (errors.pollInterval) {
      setErrors((prev) => ({ ...prev, pollInterval: "" }))
    }
  }

  const formatLastUpdated = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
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

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AppLayout>
        <div className="space-y-6 max-w-2xl">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Settings className="h-8 w-8 text-primary" />
              System Settings
            </h1>
            <p className="text-muted-foreground">Configure network monitoring parameters and notifications</p>
          </div>

          {/* Settings Form */}
          <Card>
            <CardHeader>
              <CardTitle>Monitoring Configuration</CardTitle>
              <CardDescription>Adjust how frequently nodes are monitored and configure system behavior</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="pingInterval" className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Ping Interval (seconds)
                  </Label>
                  <Input
                    id="pingInterval"
                    type="number"
                    min="5"
                    max="300"
                    value={settings.pingIntervalSec}
                    onChange={(e) => handleChange("pingIntervalSec", Number.parseInt(e.target.value) || 5)}
                    aria-describedby={errors.pingIntervalSec ? "ping-interval-error" : undefined}
                  />
                  {errors.pingIntervalSec && (
                    <p id="ping-interval-error" className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.pingIntervalSec}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    How often to ping each node (minimum 5 seconds, maximum 300 seconds)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="retryCount">Retry Count</Label>
                  <Input
                    id="retryCount"
                    type="number"
                    min="0"
                    max="10"
                    value={settings.retryCount}
                    onChange={(e) => handleChange("retryCount", Number.parseInt(e.target.value) || 0)}
                    aria-describedby={errors.retryCount ? "retry-count-error" : undefined}
                  />
                  {errors.retryCount && (
                    <p id="retry-count-error" className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.retryCount}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Number of retry attempts before marking a node as offline (0-10)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notificationEmail" className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Notification Email
                    {settings.emailNotifications && (
                      <Badge variant="secondary" className="ml-2 text-xs">
                        Enabled
                      </Badge>
                    )}
                  </Label>
                  <Input
                    id="notificationEmail"
                    type="email"
                    placeholder="admin@example.com"
                    value={settings.notificationEmail}
                    onChange={(e) => handleChange("notificationEmail", e.target.value)}
                    aria-describedby={errors.notificationEmail ? "notification-email-error" : undefined}
                  />
                  {errors.notificationEmail && (
                    <p id="notification-email-error" className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.notificationEmail}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Email address to receive alerts and notifications. Email notifications are {settings.emailNotifications ? 'enabled' : 'disabled'} automatically.
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  {lastUpdated && (
                    <p className="text-sm text-muted-foreground">Last updated: {formatLastUpdated(lastUpdated)}</p>
                  )}
                  {hasChanges && (
                    <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50">
                      Unsaved changes
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={handleReset} disabled={!hasChanges || isSaving}>
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Reset
                  </Button>
                  <Button onClick={handleSave} disabled={!hasChanges || isSaving}>
                    <Save className="h-4 w-4 mr-2" />
                    {isSaving ? "Saving..." : "Save Settings"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* SNMP Settings card */}
          <Card>
            <CardHeader>
              <CardTitle>SNMP Monitoring</CardTitle>
              <CardDescription>Control global SNMP collection and polling</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="snmp-enabled" className="flex items-center gap-2">
                  SNMP Monitoring Enabled
                </Label>
                <div className="flex items-center gap-3">
                  <Switch
                    id="snmp-enabled"
                    checked={snmpSettings.enabled}
                    onCheckedChange={(v) => handleChangeSnmp("enabled", v)}
                  />
                  <span className="text-sm text-muted-foreground">
                    When disabled, SNMP charts are hidden across dashboards.
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="snmp-poll">SNMP Polling Interval (seconds)</Label>
                <Input
                  id="snmp-poll"
                  type="number"
                  min={5}
                  max={300}
                  value={snmpSettings.pollIntervalSec}
                  onChange={(e) => handleChangeSnmp("pollIntervalSec", Number.parseInt(e.target.value) || 5)}
                  aria-describedby={errors.pollInterval ? "snmp-poll-error" : undefined}
                />
                {errors.pollInterval && (
                  <p id="snmp-poll-error" className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {errors.pollInterval}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button variant="outline" onClick={handleResetSnmp} disabled={!snmpHasChanges}>
                  Reset
                </Button>
                <Button onClick={handleSaveSnmp} disabled={!snmpHasChanges || isSaving}>
                  {isSaving ? "Saving..." : "Save SNMP Settings"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Current Configuration Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Current Configuration</CardTitle>
              <CardDescription>Summary of active monitoring settings</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Ping Interval</span>
                    <Badge variant="secondary">{originalSettings.pingIntervalSec}s</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Retry Count</span>
                    <Badge variant="secondary">{originalSettings.retryCount}</Badge>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Email Notifications</span>
                    <Badge variant={originalSettings.emailNotifications ? "default" : "outline"}>
                      {originalSettings.emailNotifications ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  {originalSettings.notificationEmail && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Email</span>
                      <span className="text-sm text-muted-foreground font-mono">
                        {originalSettings.notificationEmail}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">SNMP Monitoring</span>
                    <Badge variant={originalSnmp.enabled ? "default" : "outline"}>
                      {originalSnmp.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  {originalSnmp.enabled && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Polling Interval</span>
                      <span className="text-sm text-muted-foreground font-mono">{originalSnmp.pollIntervalSec}s</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Help Information */}
          <Card>
            <CardHeader>
              <CardTitle>Configuration Guidelines</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm space-y-2">
                <p>
                  <strong>Ping Interval:</strong> Lower values provide more frequent monitoring but increase network
                  traffic. Recommended: 10-30 seconds for most environments.
                </p>
                <p>
                  <strong>Retry Count:</strong> Higher values reduce false positives but delay offline detection.
                  Recommended: 2-3 retries for stable networks.
                </p>
                <p>
                  <strong>Notifications:</strong> Configure an email address to receive alerts when nodes go offline or
                  come back online.
                </p>
                <p>
                  <strong>SNMP Monitoring:</strong> Enable SNMP monitoring to collect additional data from devices.
                  Adjust the polling interval to balance data freshness and network load.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    </ProtectedRoute>
  )
}
