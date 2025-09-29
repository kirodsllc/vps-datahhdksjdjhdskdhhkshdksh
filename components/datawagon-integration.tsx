"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Server, 
  Play, 
  Square, 
  RotateCcw, 
  Monitor, 
  Cpu, 
  MemoryStick, 
  HardDrive, 
  Network,
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2
} from "lucide-react"

interface VPSData {
  id: number
  name: string
  status: string
  cpu: number
  memory: {
    used: number
    total: number
    percentage: number
  }
  disk: {
    used: number
    total: number
    percentage: number
  }
  ips: {
    ipv4: string[]
    ipv6: string[]
  }
  hostname: string
  os_name: string
}

interface DatawagonIntegrationProps {
  vpsId?: number
  showControls?: boolean
  showStats?: boolean
  autoRefresh?: boolean
  refreshInterval?: number
}

export default function DatawagonIntegration({
  vpsId,
  showControls = true,
  showStats = true,
  autoRefresh = true,
  refreshInterval = 30000
}: DatawagonIntegrationProps) {
  const [vpsData, setVpsData] = useState<VPSData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // Fetch VPS data
  const fetchVPSData = async () => {
    if (!vpsId) return

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/datawagon/vps/${vpsId}`, {
        headers: {
          'Authorization': 'Bearer demo-token', // Replace with actual auth
          'Content-Type': 'application/json'
        }
      })

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch VPS data')
      }

      // Transform API response to match our interface
      const vpsInfo = result.data.vps.data
      const transformedData: VPSData = {
        id: vpsInfo.vmid,
        name: vpsInfo.name,
        status: vpsInfo.status,
        cpu: Math.round(vpsInfo.cpu * 100),
        memory: {
          used: Math.round(vpsInfo.mem / (1024 * 1024)), // Convert to MB
          total: Math.round(vpsInfo.maxmem / (1024 * 1024)),
          percentage: Math.round((vpsInfo.mem / vpsInfo.maxmem) * 100)
        },
        disk: {
          used: Math.round(vpsInfo.virtualizor_stats.used_disk),
          total: Math.round(parseFloat(vpsInfo.virtualizor_stats.disk)),
          percentage: Math.round((vpsInfo.virtualizor_stats.used_disk / parseFloat(vpsInfo.virtualizor_stats.disk)) * 100)
        },
        ips: vpsInfo.ips,
        hostname: vpsInfo.hostname,
        os_name: vpsInfo.os_name
      }

      setVpsData(transformedData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred')
    } finally {
      setLoading(false)
    }
  }

  // Execute power action
  const executePowerAction = async (action: 'start' | 'stop' | 'restart') => {
    if (!vpsId) return

    setActionLoading(action)
    setError(null)

    try {
      const response = await fetch(`/api/datawagon/vps/${vpsId}/power`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer demo-token', // Replace with actual auth
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action })
      })

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || `Failed to ${action} VPS`)
      }

      // Refresh data after action
      setTimeout(() => {
        fetchVPSData()
      }, 2000)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred')
    } finally {
      setActionLoading(null)
    }
  }

  // Get VNC access
  const getVNCAccess = async () => {
    if (!vpsId) return

    setActionLoading('vnc')
    setError(null)

    try {
      const response = await fetch(`/api/datawagon/vps/${vpsId}/vnc`, {
        headers: {
          'Authorization': 'Bearer demo-token', // Replace with actual auth
          'Content-Type': 'application/json'
        }
      })

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Failed to get VNC access')
      }

      // Open VNC in new window
      window.open(result.data.vnc.url, '_blank', 'width=1024,height=768')

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred')
    } finally {
      setActionLoading(null)
    }
  }

  // Auto-refresh effect
  useEffect(() => {
    if (vpsId) {
      fetchVPSData()
    }

    if (autoRefresh && vpsId) {
      const interval = setInterval(fetchVPSData, refreshInterval)
      return () => clearInterval(interval)
    }
  }, [vpsId, autoRefresh, refreshInterval])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'stopped':
        return <Square className="h-4 w-4 text-red-500" />
      case 'starting':
      case 'stopping':
        return <Clock className="h-4 w-4 text-yellow-500" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      running: "default",
      stopped: "destructive",
      starting: "secondary",
      stopping: "secondary"
    }
    return <Badge variant={variants[status] || "outline"}>{status}</Badge>
  }

  const getUsageColor = (percentage: number) => {
    if (percentage >= 80) return "text-red-500"
    if (percentage >= 60) return "text-yellow-500"
    return "text-green-500"
  }

  if (!vpsId) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-32">
          <p className="text-muted-foreground">No VPS ID provided</p>
        </CardContent>
      </Card>
    )
  }

  if (loading && !vpsData) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-32">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          <p>Loading VPS data...</p>
        </CardContent>
      </Card>
    )
  }

  if (error && !vpsData) {
    return (
      <Card>
        <CardContent className="p-6">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button onClick={fetchVPSData} className="mt-4">
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!vpsData) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-32">
          <p className="text-muted-foreground">No VPS data available</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center">
                <Server className="h-5 w-5 mr-2" />
                {vpsData.name} (ID: {vpsData.id})
              </CardTitle>
              <CardDescription>
                {vpsData.hostname} • {vpsData.os_name}
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              {getStatusIcon(vpsData.status)}
              {getStatusBadge(vpsData.status)}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="resources">Resources</TabsTrigger>
              <TabsTrigger value="network">Network</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              {showControls && (
                <div>
                  <h4 className="font-semibold mb-3">Power Controls</h4>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => executePowerAction('start')}
                      disabled={vpsData.status === 'running' || !!actionLoading}
                    >
                      {actionLoading === 'start' ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4 mr-2" />
                      )}
                      Start
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => executePowerAction('stop')}
                      disabled={vpsData.status === 'stopped' || !!actionLoading}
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
                      size="sm"
                      onClick={() => executePowerAction('restart')}
                      disabled={vpsData.status !== 'running' || !!actionLoading}
                    >
                      {actionLoading === 'restart' ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <RotateCcw className="h-4 w-4 mr-2" />
                      )}
                      Restart
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={getVNCAccess}
                      disabled={vpsData.status !== 'running' || !!actionLoading}
                    >
                      {actionLoading === 'vnc' ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Monitor className="h-4 w-4 mr-2" />
                      )}
                      Console
                    </Button>
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-semibold mb-3">System Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <Label className="text-muted-foreground">Hostname</Label>
                    <p className="font-mono">{vpsData.hostname}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Operating System</Label>
                    <p>{vpsData.os_name}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Status</Label>
                    <p className="flex items-center">
                      {getStatusIcon(vpsData.status)}
                      <span className="ml-2">{vpsData.status}</span>
                    </p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">VPS ID</Label>
                    <p className="font-mono">{vpsData.id}</p>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="resources" className="space-y-4">
              {showStats && (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        <Cpu className="h-4 w-4 mr-2 text-muted-foreground" />
                        <span className="text-sm font-medium">CPU Usage</span>
                      </div>
                      <span className={`text-sm font-medium ${getUsageColor(vpsData.cpu)}`}>
                        {vpsData.cpu}%
                      </span>
                    </div>
                    <Progress value={vpsData.cpu} className="h-2" />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        <MemoryStick className="h-4 w-4 mr-2 text-muted-foreground" />
                        <span className="text-sm font-medium">Memory Usage</span>
                      </div>
                      <span className={`text-sm font-medium ${getUsageColor(vpsData.memory.percentage)}`}>
                        {vpsData.memory.used} MB / {vpsData.memory.total} MB ({vpsData.memory.percentage}%)
                      </span>
                    </div>
                    <Progress value={vpsData.memory.percentage} className="h-2" />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        <HardDrive className="h-4 w-4 mr-2 text-muted-foreground" />
                        <span className="text-sm font-medium">Disk Usage</span>
                      </div>
                      <span className={`text-sm font-medium ${getUsageColor(vpsData.disk.percentage)}`}>
                        {vpsData.disk.used} GB / {vpsData.disk.total} GB ({vpsData.disk.percentage}%)
                      </span>
                    </div>
                    <Progress value={vpsData.disk.percentage} className="h-2" />
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="network" className="space-y-4">
              <div>
                <h4 className="font-semibold mb-3 flex items-center">
                  <Network className="h-4 w-4 mr-2" />
                  IP Addresses
                </h4>
                <div className="space-y-3">
                  {vpsData.ips.ipv4.length > 0 && (
                    <div>
                      <Label className="text-sm text-muted-foreground">IPv4 Addresses</Label>
                      <div className="space-y-1">
                        {vpsData.ips.ipv4.map((ip, index) => (
                          <p key={index} className="font-mono text-sm bg-muted px-2 py-1 rounded">
                            {ip}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {vpsData.ips.ipv6.length > 0 && (
                    <div>
                      <Label className="text-sm text-muted-foreground">IPv6 Addresses</Label>
                      <div className="space-y-1">
                        {vpsData.ips.ipv6.map((ip, index) => (
                          <p key={index} className="font-mono text-sm bg-muted px-2 py-1 rounded">
                            {ip}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}