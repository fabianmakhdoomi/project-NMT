"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { AppLayout } from "@/components/app-layout"
import { NodeTable } from "@/components/node-table"
import { NodeForm } from "@/components/node-form"
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Search, Database, RefreshCw } from "lucide-react"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"

interface Node {
  id: number
  name: string
  ip: string
  description: string
  status: "online" | "offline"
  lastSeen: string
  snmpEnabled?: boolean
  snmpParams?: {
    community?: string
    version?: "1" | "2c" | "3"
    cpuTempOid?: string
    cpuUtilOid?: string
    ramUtilOid?: string
  } | null
}

export default function NodesPage() {
  const [nodes, setNodes] = useState<Node[]>([])
  const [filteredNodes, setFilteredNodes] = useState<Node[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Dialog states
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedNode, setSelectedNode] = useState<Node | null>(null)

  // Filter states
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  const { toast } = useToast()

  const fetchNodes = async () => {
    try {
      const response = await api.getNodes()
      setNodes(response.nodes)
      setFilteredNodes(response.nodes)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch nodes",
        variant: "destructive",
      })
    }
  }

  useEffect(() => {
    const loadNodes = async () => {
      await fetchNodes()
      setIsLoading(false)
    }
    loadNodes()
  }, [])

  // Filter nodes based on search and status
  useEffect(() => {
    let filtered = nodes

    if (searchTerm) {
      filtered = filtered.filter(
        (node) =>
          node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          node.ip.includes(searchTerm) ||
          node.description.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((node) => node.status === statusFilter)
    }

    setFilteredNodes(filtered)
  }, [nodes, searchTerm, statusFilter])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await fetchNodes()
    setIsRefreshing(false)
    toast({
      title: "Refreshed",
      description: "Node list has been updated",
    })
  }

  const handleAddNode = async (data: {
    name: string
    ip: string
    description: string
    snmpEnabled?: boolean
    snmpParams?: Node["snmpParams"]
  }) => {
    setIsSubmitting(true)
    try {
      const response = await api.createNode(data as any)
      setNodes((prev) => [...prev, response.node as Node])
      setShowAddDialog(false)
      toast({ title: "Success", description: "Node added successfully" })
    } catch (error) {
      toast({ title: "Error", description: "Failed to add node", variant: "destructive" })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEditNode = async (data: {
    name: string
    ip: string
    description: string
    snmpEnabled?: boolean
    snmpParams?: Node["snmpParams"]
  }) => {
    if (!selectedNode) return
    setIsSubmitting(true)
    try {
      const response = await api.updateNode(selectedNode.id, data as any)
      setNodes((prev) => prev.map((node) => (node.id === selectedNode.id ? (response.node as Node) : node)))
      setShowEditDialog(false)
      setSelectedNode(null)
      toast({ title: "Success", description: "Node updated successfully" })
    } catch (error) {
      toast({ title: "Error", description: "Failed to update node", variant: "destructive" })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteNode = async () => {
    if (!selectedNode) return

    setIsDeleting(true)
    try {
      await api.deleteNode(selectedNode.id)
      setNodes((prev) => prev.filter((node) => node.id !== selectedNode.id))
      setShowDeleteDialog(false)
      setSelectedNode(null)
      toast({
        title: "Success",
        description: "Node deleted successfully",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete node",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const openEditDialog = (node: Node) => {
    setSelectedNode(node)
    setShowEditDialog(true)
  }

  const openDeleteDialog = (node: Node) => {
    setSelectedNode(node)
    setShowDeleteDialog(true)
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
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                <Database className="h-8 w-8 text-primary" />
                Node Management
              </h1>
              <p className="text-muted-foreground">Manage and monitor your network infrastructure</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="gap-2 bg-transparent"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Node
                  </Button>
                </DialogTrigger>
                <NodeForm onSubmit={handleAddNode} submitLabel="Add Node" isLoading={isSubmitting} />
              </Dialog>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Nodes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{nodes.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Online</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {nodes.filter((n) => n.status === "online").length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Offline</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {nodes.filter((n) => n.status === "offline").length}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle>Nodes</CardTitle>
              <CardDescription>Manage your monitored network devices</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Search nodes by name, IP, or description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="offline">Offline</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <NodeTable nodes={filteredNodes} onEdit={openEditDialog} onDelete={openDeleteDialog} />
            </CardContent>
          </Card>

          {/* Edit Dialog */}
          <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
            {selectedNode && (
              <NodeForm
                initialValues={{
                  name: selectedNode.name,
                  ip: selectedNode.ip,
                  description: selectedNode.description,
                  snmpEnabled: selectedNode.snmpEnabled ?? false,
                  snmpParams: selectedNode.snmpParams ?? undefined,
                }}
                onSubmit={handleEditNode}
                submitLabel="Update Node"
                isLoading={isSubmitting}
              />
            )}
          </Dialog>

          {/* Delete Confirmation Dialog */}
          <DeleteConfirmationDialog
            open={showDeleteDialog}
            onOpenChange={setShowDeleteDialog}
            onConfirm={handleDeleteNode}
            title="Delete Node"
            description={
              selectedNode
                ? `Are you sure you want to delete "${selectedNode.name}" (${selectedNode.ip})? This action cannot be undone.`
                : ""
            }
            isLoading={isDeleting}
          />
        </div>
      </AppLayout>
    </ProtectedRoute>
  )
}
