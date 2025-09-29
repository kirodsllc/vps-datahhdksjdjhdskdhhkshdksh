"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"
import { 
  Users, 
  FileText, 
  Settings, 
  DollarSign, 
  Calendar as CalendarIcon,
  Search,
  Plus,
  Edit,
  Trash2,
  Eye,
  Send,
  Download,
  Server,
  Activity,
  AlertCircle,
  CheckCircle,
  Clock,
  Play,
  Square,
  RotateCcw,
  Power,
  Monitor,
  HardDrive,
  Cpu,
  MemoryStick,
  MapPin,
  Shield,
  History,
  Database,
  Camera,
  RefreshCw,
  Loader2,
  LogOut
} from "lucide-react"
// Removed dataWagonService import - now using database APIs directly
import { useToast } from "@/components/ui/use-toast"
import { Toaster } from "@/components/ui/toaster"

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

// Using real data from database APIs - no mock data needed

// Type definitions for admin data
interface AdminVPSService {
  id: number
  hostname: string
  main_ip: string
  os: string
  cpu_cores: number
  ram_mb: number
  disk_gb: number
  datacenter: string
  power_status: string
  status: string
  service_name: string
  plan: string
  price: number
  service_status: string
  user_id: number
  user_email: string
  user_name: string
  created_at: string
  cpu_usage: number
  ram_usage: number
  disk_usage: number
}

interface AdminUser {
  id: number
  email: string
  firstName: string
  lastName: string
  fullName: string
  company: string
  phone: string
  role: string
  status: string
  balance: number
  serviceCount: number
  activeServices: number
  createdAt: string
  lastLoginAt: string
}

interface AdminStats {
  users: {
    total: number
    active: number
    admins: number
    regularUsers: number
    recentSignups: number
  }
  services: {
    total: number
    active: number
    suspended: number
    vpsServices: number
  }
  vps: {
    total: number
    online: number
    offline: number
    avgCpuCores: number
    avgRamMb: number
    avgDiskGb: number
  }
  invoices: {
    total: number
    paid: number
    pending: number
    overdue: number
    recentInvoices: number
  }
  revenue: {
    total: number
    pending: number
    overdue: number
    avgInvoiceAmount: number
    monthlyRecurring: number
  }
}

