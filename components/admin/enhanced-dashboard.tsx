"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Server,
  Users,
  DollarSign,
  Bell,
  Settings,
  Play,
  Square,
  RotateCcw,
  Monitor,
  HardDrive,
  Cpu,
  MemoryStick,
  Zap
} from 'lucide-react'

interface SystemMetrics {
  cpu: number[]
  memory: number[]
  disk: number[]
  network: number[]
  timestamps: string[]
}

interface Alert {
  id: string
  vpsId: number
  type: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  message: string
  timestamp: Date
  resolved: boolean
}

interface VPSSystemMetrics {
  cpuUsage: number
  memoryUsage: number
  diskUsage: number
  networkIn: number
  networkOut: number
  uptime: number
  status: string
}

export function EnhancedDashboard() {
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics>({
    cpu: [],
    memory: [],
    disk: [],
    network: [],
    timestamps: []
  })
  
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [vpsMetrics, setVpsMetrics] = useState<VPSSystemMetrics[]>([])
  const [monitoringEnabled, setMonitoringEnabled] = useState(false)
  const [loading, setLoading] = useState(false)

  // Mock data for demonstration
  const mockSystemData = [
    { time: '00:00', cpu: 45, memory: 62, disk: 35, network: 120 },
    { time: '04:00', cpu: 32, memory: 58, disk: 36, network: 95 },
    { time: '08:00', cpu: 78, memory: 72, disk: 37, network: 220 },
    { time: '12:00', cpu: 85, memory: 81, disk: 38, network: 180 },
    { time: '16:00', cpu: 67, memory: 74, disk: 39, network: 150 },
    { time: '20:00', cpu: 42, memory: 68, disk: 40, network: 110 }
  ]

  const mockAlerts: Alert[] = [
    {
      id: '1',
      vpsId: 101,
      type: 'cpu',
      severity: 'high',
      message: 'CPU usage exceeded 85%',
      timestamp: new Date(),
      resolved: false
    },
    {
      id: '2', 
      vpsId: 102,
      type: 'memory',
      severity: 'medium',
      message: 'Memory usage above 80%',
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      resolved: false
    }
  ]

  const mockVpsMetrics: VPSSystemMetrics[] = [
    {
      cpuUsage: 45,
      memoryUsage: 62,
      diskUsage: 35,
      networkIn: 120,
      networkOut: 90,
      uptime: 3600000, // 1 hour
      status: 'online'
    },
    {
      cpuUsage: 23,
      memoryUsage: 41,
      diskUsage: 28,
      networkIn: 45,
      networkOut: 30,
      uptime: 86400000, // 1 day
      status: 'online'
    },
    {
      cpuUsage: 0,
      memoryUsage: 0,
      diskUsage: 25,
      networkIn: 0,
      networkOut: 0,
      uptime: 0,
      status: 'offline'
    }
  ]

  useEffect(() => {
    setVpsMetrics(mockVpsMetrics)
    setAlerts(mockAlerts)
  }, [])

  const handleToggleMonitoring = async () => {
    try {
      setLoading(true)
      
      const response = await fetch('/api/admin/enhanced-monitoring', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: monitoringEnabled ? 'stop_all_monitoring' : 'start_monitoring',
          vpsId: 1 // Example VPS ID
        })
      })
      
      const result = await response.json()
      
      if (result.success) {
        setMonitoringEnabled(!monitoringEnabled)
      }
    } catch (error) {
      console.error('Error toggling monitoring:', error)
    } finally {
      setLoading(false)
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-100'
      case 'high': return 'text-orange-600 bg-orange-100'
      case 'medium': return 'text-yellow-600 bg-yellow-100'
      case 'low': return 'text-blue-600 bg-blue-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const formatUptime = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)
    
    if (days > 0) return `${days}d ${hours % 24}h`
    if (hours > 0) return `${hours}h ${minutes % 60}m`
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`
    return 'Offline'
  }

  return (
    <div className="space-y-6">
      {/* System Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active VPS</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vpsMetrics.filter(v => v.status === 'online').length}</div>
            <p className="text-xs text-muted-foreground">
              {vpsMetrics.length} total instances
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{alerts.filter(a => !a.resolved).length}</div>
            <p className="text-xs text-muted-foreground">
              {alerts.filter(a => a.severity === 'critical').length} critical
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monitoring</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge variant={monitoringEnabled ? 'default' : 'secondary'}>
                {monitoringEnabled ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {vpsMetrics.length} VPS monitored
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">Operational</div>
            <p className="text-xs text-muted-foreground">
              99.9% uptime
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Real-time Metrics Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            System Performance Metrics
          </CardTitle>
          <CardDescription>Real-time performance data across all VPS instances</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockSystemData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="cpu" stroke="#8884d8" strokeWidth={2} name="CPU %" />
                <Line type="monotone" dataKey="memory" stroke="#82ca9d" strokeWidth={2} name="Memory %" />
                <Line type="monotone" dataKey="disk" stroke="#ffc658" strokeWidth={2} name="Disk %" />
                <Line type="monotone" dataKey="network" stroke="#ff7c7c" strokeWidth={2} name="Network MB/s" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* VPS Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="h-5 w-5" />
              VPS Status Overview
            </CardTitle>
            <CardDescription>Current status and resource usage</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {vpsMetrics.map((vps, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${
                    vps.status === 'online' ? 'bg-green-500' : 'bg-gray-400'
                  }`} />
                  <div>
                    <p className="font-medium">VPS-{101 + index}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatUptime(vps.uptime)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="text-center">
                    <Cpu className="h-4 w-4 mx-auto mb-1 text-blue-600" />
                    <p>{vps.cpuUsage}%</p>
                  </div>
                  <div className="text-center">
                    <MemoryStick className="h-4 w-4 mx-auto mb-1 text-green-600" />
                    <p>{vps.memoryUsage}%</p>
                  </div>
                  <div className="text-center">
                    <HardDrive className="h-4 w-4 mx-auto mb-1 text-orange-600" />
                    <p>{vps.diskUsage}%</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Active Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Active Alerts
            </CardTitle>
            <CardDescription>Current system alerts and notifications</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {alerts.map((alert) => (
              <div key={alert.id} className="flex items-start gap-3 p-3 border rounded-lg">
                <div className={`w-2 h-2 rounded-full mt-2 ${
                  alert.severity === 'critical' ? 'bg-red-500' :
                  alert.severity === 'high' ? 'bg-orange-500' :
                  alert.severity === 'medium' ? 'bg-yellow-500' : 'bg-blue-500'
                }`} />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className={getSeverityColor(alert.severity)}>
                      {alert.severity}
                    </Badge>
                    <span className="text-sm font-medium">VPS-{alert.vpsId}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{alert.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {alert.timestamp.toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Quick Actions
          </CardTitle>
          <CardDescription>Common administrative tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button 
              variant="outline" 
              className="h-auto p-4 flex flex-col gap-2"
              onClick={handleToggleMonitoring}
              disabled={loading}
            >
              <Monitor className="h-5 w-5" />
              <span className="text-sm">
                {monitoringEnabled ? 'Stop' : 'Start'} Monitoring
              </span>
            </Button>
            
            <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
              <Bell className="h-5 w-5" />
              <span className="text-sm">Send Notification</span>
            </Button>
            
            <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
              <Settings className="h-5 w-5" />
              <span className="text-sm">Configure Alerts</span>
            </Button>
            
            <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
              <Activity className="h-5 w-5" />
              <span className="text-sm">View Reports</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
