"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { 
  ArrowLeft,
  Server,
  Activity,
  HardDrive,
  Cpu,
  MemoryStick,
  Network,
  MapPin,
  Calendar,
  DollarSign,
  Play,
  Square,
  RotateCcw,
  Power,
  Settings,
  Database,
  Shield,
  History,
  RefreshCw,
  Loader2,
  CheckCircle,
  AlertCircle,
  Clock,
  Globe,
  Zap
} from "lucide-react"
import { AdminVPSService } from "@/lib/datawagon-admin-service"
import { useToast } from "@/components/ui/use-toast"

interface VPSStats {
  cpu: { usage: number; cores: number }
  memory: { used: number; total: number; usage: number }
  disk: { used: number; total: number; usage: number }
  network: { inbound: number; outbound: number }
}

export default function VPSDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [vpsData, setVpsData] = useState<AdminVPSService | null>(null)
  const [vpsStats, setVpsStats] = useState<VPSStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const vpsId = params.id as string

  const fetchVPSData = async () => {
    try {
      setRefreshing(true)
      const response = await fetch(`/api/admin/vps/${vpsId}`)
      const result = await response.json()

      if (result.success) {
        setVpsData(result.data)
        // Simulate stats data - in real implementation, this would come from API
        setVpsStats({
          cpu: { usage: Math.floor(Math.random() * 80) + 10, cores: result.data.cpu || 2 },
          memory: { 
            used: Math.floor((result.data.memory || 2048) * 0.6), 
            total: result.data.memory || 2048, 
            usage: Math.floor(Math.random() * 70) + 20 
          },
          disk: { 
            used: Math.floor((result.data.disk || 50) * 0.4), 
            total: result.data.disk || 50, 
            usage: Math.floor(Math.random() * 60) + 15 
          },
          network: { 
            inbound: Math.floor(Math.random() * 100) + 10, 
            outbound: Math.floor(Math.random() * 80) + 5 
          }
        })
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch VPS details",
          className: "border-red-500 bg-red-50 text-red-900",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch VPS details",
        className: "border-red-500 bg-red-50 text-red-900",
      })
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const handleVPSAction = async (action: 'start' | 'stop' | 'restart') => {
    try {
      setActionLoading(action)
      
      const response = await fetch('/api/admin/vps/actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ vpsId: parseInt(vpsId), action })
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Success",
          description: `VPS ${action} action completed successfully!`,
          className: "border-green-500 bg-green-50 text-green-900",
        })
        await fetchVPSData()
      } else {
        toast({
          title: "Error",
          description: result.error || `Failed to ${action} VPS`,
          className: "border-red-500 bg-red-50 text-red-900",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${action} VPS`,
        className: "border-red-500 bg-red-50 text-red-900",
      })
    } finally {
      setActionLoading(null)
    }
  }

  useEffect(() => {
    if (vpsId) {
      fetchVPSData()
    }
  }, [vpsId])

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", icon: any }> = {
      active: { variant: "default", icon: CheckCircle },
      suspended: { variant: "secondary", icon: AlertCircle },
      cancelled: { variant: "destructive", icon: AlertCircle },
      terminated: { variant: "destructive", icon: AlertCircle }
    }
    const config = variants[status.toLowerCase()] || { variant: "outline", icon: Clock }
    const Icon = config.icon
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {status}
      </Badge>
    )
  }

  const getServerStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", icon: any }> = {
      running: { variant: "default", icon: Play },
      stopped: { variant: "destructive", icon: Square },
      restarting: { variant: "secondary", icon: RotateCcw },
      maintenance: { variant: "outline", icon: Settings }
    }
    const config = variants[status?.toLowerCase()] || { variant: "outline", icon: Activity }
    const Icon = config.icon
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {status || 'Unknown'}
      </Badge>
    )
  }

  const formatBytes = (bytes: number, decimals: number = 2): string => {
    if (bytes === 0) return '0 Bytes'
    
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
  }

  const isDisabled = vpsData?.status?.toLowerCase() === 'cancelled' || vpsData?.status?.toLowerCase() === 'terminated'

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading VPS details...</span>
        </div>
      </div>
    )
  }

  if (!vpsData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">VPS Not Found</h1>
          <p className="text-gray-600 mb-4">The requested VPS could not be found.</p>
          <Button onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{vpsData.name}</h1>
              <p className="text-gray-600">VPS ID: {vpsData.id}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              onClick={fetchVPSData}
              disabled={refreshing}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Status</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {getStatusBadge(vpsData.status || 'Unknown')}
                {getServerStatusBadge(vpsData.server_status)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Location</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{vpsData.location || 'N/A'}</div>
              <p className="text-xs text-muted-foreground">
                IP: {vpsData.ip_address || 'N/A'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Fee</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${vpsData.price || '0.00'}</div>
              <p className="text-xs text-muted-foreground">
                {vpsData.billing?.cycle || 'Monthly'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Next Billing</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {vpsData.billing?.due_date ? new Date(vpsData.billing.due_date).toLocaleDateString() : 'N/A'}
              </div>
              <p className="text-xs text-muted-foreground">
                Created: {vpsData.billing?.created_date ? new Date(vpsData.billing.created_date).toLocaleDateString() : 'N/A'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4 mb-8">
          <Button
            onClick={() => handleVPSAction('start')}
            disabled={isDisabled || actionLoading === 'start'}
            className="bg-green-600 hover:bg-green-700"
          >
            {actionLoading === 'start' ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            Start
          </Button>
          <Button
            variant="destructive"
            onClick={() => handleVPSAction('stop')}
            disabled={isDisabled || actionLoading === 'stop'}
          >
            {actionLoading === 'stop' ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Square className="h-4 w-4 mr-2" />
            )}
            Stop
          </Button>
          <Button
            variant="outline"
            onClick={() => handleVPSAction('restart')}
            disabled={isDisabled || actionLoading === 'restart'}
          >
            {actionLoading === 'restart' ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <RotateCcw className="h-4 w-4 mr-2" />
            )}
            Restart
          </Button>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="usage">Usage Stats</TabsTrigger>
            <TabsTrigger value="network">Network</TabsTrigger>
            <TabsTrigger value="backups">Backups</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Server Specifications */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Server className="h-5 w-5" />
                    Server Specifications
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">CPU Cores</span>
                    <span className="text-sm">{vpsData.cpu || 'N/A'} vCPU</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Memory</span>
                    <span className="text-sm">{formatBytes((vpsData.memory || 0) * 1024 * 1024)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Storage</span>
                    <span className="text-sm">{vpsData.disk || 'N/A'} GB SSD</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Operating System</span>
                    <span className="text-sm">{vpsData.os_name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Hostname</span>
                    <span className="text-sm">{vpsData.hostname || 'N/A'}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Billing Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    Billing Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Plan</span>
                    <span className="text-sm">{vpsData.plan || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Price</span>
                    <span className="text-sm">${vpsData.price || '0.00'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Billing Cycle</span>
                    <span className="text-sm">{vpsData.billing?.cycle || 'Monthly'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Status</span>
                    <span className="text-sm">{vpsData.billing?.status || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Next Due Date</span>
                    <span className="text-sm">
                      {vpsData.billing?.due_date ? new Date(vpsData.billing.due_date).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="usage" className="space-y-6">
            {vpsStats && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* CPU Usage */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">CPU Usage</CardTitle>
                    <Cpu className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{vpsStats.cpu.usage}%</div>
                    <Progress value={vpsStats.cpu.usage} className="mt-2" />
                    <p className="text-xs text-muted-foreground mt-2">
                      {vpsStats.cpu.cores} vCPU cores
                    </p>
                  </CardContent>
                </Card>

                {/* Memory Usage */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
                    <MemoryStick className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{vpsStats.memory.usage}%</div>
                    <Progress value={vpsStats.memory.usage} className="mt-2" />
                    <p className="text-xs text-muted-foreground mt-2">
                      {formatBytes(vpsStats.memory.used * 1024 * 1024)} / {formatBytes(vpsStats.memory.total * 1024 * 1024)}
                    </p>
                  </CardContent>
                </Card>

                {/* Disk Usage */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Disk Usage</CardTitle>
                    <HardDrive className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{vpsStats.disk.usage}%</div>
                    <Progress value={vpsStats.disk.usage} className="mt-2" />
                    <p className="text-xs text-muted-foreground mt-2">
                      {vpsStats.disk.used} GB / {vpsStats.disk.total} GB
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>

          <TabsContent value="network" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Network className="h-5 w-5" />
                  Network Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Primary IP</span>
                  <span className="text-sm font-mono">{vpsData.ip_address || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Additional IPs</span>
                  <span className="text-sm">{vpsData.additional_ips || 0}</span>
                </div>
                {vpsStats && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Inbound Traffic</span>
                      <span className="text-sm">{vpsStats.network.inbound} MB/s</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Outbound Traffic</span>
                      <span className="text-sm">{vpsStats.network.outbound} MB/s</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="backups" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Backup Management
                </CardTitle>
                <CardDescription>
                  Manage your VPS backups and snapshots
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Database className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No backups available</h3>
                  <p className="text-gray-600 mb-4">Backup functionality will be available soon.</p>
                  <Button disabled>
                    Create Backup
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  VPS Settings
                </CardTitle>
                <CardDescription>
                  Configure your VPS settings and preferences
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Settings panel</h3>
                  <p className="text-gray-600 mb-4">Advanced settings will be available soon.</p>
                  <Button disabled>
                    Configure Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}