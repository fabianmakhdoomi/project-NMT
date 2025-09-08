"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogTrigger } from "@/components/ui/dialog"
import { NodeForm } from "@/components/node-form"
import { Plus, Settings, Database } from "lucide-react"
import { useState } from "react"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"

interface QuickActionsCardProps {
  onNodeAdded?: () => void
}

export function QuickActionsCard({ onNodeAdded }: QuickActionsCardProps) {
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()

  const handleAddNode = async (data: { name: string; ip: string; description: string }) => {
    setIsSubmitting(true)
    try {
      await api.createNode(data)
      setShowAddDialog(false)
      toast({
        title: "Success",
        description: "Node added successfully",
      })
      onNodeAdded?.()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add node",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Quick Actions
        </CardTitle>
        <CardDescription>Manage your network infrastructure</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="w-full justify-start gap-2">
              <Plus className="h-4 w-4" />
              Add New Node
            </Button>
          </DialogTrigger>
          <NodeForm onSubmit={handleAddNode} submitLabel="Add Node" isLoading={isSubmitting} />
        </Dialog>

        <Button variant="outline" className="w-full justify-start gap-2 bg-transparent" asChild>
          <Link href="/admin/nodes">
            <Database className="h-4 w-4" />
            Manage Nodes
          </Link>
        </Button>
        <Button variant="outline" className="w-full justify-start gap-2 bg-transparent" asChild>
          <Link href="/admin/settings">
            <Settings className="h-4 w-4" />
            System Settings
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}