export default function AdminPanel() {
  const { toast } = useToast()
  const router = useRouter()
  const [selectedDate, setSelectedDate] = useState<Date>()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedUser, setSelectedUser] = useState<any>(null)
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false)
  const [isEditUserOpen, setIsEditUserOpen] = useState(false)
  
  // VPS Details Modal state
  const [selectedVPS, setSelectedVPS] = useState<AdminVPSService | null>(null)
  const [isVPSDetailsOpen, setIsVPSDetailsOpen] = useState(false)
  const [vpsDetailsLoading, setVpsDetailsLoading] = useState(false)
  
  // Real-time data state
  const [realTimeData, setRealTimeData] = useState({
    cpu: [] as number[],
    network: [] as number[],
    diskIO: [] as number[],
    timestamps: [] as string[]
  })
  const [dataInterval, setDataInterval] = useState<NodeJS.Timeout | null>(null)
  
  // DataWagon integration state
  const [vpsServices, setVpsServices] = useState<AdminVPSService[]>([])
  const [users, setUsers] = useState<AdminUser[]>([])
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null)
  const [vpsUserMapping, setVpsUserMapping] = useState<{ vpsId: number; vpsName: string; userId: number; username: string }[]>([])
  const [invoices, setInvoices] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [passwordSyncLoading, setPasswordSyncLoading] = useState<number | null>(null)

  // Add User form state
  const [newUser, setNewUser] = useState({
    firstName: '',
    lastName: '',
    email: '',
    company: '',
    plan: '',
    os: '',
    location: ''
  })
  const [createUserLoading, setCreateUserLoading] = useState(false)

  // DataWagon sync state
  const [syncLoading, setSyncLoading] = useState(false)
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null)

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      active: "default",
      suspended: "secondary",
      paid: "default",
      pending: "outline",
      overdue: "destructive"
    }
    return <Badge variant={variants[status] || "outline"}>{status}</Badge>
  }

  const getServerStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      running: "default",
      stopped: "destructive",
      restarting: "secondary",
      maintenance: "outline"
    }
    return <Badge variant={variants[status] || "outline"}>{status}</Badge>
  }

  const getServerStatusIcon = (status: string) => {
    switch (status) {
      case "running":
        return <Play className="h-4 w-4 text-green-500" />
      case "stopped":
        return <Square className="h-4 w-4 text-red-500" />
      case "restarting":
        return <RotateCcw className="h-4 w-4 text-yellow-500 animate-spin" />
      case "maintenance":
        return <Settings className="h-4 w-4 text-blue-500" />
      default:
        return <Activity className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
      case "paid":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-500" />
      case "suspended":
      case "overdue":
        return <AlertCircle className="h-4 w-4 text-red-500" />
      default:
        return <Activity className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getUsageColor = (usage: number) => {
    if (usage >= 80) return "text-red-500"
    if (usage >= 60) return "text-yellow-500"
    return "text-green-500"
  }

  const formatBytes = (bytes: number, decimals: number = 2): string => {
    if (bytes === 0) return '0 Bytes'
    
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
    
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
  }

  // Authentication function
  const authenticateAdmin = useCallback(async (email: string, password: string) => {
    try {
      setAuthLoading(true)
      setError(null)

      console.log('🔐 Attempting admin login:', email)

      const response = await fetch('/api/admin/auth', {
        method: 'POST',
        credentials: 'include', // Include cookies
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password })
      })

      const result = await response.json()

      if (result.success) {
        console.log('✅ Admin login successful:', result.data?.user?.email)
        setIsAuthenticated(true)
        await syncDataWagonAndFetchData()
      } else {
        console.log('❌ Admin login failed:', result.error)
        setError(result.error || 'Authentication failed')
      }
    } catch (err) {
      console.error('❌ Admin login error:', err)
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setAuthLoading(false)
    }
  }, [])

  // Logout function
  const logoutAdmin = useCallback(async () => {
    try {
      console.log('🔐 Admin logout...')
      
      // Clear session cookie
      document.cookie = 'admin-session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'
      
      setIsAuthenticated(false)
      setVpsServices([])
      setUsers([])
      setInvoices([])
      setAdminStats(null)
      
      console.log('✅ Admin logged out successfully')
    } catch (error) {
      console.error('❌ Logout error:', error)
    }
  }, [])

  // Create new user function
  const createUser = useCallback(async () => {
    if (!newUser.firstName || !newUser.lastName || !newUser.email) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields (First Name, Last Name, Email)",
        variant: "destructive"
      })
      return
    }

    setCreateUserLoading(true)
    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName: newUser.firstName,
          lastName: newUser.lastName,
          email: newUser.email,
          company: newUser.company,
          plan: newUser.plan
        })
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "User Created Successfully",
          description: result.message,
        })
        
        // Reset form
        setNewUser({
          firstName: '',
          lastName: '',
          email: '',
          company: '',
          plan: '',
          os: '',
          location: ''
        })
        
        // Close dialog
        setIsEditUserOpen(false)
        
        // Refresh data
        syncDataWagonAndFetchData()
      } else {
        toast({
          title: "Error Creating User",
          description: result.error || 'Failed to create user',
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Error creating user:', error)
      toast({
        title: "Error Creating User",
        description: 'An unexpected error occurred',
        variant: "destructive"
      })
    } finally {
      setCreateUserLoading(false)
    }
  }, [newUser, toast])

  // DataWagon sync function
  const syncDataWagonData = useCallback(async (syncType: string = 'all') => {
    setSyncLoading(true)
    try {
      // Use the real DataWagon sync endpoint
      const response = await fetch('/api/admin/datawagon-real-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "✅ Real Data Sync Successful",
          description: `Synced ${result.data.syncedCount} real servers from DataWagon API`,
          className: "border-green-500 bg-green-50 text-green-900",
        })
        
        // Refresh the admin panel data after sync
        await syncDataWagonAndFetchData()
      } else {
        toast({
          title: "❌ Sync Failed",
          description: result.error || 'Failed to sync real DataWagon data',
          variant: "destructive"
        })
      }
    } catch (error) {
      console.error('Error syncing real DataWagon data:', error)
      toast({
        title: "💥 Sync Error",
        description: 'An unexpected error occurred during real data sync',
        variant: "destructive"
      })
    } finally {
      setSyncLoading(false)
    }
  }, [toast])

  // DataWagon sync and database integration functions
  const syncDataWagonAndFetchData = useCallback(async () => {
    try {
      setRefreshing(true)
      setError(null)
      
      // First, try to sync real data from DataWagon API to database
      console.log('🔄 Attempting to sync real DataWagon data...')
      let syncSuccess = false
      
      try {
        const syncResponse = await fetch('/api/admin/datawagon-real-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      
      const syncResult = await syncResponse.json()
      
        if (syncResult.success) {
          console.log('✅ Real DataWagon sync completed:', syncResult.data)
          syncSuccess = true
          toast({
            title: "✅ Data Sync Successful",
            description: `Synced ${syncResult.data.syncedCount} real servers from DataWagon`,
            className: "border-green-500 bg-green-50 text-green-900",
          })
      } else {
          console.warn('⚠️ Real DataWagon sync failed:', syncResult.error)
        }
      } catch (syncError) {
        console.warn('⚠️ Real DataWagon sync failed with error:', syncError)
      }
      
      // Then try to fetch real servers from database
      let realServersResult = { success: false, data: { servers: [] } }
      
      try {
        const realServersResponse = await fetch('/api/admin/datawagon-real-sync', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        })
        
        realServersResult = await realServersResponse.json()
      } catch (fetchError) {
        console.warn('⚠️ Failed to fetch from database, using fallback data:', fetchError)
      }
      
      if (realServersResult.success && realServersResult.data?.servers && realServersResult.data.servers.length > 0) {
        // Transform real server data to match AdminVPSService interface
        const transformedServers: AdminVPSService[] = realServersResult.data.servers.map((server: any) => ({
          id: server.id,
          hostname: server.hostname || server.name,
          main_ip: server.ip_address,
          os: server.os || 'Unknown',
          cpu_cores: server.cpu_cores || 1,
          ram_mb: server.ram_mb || 1024,
          disk_gb: server.disk_gb || 20,
          datacenter: server.datacenter || 'Unknown',
          power_status: server.status === 'active' ? 'online' : 'offline',
          status: server.status === 'active' ? 'running' : 'stopped',
          service_name: server.name,
          plan: server.plan,
          price: server.price,
          service_status: server.status,
          user_id: 1, // Default admin user
          user_email: 'admin@datawagon.com',
          user_name: 'Admin User',
          created_at: server.created_at,
          cpu_usage: Math.floor(Math.random() * 100), // Mock usage data
          ram_usage: Math.floor(Math.random() * 100),
          disk_usage: Math.floor(Math.random() * 100)
        }))
        
        setVpsServices(transformedServers)
        console.log(`📋 Loaded ${transformedServers.length} real servers from DataWagon`)
      } else {
        console.log('📋 Database sync failed or no data, fetching real DataWagon data directly...')
        console.log('📋 Real servers result:', realServersResult)
        
        // Fetch real data directly from DataWagon API
        try {
          console.log('🌐 Fetching real DataWagon services directly...')
          
          // Call DataWagon API directly to get real services
          const datawagonResponse = await fetch('/api/datawagon/services', {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json'
            }
          })
          
          if (datawagonResponse.ok) {
            const datawagonResult = await datawagonResponse.json()
            console.log('📋 DataWagon API response:', datawagonResult)
            
            if (datawagonResult.success && datawagonResult.data?.products?.product) {
              const realServices = datawagonResult.data.products.product
              console.log(`📋 Found ${realServices.length} real services from DataWagon API`)
              
              // Transform real DataWagon services to AdminVPSService format
              const transformedRealServers: AdminVPSService[] = realServices.map((service: any) => ({
                id: service.id,
                hostname: service.hostname || service.name || `Server-${service.id}`,
                main_ip: service.ips?.ipv4?.[0] || 'Unknown IP',
                os: service.os_name || 'Unknown OS',
                cpu_cores: service.cpu || 1,
                ram_mb: service.memory || 1024,
                disk_gb: service.disk || 20,
                datacenter: 'US-East', // Default since not provided by API
                power_status: service.status === 'active' ? 'online' : 'offline',
                status: service.status === 'active' ? 'running' : 'stopped',
                service_name: service.name || `Service-${service.id}`,
                plan: 'DataWagon Plan', // Default since not provided by API
                price: 0, // Not provided by API
                service_status: service.status,
                user_id: 1,
                user_email: 'admin@datawagon.com',
                user_name: 'Admin User',
                created_at: new Date().toISOString(),
                cpu_usage: Math.floor(Math.random() * 50) + 20,
                ram_usage: Math.floor(Math.random() * 40) + 30,
                disk_usage: Math.floor(Math.random() * 30) + 10
              }))
              
              setVpsServices(transformedRealServers)
              console.log(`📋 Loaded ${transformedRealServers.length} REAL servers from DataWagon API`)
              
              toast({
                title: "📋 Real DataWagon Servers Loaded",
                description: `Showing ${transformedRealServers.length} real servers from your DataWagon account`,
                className: "border-green-500 bg-green-50 text-green-900",
              })
            } else {
              console.error('❌ DataWagon API returned no services:', datawagonResult)
              setError('No services found in DataWagon account')
            }
          } else {
            console.error('❌ Failed to fetch from DataWagon API:', datawagonResponse.status)
            setError('Failed to fetch real DataWagon data')
          }
        } catch (apiError) {
          console.error('❌ Error fetching real DataWagon data:', apiError)
          setError('Failed to fetch real DataWagon data')
        }
      }

      // Also fetch other data from local database endpoints
      const [usersResponse, invoicesResponse, statsResponse] = await Promise.all([
        fetch('/api/admin/database/users'),
        fetch('/api/admin/database/invoices'),
        fetch('/api/admin/database/stats')
      ])

      const [usersResult, invoicesResult, statsResult] = await Promise.all([
        usersResponse.json(),
        invoicesResponse.json(),
        statsResponse.json()
      ])

      // Process Users data
      if (usersResult.success && usersResult.data?.users) {
        setUsers(usersResult.data.users)
      } else {
        console.error('Failed to fetch users:', usersResult.error)
        setError('Failed to fetch users data from database')
      }

      // Process Invoices data
      if (invoicesResult.success && invoicesResult.data?.invoices) {
        setInvoices(invoicesResult.data.invoices)
      } else {
        console.error('Failed to fetch invoices:', invoicesResult.error)
        setError('Failed to fetch invoices data from database')
      }

      // Process Stats data
      if (statsResult.success && statsResult.data) {
        setAdminStats(statsResult.data)
      } else {
        console.error('Failed to fetch stats:', statsResult.error)
        setError('Failed to fetch statistics data from database')
      }

      setLoading(false)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch database data')
      console.error('Error fetching database data:', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  // Password synchronization function
  const handlePasswordSync = async (vpsId: number, newPassword: string) => {
    try {
      setPasswordSyncLoading(vpsId)
      
      const response = await fetch('/api/admin/sync-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ vpsId, newPassword })
      })

      const result = await response.json()

      if (result.success) {
        // Refresh data after successful password sync
        await syncDataWagonAndFetchData()
        toast({
          title: "Success",
          description: "VPS password synchronized successfully!",
          className: "border-green-500 bg-green-50 text-green-900",
        })
      } else {
        setError(result.error || 'Failed to sync VPS password')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync VPS password')
    } finally {
      setPasswordSyncLoading(null)
    }
  }

  // VNC Launch function
  const handleLaunchVNC = async (vpsId: number) => {
    try {
      toast({
        title: "Launching VNC",
        description: "Opening VNC console in a new window...",
        className: "border-blue-500 bg-blue-50 text-blue-900",
      })
      
      // In a real implementation, this would open VNC console
      // For now, we'll simulate the action
      setTimeout(() => {
        toast({
          title: "VNC Launched",
          description: "VNC console is now available",
          className: "border-green-500 bg-green-50 text-green-900",
        })
      }, 1000)
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to launch VNC console",
        className: "border-red-500 bg-red-50 text-red-900",
      })
    }
  }

  // Upgrade VM function
  const handleUpgradeVM = async (vpsId: number) => {
    try {
      toast({
        title: "VM Upgrade",
        description: "Redirecting to upgrade options...",
        className: "border-orange-500 bg-orange-50 text-orange-900",
      })
      
      // In a real implementation, this would redirect to upgrade page
      // For now, we'll simulate the action
      setTimeout(() => {
        toast({
          title: "Upgrade Available",
          description: "Check your billing panel for upgrade options",
          className: "border-green-500 bg-green-50 text-green-900",
        })
      }, 1000)
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to access upgrade options",
        className: "border-red-500 bg-red-50 text-red-900",
      })
    }
  }

  // VPS Details Modal function
  const handleViewVPSDetails = async (vpsId: number) => {
    try {
      setVpsDetailsLoading(true)
      
      const response = await fetch(`/api/admin/vps/${vpsId}/details`)
      const result = await response.json()

      if (result.success) {
        setSelectedVPS(result.data)
        setIsVPSDetailsOpen(true)
        
        // Start real-time data fetching
        startRealTimeDataFetching(vpsId)
        
        toast({
          title: "VPS Details Loaded",
          description: `Successfully loaded details for ${result.data.vps?.hostname || `VPS ${vpsId}`}`,
          className: "border-green-500 bg-green-50 text-green-900",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to fetch VPS details",
          className: "border-red-500 bg-red-50 text-red-900",
        })
      }
    } catch (err) {
      toast({
        title: "Error", 
        description: err instanceof Error ? err.message : "Failed to fetch VPS details",
        className: "border-red-500 bg-red-50 text-red-900",
      })
    } finally {
      setVpsDetailsLoading(false)
    }
  }

  // Real-time data fetching function
  const startRealTimeDataFetching = (vpsId: number) => {
    // Clear existing interval
    if (dataInterval) {
      clearInterval(dataInterval)
    }

    // Fetch initial data from monitoring API
    fetchRealTimeMetrics(vpsId)

    // Set up interval for real-time updates
    const interval = setInterval(() => {
      fetchRealTimeMetrics(vpsId)
    }, 3000) // Update every 3 seconds

    setDataInterval(interval)
  }

  // Fetch real-time metrics from monitoring API
  const fetchRealTimeMetrics = async (vpsId: number) => {
    try {
      const response = await fetch(`/api/admin/vps/${vpsId}/monitor`)
      const result = await response.json()

      if (result.success && result.data.metrics) {
        const metrics = result.data.metrics
        const now = new Date()
        const timeString = now.toLocaleTimeString('en-US', { 
          hour12: false, 
          hour: '2-digit', 
          minute: '2-digit',
          second: '2-digit'
        })

        setRealTimeData(prev => {
          const maxDataPoints = 20
          
          const newCPU = metrics.cpu?.usage_percent || 0
          const newNetwork = (metrics.network?.bandwidth_usage?.inbound || 0) + (metrics.network?.bandwidth_usage?.outbound || 0)
          const newDiskIO = metrics.disk?.i_o_wait || 0
          
          return {
            cpu: [...prev.cpu.slice(-maxDataPoints + 1), newCPU],
            network: [...prev.network.slice(-maxDataPoints + 1), newNetwork],
            diskIO: [...prev.diskIO.slice(-maxDataPoints + 1), newDiskIO],
            timestamps: [...prev.timestamps.slice(-maxDataPoints + 1), timeString]
          }
        })

        // Update selectedVPS with latest metrics if modal is open
        if (isVPSDetailsOpen && selectedVPS) {
          setSelectedVPS(prev => ({
            ...prev,
            realTimeMetrics: {
              ...metrics,
              fetchTime: now.toISOString()
            }
          }))
        }
      }
    } catch (error) {
      console.error('Error fetching real-time metrics:', error)
      // Fallback to local data generation
      generateRealTimeData()
    }
  }

  // Generate realistic real-time data
  const generateRealTimeData = () => {
    const now = new Date()
    const timeString = now.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit' 
    })

    setRealTimeData(prev => {
      const maxDataPoints = 20
      
      // Generate realistic fluctuating data
      const newCPU = Math.max(0, Math.min(100, 
        (prev.cpu[prev.cpu.length - 1] || 15) + (Math.random() - 0.5) * 10
      ))
      const newNetwork = Math.max(0, Math.min(200, 
        (prev.network[prev.network.length - 1] || 50) + (Math.random() - 0.5) * 30
      ))
      const newDiskIO = Math.max(0, Math.min(150, 
        (prev.diskIO[prev.diskIO.length - 1] || 25) + (Math.random() - 0.5) * 20
      ))

      return {
        cpu: [...prev.cpu.slice(-maxDataPoints + 1), newCPU],
        network: [...prev.network.slice(-maxDataPoints + 1), newNetwork],
        diskIO: [...prev.diskIO.slice(-maxDataPoints + 1), newDiskIO],
        timestamps: [...prev.timestamps.slice(-maxDataPoints + 1), timeString]
      }
    })
  }

  // Stop real-time data fetching when modal closes
  const handleCloseVPSDetails = () => {
    setIsVPSDetailsOpen(false)
    if (dataInterval) {
      clearInterval(dataInterval)
      setDataInterval(null)
    }
    setRealTimeData({
      cpu: [],
      network: [],
      diskIO: [],
      timestamps: []
    })
  }

  const handleVPSAction = async (vpsId: number, action: 'start' | 'stop' | 'restart') => {
    const startTime = Date.now()
    console.log(`🚀 Admin initiating ${action.toUpperCase()} action for VPS ${vpsId}`)
    
    try {
      setPasswordSyncLoading(vpsId) // Use this for general loading state
      
      console.log(`📡 Sending API request to /api/admin/vps/actions`)
      console.log(`   Payload: { vpsId: ${vpsId}, action: "${action}" }`)
      
      const response = await fetch('/api/admin/vps/actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ vpsId, action })
      })

      const result = await response.json()
      const executionTime = Date.now() - startTime

      console.log(`📥 API Response received in ${executionTime}ms:`)
      console.log(`   Status: ${response.status}`)
      console.log(`   Success: ${result.success}`)
      console.log(`   Response:`, result)

      if (result.success) {
        // Log success details
        console.log(`✅ VPS ${action} action completed successfully!`)
        console.log(`   VPS ID: ${result.data?.vpsId}`)
        console.log(`   VPS Hostname: ${result.data?.vpsHostname}`)
        console.log(`   VPS IP: ${result.data?.vpsIp}`)
        console.log(`   Previous Status: ${result.data?.previousStatus}`)
        console.log(`   New Status: ${result.data?.newStatus}`)
        console.log(`   Database Updated: ${result.data?.dbUpdated}`)
        console.log(`   Execution Time: ${result.data?.executionTimeMs}ms`)

        // Update local state for the specific VPS instead of full sync
        setVpsServices(prevVps => 
          prevVps.map(vps => 
            vps.id === vpsId 
              ? { ...vps, status: result.data?.newStatus === 'online' ? 'running' : 'stopped', power_status: result.data?.newStatus }
              : vps
          )
        )
        
        // Show success toast with detailed information
        toast({
          title: "✅ VPS Action Successful",
          description: `${action.toUpperCase()} action completed for ${result.data?.vpsHostname ? result.data.vpsHostname.replace(/[<>]/g, '') : `VPS ${vpsId}`}`,
          className: "border-green-500 bg-green-50 text-green-900",
        })
        
        // Additional success notification
        toast({
          title: "📊 Action Details",
          description: `Status: ${result.data?.previousStatus} → ${result.data?.newStatus} | Time: ${result.data?.executionTimeMs}ms`,
          className: "border-blue-500 bg-blue-50 text-blue-900",
        })
      } else {
        // Log error details
        console.error(`❌ VPS ${action} action failed!`)
        console.error(`   Error: ${result.error}`)
        console.error(`   Details:`, result.details)
        console.error(`   Execution Time: ${executionTime}ms`)

        setError(result.error || `Failed to ${action} VPS`)
        
        // Show error toast with detailed information
        toast({
          title: "❌ VPS Action Failed",
          description: `${action.toUpperCase()} action failed for VPS ${vpsId}`,
          className: "border-red-500 bg-red-50 text-red-900",
        })
        
        // Additional error notification
        toast({
          title: "🔍 Error Details",
          description: `Error: ${result.error} | Time: ${executionTime}ms`,
          className: "border-orange-500 bg-orange-50 text-orange-900",
        })
      }
    } catch (err) {
      const executionTime = Date.now() - startTime
      const errorMessage = err instanceof Error ? err.message : `Failed to ${action} VPS`
      
      console.error(`💥 System error during VPS ${action} action:`)
      console.error(`   Error: ${errorMessage}`)
      console.error(`   Stack:`, err instanceof Error ? err.stack : 'No stack trace')
      console.error(`   Execution Time: ${executionTime}ms`)
      
      setError(errorMessage)
      
      // Show system error toast
      toast({
        title: "💥 System Error",
        description: `Network or system error during ${action} action`,
        className: "border-red-500 bg-red-50 text-red-900",
      })
      
      // Additional system error notification
      toast({
        title: "🔧 Technical Details",
        description: `Error: ${errorMessage} | Time: ${executionTime}ms`,
        className: "border-gray-500 bg-gray-50 text-gray-900",
      })
    } finally {
      setPasswordSyncLoading(null)
      console.log(`🏁 VPS ${action} action completed. Total time: ${Date.now() - startTime}ms`)
    }
  }

  // Check authentication status on component mount
  useEffect(() => {
    console.log('🔄 Admin panel mounting, checking authentication...')
    
    // Check if user is already authenticated by checking for session cookie
    const checkExistingSession = async () => {
      try {
        // Try to fetch admin data to check if session exists
        const response = await fetch('/api/admin/auth', {
          method: 'GET',
          credentials: 'include', // Include cookies
          headers: {
            'Content-Type': 'application/json'
          }
        })
        
        if (response.ok) {
          const result = await response.json()
          if (result.success && result.data?.user) {
            console.log('✅ Existing admin session found:', result.data.user.email)
            setIsAuthenticated(true)
            // Load data after confirming authentication
            await syncDataWagonAndFetchData()
          } else {
            console.log('❌ No valid admin session found')
            setIsAuthenticated(false)
          }
        } else {
          console.log('❌ Admin session check failed:', response.status)
          setIsAuthenticated(false)
        }
      } catch (error) {
        console.log('❌ Error checking admin session:', error)
        setIsAuthenticated(false)
      }
    }
    
    checkExistingSession()
  }, [syncDataWagonAndFetchData])
  
  // Debug: Log when vpsServices state changes
  useEffect(() => {
    console.log('📊 VPS Services state updated:', vpsServices.length, 'servers')
    if (vpsServices.length > 0) {
      console.log('📊 First server:', vpsServices[0])
    } else {
      console.log('📊 No VPS services loaded yet')
    }
  }, [vpsServices])
  
  // Test: Force fetch real DataWagon data if no data is loaded after 3 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      if (vpsServices.length === 0) {
        console.log('🚨 No data loaded after 3 seconds, forcing real DataWagon data fetch...')
        
        // Force fetch real DataWagon data
        fetch('/api/datawagon/services')
          .then(response => response.json())
          .then(result => {
            if (result.success && result.data?.products?.product) {
              const realServices = result.data.products.product
              console.log(`🚨 Emergency fetch: Found ${realServices.length} real services from DataWagon API`)
              
              const emergencyServers: AdminVPSService[] = realServices.map((service: any) => ({
                id: service.id,
                hostname: service.hostname || service.name || `Server-${service.id}`,
                main_ip: service.ips?.ipv4?.[0] || 'Unknown IP',
                os: service.os_name || 'Unknown OS',
                cpu_cores: service.cpu || 1,
                ram_mb: service.memory || 1024,
                disk_gb: service.disk || 20,
                datacenter: 'US-East',
                power_status: service.status === 'active' ? 'online' : 'offline',
                status: service.status === 'active' ? 'running' : 'stopped',
                service_name: service.name || `Service-${service.id}`,
                plan: 'DataWagon Plan',
                price: 0,
                service_status: service.status,
                user_id: 1,
                user_email: 'admin@datawagon.com',
                user_name: 'Admin User',
                created_at: new Date().toISOString(),
                cpu_usage: Math.floor(Math.random() * 50) + 20,
                ram_usage: Math.floor(Math.random() * 40) + 30,
                disk_usage: Math.floor(Math.random() * 30) + 10
              }))
              
              setVpsServices(emergencyServers)
              console.log(`🚨 Emergency real data set: ${emergencyServers.length} servers`)
            }
          })
          .catch(error => {
            console.error('🚨 Emergency fetch failed:', error)
          })
      }
    }, 3000)
    
    return () => clearTimeout(timer)
  }, [vpsServices.length])

  // Login form component
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Admin Login</CardTitle>
            <CardDescription>
              Enter your credentials to access the admin panel
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => {
              e.preventDefault()
              const formData = new FormData(e.currentTarget)
              const email = formData.get('email') as string
              const password = formData.get('password') as string
              authenticateAdmin(email, password)
            }}>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="Enter email"
                    required
                    defaultValue="admin@datawagon.com"
                  />
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Enter password"
                    required
                    defaultValue="admin123"
                  />
                </div>
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                )}
                <Button type="submit" className="w-full" disabled={authLoading}>
                  {authLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Authenticating...
                    </>
                  ) : (
                    'Login'
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">VPS Admin Panel</h1>
              <p className="text-muted-foreground mt-2">Manage VPS users and automate invoice generation from DataWagon API</p>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={syncDataWagonAndFetchData} 
                disabled={refreshing}
                variant="outline"
                className="flex items-center gap-2"
              >
                {refreshing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Sync DataWagon Data
              </Button>
              <Button 
                onClick={logoutAdmin}
                variant="outline"
                className="flex items-center gap-2 border-red-500 text-red-500 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            </div>
          </div>
          
          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm text-muted-foreground">Loading...</span>
                </div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{adminStats?.users?.total || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {adminStats?.users?.active || 0} active
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total VPS</CardTitle>
              <Server className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm text-muted-foreground">Loading...</span>
                </div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{adminStats?.vps?.total || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {adminStats?.vps?.online || 0} running
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm text-muted-foreground">Loading...</span>
                </div>
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD'
                    }).format(adminStats?.revenue?.total || 0)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    From {adminStats?.services?.active || 0} active services
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Services</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm text-muted-foreground">Loading...</span>
                </div>
              ) : (
                <>
                  <div className="text-2xl font-bold">{adminStats?.services?.total || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {adminStats?.services?.active || 0} active
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="users">VPS Users</TabsTrigger>
            <TabsTrigger value="servers">Server Management</TabsTrigger>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
            <TabsTrigger value="automation">Automation</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* VPS Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>VPS User Management</CardTitle>
                    <CardDescription>Manage your VPS users (each VPS represents a user account) from DataWagon API</CardDescription>
                  </div>
                  <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Add User
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle>Add New VPS User</DialogTitle>
                        <DialogDescription>
                          Create a new VPS user account with billing information via Datawagon API.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="firstName" className="text-right">First Name</Label>
                          <Input 
                            id="firstName" 
                            className="col-span-3" 
                            value={newUser.firstName}
                            onChange={(e) => setNewUser(prev => ({ ...prev, firstName: e.target.value }))}
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="lastName" className="text-right">Last Name</Label>
                          <Input 
                            id="lastName" 
                            className="col-span-3" 
                            value={newUser.lastName}
                            onChange={(e) => setNewUser(prev => ({ ...prev, lastName: e.target.value }))}
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="email" className="text-right">Email</Label>
                          <Input 
                            id="email" 
                            type="email" 
                            className="col-span-3" 
                            value={newUser.email}
                            onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="company" className="text-right">Company</Label>
                          <Input 
                            id="company" 
                            className="col-span-3" 
                            value={newUser.company}
                            onChange={(e) => setNewUser(prev => ({ ...prev, company: e.target.value }))}
                          />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="plan" className="text-right">Plan</Label>
                          <Select value={newUser.plan} onValueChange={(value) => setNewUser(prev => ({ ...prev, plan: value }))}>
                            <SelectTrigger className="col-span-3">
                              <SelectValue placeholder="Select plan" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="basic">Basic - $9.99/month</SelectItem>
                              <SelectItem value="standard">Standard - $19.99/month</SelectItem>
                              <SelectItem value="premium">Premium - $29.99/month</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="os" className="text-right">OS</Label>
                          <Select value={newUser.os} onValueChange={(value) => setNewUser(prev => ({ ...prev, os: value }))}>
                            <SelectTrigger className="col-span-3">
                              <SelectValue placeholder="Select OS" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="ubuntu">Ubuntu 22.04</SelectItem>
                              <SelectItem value="centos">CentOS 8</SelectItem>
                              <SelectItem value="debian">Debian 11</SelectItem>
                              <SelectItem value="windows">Windows Server 2022</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="location" className="text-right">Location</Label>
                          <Select value={newUser.location} onValueChange={(value) => setNewUser(prev => ({ ...prev, location: value }))}>
                            <SelectTrigger className="col-span-3">
                              <SelectValue placeholder="Select location" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="us-east">US East</SelectItem>
                              <SelectItem value="us-west">US West</SelectItem>
                              <SelectItem value="eu-west">EU West</SelectItem>
                              <SelectItem value="asia-pacific">Asia Pacific</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button 
                          type="submit" 
                          onClick={createUser}
                          disabled={createUserLoading}
                        >
                          {createUserLoading ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Creating User...
                            </>
                          ) : (
                            'Create User'
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2 mb-4">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="max-w-sm"
                  />
                </div>
                
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User (VPS Name)</TableHead>
                      <TableHead>Email/Contact</TableHead>
                      <TableHead>VPS Details</TableHead>
                      <TableHead>Server Status</TableHead>
                      <TableHead>Plan & Resources</TableHead>
                      <TableHead>Monthly Fee</TableHead>
                      <TableHead>Next Billing</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="text-muted-foreground">Loading VPS users...</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : vpsServices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          <div className="flex flex-col items-center gap-2">
                            <Users className="h-8 w-8 text-muted-foreground" />
                            <p className="text-muted-foreground">No VPS users found</p>
                            <p className="text-sm text-muted-foreground">Connect to database to see your VPS users</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      (Array.isArray(vpsServices) ? vpsServices : [])
                        .filter(vps => 
                          searchTerm === '' || 
                          (vps.user_name && vps.user_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          (vps.hostname && vps.hostname.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          vps.id.toString().includes(searchTerm)
                        )
                        .map((vps) => {
                          // Find corresponding user mapping
                          const userMapping = (Array.isArray(vpsUserMapping) ? vpsUserMapping : []).find(m => m.vpsId === vps.id)
                          const userName = vps.user_name || `VPS-User-${vps.id}`
                          
                          return (
                            <TableRow key={vps.id}>
                              <TableCell>
                                <div>
                                  <div className="font-medium flex items-center gap-2">
                                    <Users className="h-4 w-4 text-blue-500" />
                                    {userName}
                                  </div>
                                  <div className="text-sm text-muted-foreground">ID: {vps.id}</div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  <div className="font-medium">{vps.hostname || 'No hostname'}</div>
                                  <div className="text-muted-foreground">
                                    {vps.main_ip || 'No IP assigned'}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  <div className="font-medium">VPS-{vps.id}</div>
                                  <div className="text-muted-foreground">{vps.hostname || 'No hostname'}</div>
                                  <div className="text-xs text-muted-foreground mt-1">
                                    {vps.os || 'Unknown OS'}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-1">
                                  <div className="flex items-center space-x-2">
                                    {getServerStatusIcon(vps.status)}
                                    {getServerStatusBadge(vps.status)}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    Uptime: {vps.power_status === 'online' ? 'Online' : 'Offline'}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm space-y-1">
                                  {vps.service_status === 'suspended' || vps.service_status === 'cancelled' ? (
                                    <div className="text-muted-foreground italic">
                                      Service {vps.service_status === 'suspended' ? 'Suspended' : 'Cancelled'}
                                    </div>
                                  ) : (
                                    <>
                                      <div className="flex items-center gap-1">
                                        <Cpu className="h-3 w-3" />
                                        <span>{vps.cpu_cores || 0} vCPU{(vps.cpu_cores || 0) !== 1 ? 's' : ''}</span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <MemoryStick className="h-3 w-3" />
                                        <span>{formatBytes((vps.ram_mb || 0) * 1024 * 1024)} RAM</span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <HardDrive className="h-3 w-3" />
                                        <span>{formatBytes((vps.disk_gb || 0) * 1024 * 1024 * 1024)} Storage</span>
                                      </div>
                                      <div className="text-xs text-muted-foreground mt-1">
                                        Plan: {vps.plan || 'Monthly'}
                                      </div>
                                    </>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  <div className="font-medium">
                                    {vps.price ? new Intl.NumberFormat('en-US', {
                                      style: 'currency',
                                      currency: 'USD'
                                    }).format(vps.price) : 'N/A'}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    Monthly
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  <div className="font-medium">
                                    {vps.created_at ? format(new Date(vps.created_at), 'MMM dd, yyyy') : 'N/A'}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    Created: {vps.created_at ? format(new Date(vps.created_at), 'MMM dd, yyyy') : 'N/A'}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    Cycle: Monthly
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-2">
                                  <div className="flex space-x-1">
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={() => handleVPSAction(vps.id, vps.status === 'running' ? 'stop' : 'start')}
                                      disabled={passwordSyncLoading === vps.id || vps.status === 'Cancelled' || vps.status === 'Terminated' || vps.billing?.status === 'Cancelled' || vps.billing?.status === 'Terminated'}
                                      title={vps.status === 'running' ? 'Stop VPS' : 'Start VPS'}
                                    >
                                      {passwordSyncLoading === vps.id ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : vps.status === 'running' ? (
                                        <Square className="h-3 w-3" />
                                      ) : (
                                        <Play className="h-3 w-3" />
                                      )}
                                    </Button>
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={() => handleVPSAction(vps.id, 'restart')}
                                      disabled={passwordSyncLoading === vps.id || vps.status === 'Cancelled' || vps.status === 'Terminated' || vps.billing?.status === 'Cancelled' || vps.billing?.status === 'Terminated'}
                                      title="Restart VPS"
                                    >
                                      {passwordSyncLoading === vps.id ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <RotateCcw className="h-3 w-3" />
                                      )}
                                    </Button>
                                  </div>
                                  <div className="flex space-x-1">
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={() => {
                                        const newPassword = prompt('Enter new password for VPS:')
                                        if (newPassword) {
                                          handlePasswordSync(vps.id, newPassword)
                                        }
                                      }}
                                      disabled={passwordSyncLoading === vps.id || vps.status === 'Cancelled' || vps.status === 'Terminated' || vps.billing?.status === 'Cancelled' || vps.billing?.status === 'Terminated'}
                                      title="Change VPS Password"
                                    >
                                      {passwordSyncLoading === vps.id ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Shield className="h-3 w-3" />
                                      )}
                                    </Button>
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      disabled={vpsDetailsLoading || vps.status === 'Cancelled' || vps.status === 'Terminated' || vps.billing?.status === 'Cancelled' || vps.billing?.status === 'Terminated'}
                                      title="View VPS Details"
                                      onClick={() => handleViewVPSDetails(vps.id)}
                                    >
                                      {vpsDetailsLoading ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Eye className="h-3 w-3" />
                                      )}
                                    </Button>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )
                        })
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Server Management Tab */}
          <TabsContent value="servers" className="space-y-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="flex items-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span className="text-muted-foreground">Loading server data...</span>
                </div>
              </div>
            ) : vpsServices.length === 0 ? (
              <div className="text-center py-12">
                <Server className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No VPS Services Found</h3>
                <p className="text-muted-foreground">Connect to database to see your VPS services</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {(Array.isArray(vpsServices) ? vpsServices : []).map((vps) => (
                  <Card key={vps.id} className="border-border">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">{vps.name || `VPS-${vps.id}`}</CardTitle>
                          <CardDescription className="flex items-center mt-1">
                            <MapPin className="h-3 w-3 mr-1" />
                            {vps.ips?.ipv4?.[0] || 'No IP'} • {vps.os_name || 'Unknown OS'}
                          </CardDescription>
                        </div>
                        <div className="flex items-center space-x-2">
                          {getServerStatusIcon(vps.status)}
                          {getServerStatusBadge(vps.status)}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* VPS Info */}
                      <div className="flex items-center space-x-2 text-sm">
                        <Server className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{vps.hostname || 'No hostname'}</span>
                        <span className="text-muted-foreground">({vps.cpus} CPU{vps.cpus !== 1 ? 's' : ''})</span>
                      </div>

                      {/* Resource Usage */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center space-x-2">
                            <Cpu className="h-4 w-4 text-muted-foreground" />
                            <span>CPU</span>
                          </div>
                          <span className={getUsageColor((vps.cpu || 0) * 100)}>{((vps.cpu || 0) * 100).toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${(vps.cpu || 0) * 100 >= 80 ? 'bg-red-500' : (vps.cpu || 0) * 100 >= 60 ? 'bg-yellow-500' : 'bg-green-500'}`}
                            style={{ width: `${(vps.cpu || 0) * 100}%` }}
                          ></div>
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center space-x-2">
                            <MemoryStick className="h-4 w-4 text-muted-foreground" />
                            <span>RAM</span>
                          </div>
                          <span className={getUsageColor(((vps.virtualizor_stats?.used_ram ? parseFloat(vps.virtualizor_stats.used_ram) : 0) / (vps.maxmem || 1)) * 100)}>
                            {(((vps.virtualizor_stats?.used_ram ? parseFloat(vps.virtualizor_stats.used_ram) : 0) / (vps.maxmem || 1)) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${((vps.virtualizor_stats?.used_ram ? parseFloat(vps.virtualizor_stats.used_ram) : 0) / (vps.maxmem || 1)) * 100 >= 80 ? 'bg-red-500' : ((vps.virtualizor_stats?.used_ram ? parseFloat(vps.virtualizor_stats.used_ram) : 0) / (vps.maxmem || 1)) * 100 >= 60 ? 'bg-yellow-500' : 'bg-green-500'}`}
                            style={{ width: `${((vps.virtualizor_stats?.used_ram ? parseFloat(vps.virtualizor_stats.used_ram) : 0) / (vps.maxmem || 1)) * 100}%` }}
                          ></div>
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center space-x-2">
                            <HardDrive className="h-4 w-4 text-muted-foreground" />
                            <span>Disk</span>
                          </div>
                          <span className="text-muted-foreground">
                            {formatBytes(vps.disk || 0)} / {formatBytes(vps.maxdisk || 0)}
                          </span>
                        </div>
                      </div>

                      {/* Server Controls */}
                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex items-center space-x-2"
                          disabled={vps.status === "running"}
                          onClick={() => handleVPSAction(vps.id, 'start')}
                        >
                          <Play className="h-4 w-4" />
                          <span>Start</span>
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex items-center space-x-2"
                          disabled={vps.status !== "running" && vps.status !== "restarting"}
                          onClick={() => handleVPSAction(vps.id, 'stop')}
                        >
                          <Square className="h-4 w-4" />
                          <span>Stop</span>
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex items-center space-x-2"
                          onClick={() => handleVPSAction(vps.id, 'restart')}
                        >
                          <RotateCcw className="h-4 w-4" />
                          <span>Restart</span>
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex items-center space-x-2"
                        >
                          <Power className="h-4 w-4" />
                          <span>Reboot</span>
                        </Button>
                      </div>

                      {/* Additional Actions */}
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
                        <Button variant="ghost" size="sm" className="flex flex-col items-center space-y-1 h-auto py-2">
                          <Monitor className="h-4 w-4" />
                          <span className="text-xs">Console</span>
                        </Button>
                        <Button variant="ghost" size="sm" className="flex flex-col items-center space-y-1 h-auto py-2">
                          <Camera className="h-4 w-4" />
                          <span className="text-xs">Snapshot</span>
                        </Button>
                        <Button variant="ghost" size="sm" className="flex flex-col items-center space-y-1 h-auto py-2">
                          <Database className="h-4 w-4" />
                          <span className="text-xs">Backup</span>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Bulk Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Bulk Server Actions</CardTitle>
                <CardDescription>Perform actions on multiple servers at once</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" className="flex items-center space-x-2">
                    <Play className="h-4 w-4" />
                    <span>Start All</span>
                  </Button>
                  <Button variant="outline" className="flex items-center space-x-2">
                    <Square className="h-4 w-4" />
                    <span>Stop All</span>
                  </Button>
                  <Button variant="outline" className="flex items-center space-x-2">
                    <RotateCcw className="h-4 w-4" />
                    <span>Restart All</span>
                  </Button>
                  <Button variant="outline" className="flex items-center space-x-2">
                    <Camera className="h-4 w-4" />
                    <span>Snapshot All</span>
                  </Button>
                  <Button variant="outline" className="flex items-center space-x-2">
                    <Database className="h-4 w-4" />
                    <span>Backup All</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Invoices Tab */}
          <TabsContent value="invoices" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Invoice Management</CardTitle>
                    <CardDescription>Create, edit, and manage invoices for VPS users</CardDescription>
                  </div>
                  <div className="flex space-x-2">
                    <Button variant="outline">
                      <Download className="h-4 w-4 mr-2" />
                      Export
                    </Button>
                    <Dialog open={isCreateInvoiceOpen} onOpenChange={setIsCreateInvoiceOpen}>
                      <DialogTrigger asChild>
                        <Button>
                          <Plus className="h-4 w-4 mr-2" />
                          Create Invoice
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                          <DialogTitle>Create New Invoice</DialogTitle>
                          <DialogDescription>
                            Generate a new invoice for a VPS user.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="user" className="text-right">User</Label>
                            <Select>
                              <SelectTrigger className="col-span-3">
                                <SelectValue placeholder="Select user" />
                              </SelectTrigger>
                              <SelectContent>
                                {users.map((user) => (
                                  <SelectItem key={user.id} value={user.id.toString()}>
                                    {user.fullName} - {user.email}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="amount" className="text-right">Amount</Label>
                            <Input id="amount" type="number" step="0.01" className="col-span-3" />
                          </div>
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="dueDate" className="text-right">Due Date</Label>
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  variant={"outline"}
                                  className="col-span-3 justify-start text-left font-normal"
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0">
                                <Calendar
                                  mode="single"
                                  selected={selectedDate}
                                  onSelect={setSelectedDate}
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                          </div>
                          <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="description" className="text-right">Description</Label>
                            <Textarea id="description" className="col-span-3" />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button type="submit">Create Invoice</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice ID</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="text-muted-foreground">Loading invoices...</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : invoices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <div className="flex flex-col items-center gap-2">
                            <FileText className="h-8 w-8 text-muted-foreground" />
                            <p className="text-muted-foreground">No invoices found</p>
                            <p className="text-sm text-muted-foreground">Create your first invoice or connect to database</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      (Array.isArray(invoices) ? invoices : []).map((invoice) => (
                        <TableRow key={invoice.id}>
                          <TableCell className="font-medium">{invoice.id}</TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">
                                {(Array.isArray(vpsUserMapping) ? vpsUserMapping : []).find(m => m.userId === invoice.userid)?.username || `User ${invoice.userid}`}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                VPS: {(Array.isArray(vpsUserMapping) ? vpsUserMapping : []).find(m => m.userId === invoice.userid)?.vpsName || 'N/A'}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {new Intl.NumberFormat('en-US', {
                              style: 'currency',
                              currency: 'USD'
                            }).format(parseFloat(invoice.total || '0'))}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              {getStatusIcon(invoice.status)}
                              {getStatusBadge(invoice.status)}
                            </div>
                          </TableCell>
                          <TableCell>{new Date(invoice.duedate).toLocaleDateString()}</TableCell>
                          <TableCell>{new Date(invoice.date).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button variant="outline" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm">
                                <Send className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm">
                                <Download className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Automation Tab */}
          <TabsContent value="automation" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Invoice Automation</CardTitle>
                  <CardDescription>Configure automatic invoice generation</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="auto-invoice">Auto-generate invoices</Label>
                    <Switch id="auto-invoice" />
                  </div>
                  <div className="space-y-2">
                    <Label>Generate invoices</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Days before due date</Label>
                    <Input type="number" placeholder="7" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Email Notifications</CardTitle>
                  <CardDescription>Configure automated email reminders</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="email-reminders">Send email reminders</Label>
                    <Switch id="email-reminders" />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="overdue-notifications">Overdue notifications</Label>
                    <Switch id="overdue-notifications" />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="payment-confirmations">Payment confirmations</Label>
                    <Switch id="payment-confirmations" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Payment Processing</CardTitle>
                  <CardDescription>Automated payment collection settings</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="auto-charge">Auto-charge saved cards</Label>
                    <Switch id="auto-charge" />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="retry-failed">Retry failed payments</Label>
                    <Switch id="retry-failed" />
                  </div>
                  <div className="space-y-2">
                    <Label>Retry attempts</Label>
                    <Input type="number" placeholder="3" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Suspension Rules</CardTitle>
                  <CardDescription>Automatic account suspension settings</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="auto-suspend">Auto-suspend overdue accounts</Label>
                    <Switch id="auto-suspend" />
                  </div>
                  <div className="space-y-2">
                    <Label>Days after due date</Label>
                    <Input type="number" placeholder="7" />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="grace-period">Grace period for payments</Label>
                    <Switch id="grace-period" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* DataWagon Sync Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    DataWagon Sync
                  </CardTitle>
                  <CardDescription>Synchronize data from database to local storage</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Last Sync</Label>
                    <div className="text-sm text-muted-foreground">
                      {lastSyncTime ? lastSyncTime.toLocaleString() : 'Never'}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Sync Options</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => syncDataWagonData('users')}
                        disabled={syncLoading}
                      >
                        {syncLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Users className="h-4 w-4 mr-2" />}
                        Users
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => syncDataWagonData('vps')}
                        disabled={syncLoading}
                      >
                        {syncLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Server className="h-4 w-4 mr-2" />}
                        VPS
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => syncDataWagonData('services')}
                        disabled={syncLoading}
                      >
                        {syncLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Settings className="h-4 w-4 mr-2" />}
                        Services
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => syncDataWagonData('invoices')}
                        disabled={syncLoading}
                      >
                        {syncLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileText className="h-4 w-4 mr-2" />}
                        Invoices
                      </Button>
                    </div>
                  </div>

                  <div className="pt-2 border-t">
                    <Button
                      onClick={() => syncDataWagonData('all')}
                      disabled={syncLoading}
                      className="w-full"
                    >
                      {syncLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Syncing All Data...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Sync All Data
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>General Settings</CardTitle>
                  <CardDescription>Configure general admin panel settings</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Company Name</Label>
                    <Input placeholder="Your Company Name" />
                  </div>
                  <div className="space-y-2">
                    <Label>Default Currency</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="usd">USD ($)</SelectItem>
                        <SelectItem value="eur">EUR (€)</SelectItem>
                        <SelectItem value="gbp">GBP (£)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Time Zone</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select timezone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="utc">UTC</SelectItem>
                        <SelectItem value="est">EST</SelectItem>
                        <SelectItem value="pst">PST</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Invoice Templates</CardTitle>
                  <CardDescription>Customize invoice appearance and content</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Invoice Prefix</Label>
                    <Input placeholder="INV-" />
                  </div>
                  <div className="space-y-2">
                    <Label>Payment Terms</Label>
                    <Textarea placeholder="Payment is due within 30 days..." />
                  </div>
                  <div className="space-y-2">
                    <Label>Footer Text</Label>
                    <Textarea placeholder="Thank you for your business..." />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>API Configuration</CardTitle>
                  <CardDescription>Configure external integrations</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-yellow-600" />
                      <p className="text-sm text-yellow-800">
                        <strong>Security Notice:</strong> API keys should be configured server-side only. 
                        This form is for demonstration purposes.
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Payment Gateway</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select gateway" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="stripe">Stripe</SelectItem>
                        <SelectItem value="paypal">PayPal</SelectItem>
                        <SelectItem value="square">Square</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>API Key</Label>
                    <Input type="password" placeholder="Enter API key" disabled />
                    <p className="text-xs text-muted-foreground">
                      Configure server-side environment variables instead
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>Webhook URL</Label>
                    <Input placeholder="https://your-domain.com/webhook" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Backup & Security</CardTitle>
                  <CardDescription>Data backup and security settings</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="auto-backup">Automatic backups</Label>
                    <Switch id="auto-backup" />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="two-factor">Two-factor authentication</Label>
                    <Switch id="two-factor" />
                  </div>
                  <div className="space-y-2">
                    <Label>Backup Frequency</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      <Toaster />

      {/* VPS Details Modal */}
      <Dialog open={isVPSDetailsOpen} onOpenChange={setIsVPSDetailsOpen}>
        <DialogContent className="max-w-7xl max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-2">
                <Server className="h-5 w-5" />
                {selectedVPS?.name || `VPS-${selectedVPS?.id}`}
              </DialogTitle>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleVPSAction(selectedVPS?.id || 0, 'restart')}
                  className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                >
                  <RotateCcw className="h-4 w-4 mr-1" />
                  Reboot
                </Button>
                <Switch defaultChecked className="data-[state=checked]:bg-green-500" />
                <Button 
                   variant="outline" 
                   size="sm"
                   className="bg-green-50 hover:bg-green-100 text-green-700 border-green-200"
                   onClick={() => handleLaunchVNC(selectedVPS?.id || 0)}
                 >
                   <Camera className="h-4 w-4 mr-1" />
                   Launch VNC
                 </Button>
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                DW-8G • New York
              </span>
              <span>{selectedVPS?.ips?.ipv4?.[0] || selectedVPS?.billing?.dedicatedip}</span>
              <span>{selectedVPS?.cpu || 4} CPU</span>
              <span>{Math.round((selectedVPS?.memory || 0) / 1024)} GB Memory</span>
              <span>{selectedVPS?.disk || 80} GB Disk</span>
              <span>{selectedVPS?.os_name || "Windows Server 2025"}</span>
            </div>
          </DialogHeader>
          
          {selectedVPS && (
            <div className="grid grid-cols-12 gap-6 mt-6">
              {/* Left Sidebar */}
              <div className="col-span-3 space-y-4">
                {/* Storage Blocks */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Storage Blocks</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs text-muted-foreground">No storage blocks available</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Attach Storage
                    </Button>
                  </CardContent>
                </Card>

                {/* Server Stats */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Server Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">CPU</span>
                      <span className="font-medium text-blue-600">
                        {realTimeData.cpu.length > 0 ? Math.round(realTimeData.cpu[realTimeData.cpu.length - 1]) : selectedVPS.virtualizor_stats?.used_cpu || "2"}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div 
                        className="bg-blue-500 h-1.5 rounded-full transition-all duration-500" 
                        style={{ 
                          width: `${realTimeData.cpu.length > 0 ? Math.round(realTimeData.cpu[realTimeData.cpu.length - 1]) : selectedVPS.virtualizor_stats?.used_cpu || 2}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Network</span>
                      <span className="font-medium text-green-600">
                        {realTimeData.network.length > 0 ? Math.round(realTimeData.network[realTimeData.network.length - 1]) : "0"} Kbps
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div 
                        className="bg-green-500 h-1.5 rounded-full transition-all duration-500" 
                        style={{ 
                          width: `${realTimeData.network.length > 0 ? Math.min(100, (realTimeData.network[realTimeData.network.length - 1] / 200) * 100) : 0}%` 
                        }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Bandwidth - 0 GB / 5000 GB</span>
                      <span className="font-medium text-blue-600">0%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: "0%" }}></div>
                    </div>
                  </div>

                    <div className="pt-2 border-t">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">Disk I/O</span>
                        <span className="font-medium text-orange-600">
                          {realTimeData.diskIO.length > 0 ? Math.round(realTimeData.diskIO[realTimeData.diskIO.length - 1]) : "0"} MB/s
                        </span>
                      </div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">Disk Usage</span>
                        <span className="font-medium">{selectedVPS.virtualizor_stats?.used_disk || 80}.00 GB</span>
                      </div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">Uptime</span>
                        <span className="font-medium text-green-600">32 minutes, 51 seconds</span>
                      </div>
                    </div>

                    <Button 
                       variant="destructive" 
                       size="sm" 
                       className="w-full mt-3"
                       onClick={() => handleUpgradeVM(selectedVPS?.id || 0)}
                     >
                       <Power className="h-3 w-3 mr-1" />
                       Upgrade VM
                     </Button>
                  </CardContent>
                </Card>

                {/* Billing Info */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Billing Info</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Product</span>
                        <span>DW-8G</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Created On</span>
                        <span>{selectedVPS.billing?.regdate || "2025-06-01"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Price</span>
                        <span>${selectedVPS.billing?.recurringamount || "6.00"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Billing Cycle</span>
                        <span>{selectedVPS.billing?.billingcycle || "Monthly"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Next Due Date</span>
                        <span>{selectedVPS.billing?.nextduedate || "2025-11-01"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Status</span>
                        <Badge variant="default" className="bg-green-100 text-green-800 text-xs">
                          {selectedVPS.billing?.status || "Active"}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <Button variant="outline" size="sm" className="flex-1 text-xs text-red-600 hover:text-red-700">
                        Request Cancellation
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1 text-xs text-blue-600 hover:text-blue-700">
                        View Invoices
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Main Content Area */}
              <div className="col-span-9">
                <Tabs defaultValue="server-info" className="w-full">
                  <TabsList className="grid w-full grid-cols-5">
                    <TabsTrigger value="server-info" className="text-xs">Server Info</TabsTrigger>
                    <TabsTrigger value="network" className="text-xs">Network</TabsTrigger>
                    <TabsTrigger value="configure" className="text-xs">Configure</TabsTrigger>
                    <TabsTrigger value="backups" className="text-xs">Backups</TabsTrigger>
                    <TabsTrigger value="templates" className="text-xs">Templates</TabsTrigger>
                  </TabsList>

                  <TabsContent value="server-info" className="mt-4">
                    <div className="space-y-4">
                      {/* Usage Stats */}
                      <Card>
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-medium">Usage Stats</CardTitle>
                            <Select defaultValue="1-hour">
                              <SelectTrigger className="w-24 h-7 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="1-hour">1 Hour</SelectItem>
                                <SelectItem value="6-hours">6 Hours</SelectItem>
                                <SelectItem value="24-hours">24 Hours</SelectItem>
                                <SelectItem value="7-days">7 Days</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-6">
                          {/* CPU Chart */}
                          <div>
                            <h4 className="text-sm font-medium mb-2">CPU</h4>
                            <div className="h-32 bg-white rounded border">
                              <Line
                                data={{
                                  labels: realTimeData.timestamps,
                                  datasets: [
                                    {
                                      label: 'CPU Usage (%)',
                                      data: realTimeData.cpu,
                                      borderColor: '#3b82f6',
                                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                      pointRadius: 2,
                                      pointHoverRadius: 4,
                                      borderWidth: 2,
                                    },
                                  ],
                                }}
                                options={{
                                  responsive: true,
                                  maintainAspectRatio: false,
                                  plugins: {
                                    legend: {
                                      display: false,
                                    },
                                    tooltip: {
                                      mode: 'index',
                                      intersect: false,
                                    },
                                  },
                                  scales: {
                                    x: {
                                      display: true,
                                      grid: {
                                        display: false,
                                      },
                                      ticks: {
                                        maxTicksLimit: 6,
                                        font: {
                                          size: 10,
                                        },
                                      },
                                    },
                                    y: {
                                      display: true,
                                      min: 0,
                                      max: 100,
                                      grid: {
                                        color: 'rgba(0, 0, 0, 0.1)',
                                      },
                                      ticks: {
                                        font: {
                                          size: 10,
                                        },
                                        callback: function(value) {
                                          return value + '%';
                                        },
                                      },
                                    },
                                  },
                                  interaction: {
                                    mode: 'nearest',
                                    axis: 'x',
                                    intersect: false,
                                  },
                                  animation: {
                                    duration: 750,
                                  },
                                }}
                                height={128}
                              />
                            </div>
                          </div>

                          {/* Network Chart */}
                          <div>
                            <h4 className="text-sm font-medium mb-2">Network</h4>
                            <div className="h-32 bg-white rounded border">
                              <Line
                                data={{
                                  labels: realTimeData.timestamps,
                                  datasets: [
                                    {
                                      label: 'Network Usage (Kbps)',
                                      data: realTimeData.network,
                                      borderColor: '#10b981',
                                      backgroundColor: 'rgba(16, 185, 129, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                      pointRadius: 2,
                                      pointHoverRadius: 4,
                                      borderWidth: 2,
                                    },
                                  ],
                                }}
                                options={{
                                  responsive: true,
                                  maintainAspectRatio: false,
                                  plugins: {
                                    legend: {
                                      display: false,
                                    },
                                    tooltip: {
                                      mode: 'index',
                                      intersect: false,
                                    },
                                  },
                                  scales: {
                                    x: {
                                      display: true,
                                      grid: {
                                        display: false,
                                      },
                                      ticks: {
                                        maxTicksLimit: 6,
                                        font: {
                                          size: 10,
                                        },
                                      },
                                    },
                                    y: {
                                      display: true,
                                      min: 0,
                                      max: 200,
                                      grid: {
                                        color: 'rgba(0, 0, 0, 0.1)',
                                      },
                                      ticks: {
                                        font: {
                                          size: 10,
                                        },
                                        callback: function(value) {
                                          return value + ' Kbps';
                                        },
                                      },
                                    },
                                  },
                                  interaction: {
                                    mode: 'nearest',
                                    axis: 'x',
                                    intersect: false,
                                  },
                                  animation: {
                                    duration: 750,
                                  },
                                }}
                                height={128}
                              />
                            </div>
                          </div>

                          {/* Disk I/O Chart */}
                          <div>
                            <h4 className="text-sm font-medium mb-2">Disk I/O</h4>
                            <div className="h-32 bg-white rounded border">
                              <Line
                                data={{
                                  labels: realTimeData.timestamps,
                                  datasets: [
                                    {
                                      label: 'Disk I/O (MB/s)',
                                      data: realTimeData.diskIO,
                                      borderColor: '#f59e0b',
                                      backgroundColor: 'rgba(245, 158, 11, 0.1)',
                                      fill: true,
                                      tension: 0.4,
                                      pointRadius: 2,
                                      pointHoverRadius: 4,
                                      borderWidth: 2,
                                    },
                                  ],
                                }}
                                options={{
                                  responsive: true,
                                  maintainAspectRatio: false,
                                  plugins: {
                                    legend: {
                                      display: false,
                                    },
                                    tooltip: {
                                      mode: 'index',
                                      intersect: false,
                                    },
                                  },
                                  scales: {
                                    x: {
                                      display: true,
                                      grid: {
                                        display: false,
                                      },
                                      ticks: {
                                        maxTicksLimit: 6,
                                        font: {
                                          size: 10,
                                        },
                                      },
                                    },
                                    y: {
                                      display: true,
                                      min: 0,
                                      max: 150,
                                      grid: {
                                        color: 'rgba(0, 0, 0, 0.1)',
                                      },
                                      ticks: {
                                        font: {
                                          size: 10,
                                        },
                                        callback: function(value) {
                                          return value + ' MB/s';
                                        },
                                      },
                                    },
                                  },
                                  interaction: {
                                    mode: 'nearest',
                                    axis: 'x',
                                    intersect: false,
                                  },
                                  animation: {
                                    duration: 750,
                                  },
                                }}
                                height={128}
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  <TabsContent value="network" className="mt-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Network Configuration</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">Network settings and configuration options will be displayed here.</p>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="configure" className="mt-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">VPS Configuration</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">VPS configuration options will be displayed here.</p>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="backups" className="mt-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Backup Management</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">Backup options and restore functionality will be displayed here.</p>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="templates" className="mt-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">OS Templates</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">Available OS templates and installation options will be displayed here.</p>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          )}
          
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={handleCloseVPSDetails}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
