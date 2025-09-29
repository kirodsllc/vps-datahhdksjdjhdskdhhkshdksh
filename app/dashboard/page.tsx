"use client"

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { 
  User, 
  Settings, 
  Activity, 
  Server, 
  CreditCard, 
  Bell, 
  LogOut,
  Menu,
  X,
  Home,
  Shield,
  BarChart3,
  Zap,
  Lock,
  Eye,
  EyeOff,
  Smartphone,
  Mail,
  Globe,
  Key,
  Play,
  Square,
  RotateCcw,
  Trash2,
  Plus,
  Monitor,
  HardDrive,
  Cpu,
  MemoryStick,
  Network,
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Loader2
} from 'lucide-react'
import Link from 'next/link'
import { dataWagonService, AdminVPSService, AdminUser, AdminStats } from '@/lib/datawagon-admin-service'

export default function DashboardPage() {
  const [activeSection, setActiveSection] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  
  // User authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  
  // DataWagon integration state
  const [vpsServices, setVpsServices] = useState<AdminVPSService[]>([])
  const [users, setUsers] = useState<AdminUser[]>([])
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const navigationItems = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'vps', label: 'VPS Management', icon: Server },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'activity', label: 'Activity', icon: Activity },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  // Authentication function
  const authenticateUser = useCallback(async (email: string, password: string) => {
    try {
      setAuthLoading(true)
      setError(null)

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password })
      })

      const result = await response.json()

      if (result.success) {
        setIsAuthenticated(true)
        await fetchUserData()
      } else {
        setError(result.error || 'Authentication failed')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setAuthLoading(false)
    }
  }, [])

  // User data fetching functions
  const fetchUserData = async () => {
    try {
      setRefreshing(true)
      setError(null)
      
      // Get token from storage
      const token = localStorage.getItem('token') || sessionStorage.getItem('token')
      
      if (!token) {
        setIsAuthenticated(false)
        setError('No authentication token found')
        return
      }
      
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
      
      const [vpsResponse, ordersResponse] = await Promise.all([
        fetch('/api/user/vps', { headers }),
        fetch('/api/user/orders', { headers })
      ])

      const [vpsResult, ordersResult] = await Promise.all([
        vpsResponse.json(),
        ordersResponse.json()
      ])

      if (vpsResult.success) {
        setVpsServices(vpsResult.data?.vps || [])
      } else {
        console.error('Failed to fetch VPS services:', vpsResult.error)
        if (vpsResult.error?.includes('Authentication required')) {
          setIsAuthenticated(false)
          setError('User session expired. Please log in again.')
        }
      }

      if (ordersResult.success) {
        // Set orders data if needed
        console.log('Orders fetched:', ordersResult.data)
      } else {
        console.error('Failed to fetch orders:', ordersResult.error)
        if (ordersResult.error?.includes('Authentication required')) {
          setIsAuthenticated(false)
          setError('User session expired. Please log in again.')
        }
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data')
      console.error('Error fetching user data:', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const handleVPSAction = async (vpsId: number, action: 'start' | 'stop' | 'restart') => {
    try {
      // Get token from storage
      const token = localStorage.getItem('token') || sessionStorage.getItem('token')
      
      if (!token) {
        setError('No authentication token found')
        return
      }
      
      const response = await fetch('/api/user/vps', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action, vpsId })
      })

      const result = await response.json()

      if (result.success) {
        // Refresh data after successful action
        await fetchUserData()
      } else {
        setError(result.error || `Failed to ${action} VPS`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${action} VPS`)
    }
  }

  // Check authentication on component mount
  useEffect(() => {
    const checkAuth = () => {
      // Check if user is stored in localStorage or sessionStorage
      const user = localStorage.getItem('user') || sessionStorage.getItem('user')
      const token = localStorage.getItem('token') || sessionStorage.getItem('token')
      
      if (user && token) {
        try {
          const userData = JSON.parse(user)
          setIsAuthenticated(true)
          setLoading(false)
          // Don't fetch user data immediately, let the user see the dashboard first
        } catch (err) {
          console.error('Error parsing user data:', err)
          setIsAuthenticated(false)
          setLoading(false)
        }
      } else {
        setIsAuthenticated(false)
        setLoading(false)
      }
    }
    
    checkAuth()
  }, [])

  // Check if current user is demo user
  const isDemoUser = () => {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('user') || sessionStorage.getItem('user')
      if (user) {
        const userData = JSON.parse(user)
        return userData.email === 'demo@example.com'
      }
    }
    return false
  }

  const renderContent = () => {
    // Show login form if not authenticated
    if (!isAuthenticated) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
          <Card className="w-full max-w-md">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl font-bold text-center">User Login</CardTitle>
              <CardDescription className="text-center">
                Enter your credentials to access your dashboard
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
                  {error}
                </div>
              )}
              <form onSubmit={(e) => {
                e.preventDefault()
                authenticateUser(email, password)
              }} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    required
                  />
                </div>
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={authLoading}
                >
                  {authLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Authenticating...
                    </>
                  ) : (
                    'Login'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )
    }

    switch (activeSection) {
      case 'overview':
        return <OverviewSection vpsServices={vpsServices} users={users} adminStats={adminStats} loading={loading} />
      case 'profile':
        return <ProfileSection users={users} loading={loading} />
      case 'vps':
        return <VPSSection vpsServices={vpsServices} loading={loading} onVPSAction={handleVPSAction} />
      case 'billing':
        return <BillingSection users={users} loading={loading} />
      case 'activity':
        return <ActivitySection />
      case 'settings':
        return <SettingsSection />
      default:
        return <OverviewSection vpsServices={vpsServices} users={users} adminStats={adminStats} loading={loading} />
    }
  }

  return (
    <motion.div 
      className="min-h-screen bg-background relative overflow-hidden"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
    >
      {!isAuthenticated ? (
        renderContent()
      ) : (
        <>
          {/* Background Effects */}
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-green-600/5" />
          <div className="absolute top-1/4 right-1/3 w-96 h-96 bg-green-500/8 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 left-1/4 w-80 h-80 bg-green-600/6 rounded-full blur-2xl animate-pulse delay-1000" />
          
          <div className="flex relative z-10">
            {/* Sidebar */}
            <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 ${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}>
              <div className="flex items-center justify-between p-6 border-b">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <Zap className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <span className="font-bold text-lg">VPS Panel</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="lg:hidden"
                  onClick={() => setSidebarOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <nav className="p-4 space-y-2">
                {navigationItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveSection(item.id)
                        setSidebarOpen(false)
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                        activeSection === item.id
                          ? 'bg-primary text-primary-foreground'
                          : 'hover:bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  )
                })}
              </nav>
          
              <div className="absolute bottom-4 left-4 right-4">
                <Separator className="mb-4" />
                <Link href="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  <LogOut className="w-4 h-4" />
                  Back to Home
                </Link>
              </div>
            </div>
        
        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 lg:hidden" 
            onClick={() => setSidebarOpen(false)}
          />
        )}
        
          {/* Main Content */}
          <div className="flex-1 lg:ml-0">
            {/* Header */}
            <header className="bg-card border-b px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="lg:hidden"
                    onClick={() => setSidebarOpen(true)}
                  >
                    <Menu className="w-4 h-4" />
                  </Button>
                  <div>
                    <h1 className="text-2xl font-bold capitalize">{activeSection}</h1>
                    <p className="text-sm text-muted-foreground">Manage your account and services</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={fetchUserData}
                    disabled={refreshing}
                  >
                    {refreshing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Bell className="w-4 h-4" />
                  </Button>
                  <Avatar>
                    <AvatarImage src="/placeholder-user.jpg" />
                    <AvatarFallback>
                      {users && users.length > 0 ? `${users[0].firstname?.[0] || ''}${users[0].lastname?.[0] || ''}` : 'AD'}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </div>
            </header>
            
            {/* Content */}
            <main className="p-6">
              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <p className="text-red-800 text-sm">{error}</p>
                  </div>
                </div>
              )}
              {renderContent()}
            </main>
          </div>
        </div>
        </>
      )}
    </motion.div>
  )
}

// Overview Section Component
function OverviewSection({ vpsServices, users, adminStats, loading }: { vpsServices: AdminVPSService[], users: AdminUser[], adminStats: any, loading: boolean }) {
  // Check if current user is demo user
  const isDemoUser = () => {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('user') || sessionStorage.getItem('user')
      if (user) {
        const userData = JSON.parse(user)
        return userData.email === 'demo@example.com'
      }
    }
    return false
  }

  return (
    <div className="space-y-6">
      {/* Demo User Notice */}
      {isDemoUser() && (
        <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                <span className="text-blue-600 dark:text-blue-400 text-sm">🎯</span>
              </div>
              <div>
                <h3 className="font-semibold text-blue-900 dark:text-blue-100">Demo Mode</h3>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  You're viewing a demo dashboard with no real data. This is how your dashboard will look when you sign up!
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active VPS</CardTitle>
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
                <div className="text-2xl font-bold">{isDemoUser() ? '0' : vpsServices.length}</div>
                <p className="text-xs text-muted-foreground">
                  {isDemoUser() ? 'No VPS instances' : `${vpsServices.filter(vps => vps.status === 'running').length} running`}
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Usage</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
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
                  {isDemoUser() ? '$0.00' : dataWagonService.formatCurrency(
                    vpsServices.reduce((sum, vps) => {
                      const amount = parseFloat(vps.billing?.recurringamount || '0')
                      return sum + amount
                    }, 0)
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Current month</p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Uptime</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm text-muted-foreground">Loading...</span>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold">{isDemoUser() ? 'N/A' : '99.9%'}</div>
                <p className="text-xs text-muted-foreground">{isDemoUser() ? 'No active services' : 'Last 30 days'}</p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Support Tickets</CardTitle>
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
                <div className="text-2xl font-bold">0</div>
                <p className="text-xs text-muted-foreground">Open tickets</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Your latest account activities</CardDescription>
          </CardHeader>
          <CardContent>
            {isDemoUser() ? (
              <div className="text-center py-8">
                <Activity className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No recent activity</p>
                <p className="text-xs text-muted-foreground mt-1">Activity will appear here once you start using services</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">VPS-001 restarted</p>
                    <p className="text-xs text-muted-foreground">2 hours ago</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Payment processed</p>
                    <p className="text-xs text-muted-foreground">1 day ago</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Profile updated</p>
                    <p className="text-xs text-muted-foreground">3 days ago</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" className="h-auto p-4 flex flex-col gap-2" asChild>
                <Link href="/configure">
                  <Server className="w-5 h-5" />
                  <span className="text-sm">Deploy VPS</span>
                </Link>
              </Button>
              <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
                <CreditCard className="w-5 h-5" />
                <span className="text-sm">Add Payment</span>
              </Button>
              <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
                <Settings className="w-5 h-5" />
                <span className="text-sm">Settings</span>
              </Button>
              <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
                <Activity className="w-5 h-5" />
                <span className="text-sm">Support</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// Profile Section Component
function ProfileSection({ users, loading }: { users: AdminUser[], loading: boolean }) {
  const user = users && users.length > 0 ? users[0] : null
  const [isEditing, setIsEditing] = useState(false)
  const [profileData, setProfileData] = useState({
    firstName: user?.firstname || 'John',
    lastName: user?.lastname || 'Doe',
    email: user?.email || 'john.doe@example.com',
    phone: user?.phonenumberformatted || '+1 (555) 123-4567',
    company: user?.companyname || 'Tech Solutions Inc.',
    location: `${user?.city || 'New York'}, ${user?.countryname || 'USA'}`,
    bio: 'Full-stack developer with 5+ years of experience in cloud infrastructure and web development.',
    timezone: 'UTC-5 (Eastern Time)',
    language: 'English'
  })

  // Update profile data when user data changes
  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.firstname || 'John',
        lastName: user.lastname || 'Doe',
        email: user.email || 'john.doe@example.com',
        phone: user.phonenumberformatted || '+1 (555) 123-4567',
        company: user.companyname || 'Tech Solutions Inc.',
        location: `${user.city || 'New York'}, ${user.countryname || 'USA'}`,
        bio: 'Full-stack developer with 5+ years of experience in cloud infrastructure and web development.',
        timezone: 'UTC-5 (Eastern Time)',
        language: 'English'
      })
    }
  }, [user])

  const handleSave = () => {
    setIsEditing(false)
    // Here you would typically save to backend
    console.log('Profile saved:', profileData)
  }

  const handleInputChange = (field: string, value: string) => {
    setProfileData(prev => ({ ...prev, [field]: value }))
  }

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            <div className="relative">
              <Avatar className="w-24 h-24">
                <AvatarImage src="/placeholder-user.jpg" />
                <AvatarFallback className="text-2xl">
                  {profileData.firstName[0]}{profileData.lastName[0]}
                </AvatarFallback>
              </Avatar>
              <Button 
                size="sm" 
                className="absolute -bottom-2 -right-2 rounded-full w-8 h-8 p-0"
                onClick={() => document.getElementById('avatar-upload')?.click()}
              >
                <User className="w-4 h-4" />
              </Button>
              <input 
                id="avatar-upload" 
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={(e) => {
                  // Handle avatar upload
                  console.log('Avatar upload:', e.target.files?.[0])
                }}
              />
            </div>
            
            <div className="flex-1">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold">{profileData.firstName} {profileData.lastName}</h2>
                  <p className="text-muted-foreground">{profileData.email}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="secondary">Premium Member</Badge>
                    <Badge variant="outline">Verified</Badge>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  {isEditing ? (
                    <>
                      <Button variant="outline" onClick={() => setIsEditing(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleSave}>
                        Save Changes
                      </Button>
                    </>
                  ) : (
                    <Button onClick={() => setIsEditing(true)}>
                      <Settings className="w-4 h-4 mr-2" />
                      Edit Profile
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profile Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Your basic account information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">First Name</label>
                {isEditing ? (
                  <input 
                    type="text" 
                    value={profileData.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">{profileData.firstName}</p>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Last Name</label>
                {isEditing ? (
                  <input 
                    type="text" 
                    value={profileData.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">{profileData.lastName}</p>
                )}
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Email Address</label>
              {isEditing ? (
                <input 
                  type="email" 
                  value={profileData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                />
              ) : (
                <p className="text-sm text-muted-foreground">{profileData.email}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Phone Number</label>
              {isEditing ? (
                <input 
                  type="tel" 
                  value={profileData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                />
              ) : (
                <p className="text-sm text-muted-foreground">{profileData.phone}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Company</label>
              {isEditing ? (
                <input 
                  type="text" 
                  value={profileData.company}
                  onChange={(e) => handleInputChange('company', e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                />
              ) : (
                <p className="text-sm text-muted-foreground">{profileData.company}</p>
              )}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Additional Details</CardTitle>
            <CardDescription>Location and preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Location</label>
              {isEditing ? (
                <input 
                  type="text" 
                  value={profileData.location}
                  onChange={(e) => handleInputChange('location', e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                />
              ) : (
                <p className="text-sm text-muted-foreground">{profileData.location}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Timezone</label>
              {isEditing ? (
                <select 
                  value={profileData.timezone}
                  onChange={(e) => handleInputChange('timezone', e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  <option value="UTC-5 (Eastern Time)">UTC-5 (Eastern Time)</option>
                  <option value="UTC-8 (Pacific Time)">UTC-8 (Pacific Time)</option>
                  <option value="UTC+0 (GMT)">UTC+0 (GMT)</option>
                  <option value="UTC+1 (CET)">UTC+1 (CET)</option>
                </select>
              ) : (
                <p className="text-sm text-muted-foreground">{profileData.timezone}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Language</label>
              {isEditing ? (
                <select 
                  value={profileData.language}
                  onChange={(e) => handleInputChange('language', e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  <option value="English">English</option>
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                  <option value="German">German</option>
                </select>
              ) : (
                <p className="text-sm text-muted-foreground">{profileData.language}</p>
              )}
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Bio</label>
              {isEditing ? (
                <textarea 
                  value={profileData.bio}
                  onChange={(e) => handleInputChange('bio', e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-md bg-background resize-none"
                />
              ) : (
                <p className="text-sm text-muted-foreground">{profileData.bio}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Account Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Account Statistics</CardTitle>
          <CardDescription>Your account activity and usage</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">2</div>
              <p className="text-sm text-muted-foreground">Active VPS Instances</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">156</div>
              <p className="text-sm text-muted-foreground">Days as Member</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">99.9%</div>
              <p className="text-sm text-muted-foreground">Average Uptime</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function VPSSection({ vpsServices, loading, onVPSAction }: { vpsServices: AdminVPSService[], loading: boolean, onVPSAction: (vpsId: number, action: 'start' | 'stop' | 'restart') => void }) {
  // Check if current user is demo user
  const isDemoUser = () => {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('user') || sessionStorage.getItem('user')
      if (user) {
        const userData = JSON.parse(user)
        return userData.email === 'demo@example.com'
      }
    }
    return false
  }

  const handleServerAction = (vpsId: number, action: 'start' | 'stop' | 'restart') => {
    onVPSAction(vpsId, action)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'text-green-600'
      case 'stopped': return 'text-red-600'
      case 'restarting': return 'text-yellow-600'
      default: return 'text-gray-600'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running': return <CheckCircle2 className="w-4 h-4" />
      case 'stopped': return <AlertCircle className="w-4 h-4" />
      case 'restarting': return <Clock className="w-4 h-4" />
      default: return <AlertCircle className="w-4 h-4" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Header with Create Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">VPS Management</h2>
          <p className="text-muted-foreground">Monitor and control your virtual private servers</p>
        </div>
        <Button className="flex items-center gap-2" asChild>
          <Link href="/configure">
            <Plus className="w-4 h-4" />
            Deploy New VPS
          </Link>
        </Button>
      </div>

      {/* Server Cards */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="text-muted-foreground">Loading VPS services...</span>
          </div>
        </div>
      ) : vpsServices.length === 0 ? (
        <div className="text-center py-12">
          <Server className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">
            {isDemoUser() ? 'No VPS Services Yet' : 'No VPS Services Found'}
          </h3>
          <p className="text-muted-foreground mb-6">
            {isDemoUser() 
              ? 'This is a demo account. Deploy your first VPS to get started!' 
              : 'Connect to DataWagon API to see your VPS services'
            }
          </p>
          {isDemoUser() && (
            <Button className="flex items-center gap-2 mx-auto" asChild>
              <Link href="/configure">
                <Plus className="w-4 h-4" />
                Deploy Your First VPS
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {vpsServices.map((vps) => (
            <Card key={vps.id} className="relative">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Server className="w-5 h-5" />
                      {vps.name || `VPS-${vps.id}`}
                    </CardTitle>
                    <CardDescription>{vps.id} • {vps.ips?.ipv4?.[0] || 'No IP'}</CardDescription>
                  </div>
                  <div className={`flex items-center gap-1 ${getStatusColor(vps.status)}`}>
                    {getStatusIcon(vps.status)}
                    <span className="text-sm font-medium capitalize">{vps.status}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Server Info */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">IP Address</p>
                    <p className="font-medium">{vps.ips?.ipv4?.[0] || 'No IP'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">OS</p>
                    <p className="font-medium">{vps.os_name || 'Unknown'}</p>
                  </div>
                </div>
                
                {/* Resource Usage */}
                <div className="space-y-3">
                  <h4 className="font-medium text-sm">Resources</h4>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-muted-foreground">CPU</p>
                        <p className="font-medium">{vps.cpus} Core{vps.cpus !== 1 ? 's' : ''}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <MemoryStick className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-muted-foreground">RAM</p>
                        <p className="font-medium">{dataWagonService.formatBytes(vps.maxmem)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <HardDrive className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-muted-foreground">Storage</p>
                        <p className="font-medium">{dataWagonService.formatBytes(vps.maxmem)}</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Performance Stats */}
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Uptime</p>
                    <p className="font-medium text-green-600">{dataWagonService.formatUptime(vps.uptime || 0)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">CPU Usage</p>
                    <p className="font-medium">{((vps.cpu || 0) * 100).toFixed(1)}%</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Monthly Cost</p>
                    <p className="font-medium">{vps.billing ? dataWagonService.formatCurrency(vps.billing.recurringamount) : 'N/A'}</p>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  {vps.status === 'running' ? (
                    <>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleServerAction(vps.id, 'stop')}
                        className="flex items-center gap-1"
                      >
                        <Square className="w-3 h-3" />
                        Stop
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleServerAction(vps.id, 'restart')}
                        className="flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restart
                      </Button>
                    </>
                  ) : (
                    <Button 
                      size="sm" 
                      onClick={() => handleServerAction(vps.id, 'start')}
                      className="flex items-center gap-1"
                    >
                      <Play className="w-3 h-3" />
                      Start
                    </Button>
                  )}
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="flex items-center gap-1"
                  >
                    <Monitor className="w-3 h-3" />
                    Console
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="flex items-center gap-1 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      {/* Network & Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Network className="w-5 h-5" />
              Network Configuration
            </CardTitle>
            <CardDescription>Manage your network settings and firewall rules</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Firewall</p>
                  <p className="text-sm text-muted-foreground">Basic protection enabled</p>
                </div>
                <Badge variant="secondary">Active</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">DDoS Protection</p>
                  <p className="text-sm text-muted-foreground">Advanced protection</p>
                </div>
                <Badge variant="secondary">Active</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Load Balancer</p>
                  <p className="text-sm text-muted-foreground">Distribute traffic</p>
                </div>
                <Badge variant="outline">Inactive</Badge>
              </div>
            </div>
            <Button variant="outline" className="w-full">
              Configure Network
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Resource Monitoring
            </CardTitle>
            <CardDescription>Real-time performance metrics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>CPU Usage</span>
                  <span>45%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full" style={{ width: '45%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Memory Usage</span>
                  <span>62%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full" style={{ width: '62%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Disk Usage</span>
                  <span>38%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full" style={{ width: '38%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Network I/O</span>
                  <span>23%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full" style={{ width: '23%' }}></div>
                </div>
              </div>
            </div>
            <Button variant="outline" className="w-full">
              View Detailed Metrics
            </Button>
          </CardContent>
        </Card>
      </div>
      
      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common VPS management tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-auto p-4 flex flex-col gap-2" asChild>
              <Link href="/configure">
                <Plus className="w-5 h-5" />
                <span className="text-sm">Deploy VPS</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
              <Monitor className="w-5 h-5" />
              <span className="text-sm">Remote Console</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
              <HardDrive className="w-5 h-5" />
              <span className="text-sm">Backup & Restore</span>
            </Button>
            <Button variant="outline" className="h-auto p-4 flex flex-col gap-2">
              <Network className="w-5 h-5" />
              <span className="text-sm">Network Config</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function BillingSection({ users, loading }: { users: AdminUser[], loading: boolean }) {
  const [currentPlan] = useState({
    name: 'Professional VPS',
    price: '$29.99',
    billing: 'monthly',
    nextBilling: 'January 15, 2024',
    status: 'active'
  })

  const [paymentMethods] = useState([
    {
      id: 1,
      type: 'card',
      last4: '4242',
      brand: 'Visa',
      expiryMonth: '12',
      expiryYear: '2025',
      isDefault: true
    },
    {
      id: 2,
      type: 'card',
      last4: '5555',
      brand: 'Mastercard',
      expiryMonth: '08',
      expiryYear: '2026',
      isDefault: false
    }
  ])

  const [invoices] = useState([
    {
      id: 'INV-2024-001',
      date: 'Dec 15, 2023',
      amount: '$29.99',
      status: 'paid',
      description: 'Professional VPS - Monthly',
      downloadUrl: '#'
    },
    {
      id: 'INV-2023-012',
      date: 'Nov 15, 2023',
      amount: '$29.99',
      status: 'paid',
      description: 'Professional VPS - Monthly',
      downloadUrl: '#'
    },
    {
      id: 'INV-2023-011',
      date: 'Oct 15, 2023',
      amount: '$29.99',
      status: 'paid',
      description: 'Professional VPS - Monthly',
      downloadUrl: '#'
    },
    {
      id: 'INV-2023-010',
      date: 'Sep 15, 2023',
      amount: '$45.98',
      status: 'paid',
      description: 'Professional VPS + Basic VPS - Monthly',
      downloadUrl: '#'
    }
  ])

  const [usageData] = useState({
    currentMonth: {
      vpsUsage: '$29.99',
      bandwidth: '$0.00',
      storage: '$0.00',
      support: '$0.00',
      total: '$29.99'
    },
    projectedMonth: '$29.99'
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge variant="secondary" className="text-green-600 bg-green-100">Paid</Badge>
      case 'pending':
        return <Badge variant="outline" className="text-yellow-600 bg-yellow-100">Pending</Badge>
      case 'overdue':
        return <Badge variant="destructive">Overdue</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      {/* Current Subscription */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Current Subscription
          </CardTitle>
          <CardDescription>Your active plan and billing information</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold">{currentPlan.name}</h3>
                <p className="text-2xl font-bold text-primary">{currentPlan.price}<span className="text-sm font-normal text-muted-foreground">/{currentPlan.billing}</span></p>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Status:</span>
                  <Badge variant="secondary" className="text-green-600 bg-green-100">Active</Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Next billing:</span>
                  <span>{currentPlan.nextBilling}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Billing cycle:</span>
                  <span className="capitalize">{currentPlan.billing}</span>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-medium">Plan Features</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-600" />
                    4 CPU Cores
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-600" />
                    8GB RAM
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-600" />
                    160GB SSD Storage
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-600" />
                    5TB Bandwidth
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3 text-green-600" />
                    24/7 Support
                  </li>
                </ul>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm">
                  Change Plan
                </Button>
                <Button variant="outline" size="sm">
                  Cancel Subscription
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Usage & Billing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Current Usage</CardTitle>
            <CardDescription>Your usage for this billing period</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>VPS Hosting</span>
                <span className="font-medium">{usageData.currentMonth.vpsUsage}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Additional Bandwidth</span>
                <span className="font-medium">{usageData.currentMonth.bandwidth}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Extra Storage</span>
                <span className="font-medium">{usageData.currentMonth.storage}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Priority Support</span>
                <span className="font-medium">{usageData.currentMonth.support}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-medium">
                <span>Total This Month</span>
                <span className="text-primary">{usageData.currentMonth.total}</span>
              </div>
            </div>
            <div className="bg-muted/50 p-3 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Projected next month</p>
              <p className="font-medium">{usageData.projectedMonth}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Methods</CardTitle>
            <CardDescription>Manage your payment methods</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {paymentMethods.map((method) => (
              <div key={method.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{method.brand} •••• {method.last4}</p>
                    <p className="text-sm text-muted-foreground">
                      Expires {method.expiryMonth}/{method.expiryYear}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {method.isDefault && (
                    <Badge variant="secondary" className="text-xs">Default</Badge>
                  )}
                  <Button variant="ghost" size="sm">
                    Edit
                  </Button>
                </div>
              </div>
            ))}
            <Button variant="outline" className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add Payment Method
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Billing History */}
      <Card>
        <CardHeader>
          <CardTitle>Billing History</CardTitle>
          <CardDescription>View and download your past invoices</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {invoices.map((invoice) => (
              <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                    <CreditCard className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-medium">{invoice.id}</p>
                    <p className="text-sm text-muted-foreground">{invoice.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-medium">{invoice.amount}</p>
                    <p className="text-sm text-muted-foreground">{invoice.date}</p>
                  </div>
                  {getStatusBadge(invoice.status)}
                  <Button variant="ghost" size="sm">
                    Download
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-center pt-4">
            <Button variant="outline">
              View All Invoices
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Billing Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Billing Settings</CardTitle>
          <CardDescription>Configure your billing preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Billing Address</h4>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>John Doe</p>
                  <p>123 Main Street</p>
                  <p>New York, NY 10001</p>
                  <p>United States</p>
                </div>
                <Button variant="outline" size="sm" className="mt-2">
                  Update Address
                </Button>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Billing Preferences</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Email Invoices</p>
                      <p className="text-sm text-muted-foreground">Receive invoices via email</p>
                    </div>
                    <input type="checkbox" defaultChecked className="rounded" />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Auto-pay</p>
                      <p className="text-sm text-muted-foreground">Automatically pay invoices</p>
                    </div>
                    <input type="checkbox" defaultChecked className="rounded" />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Usage Alerts</p>
                      <p className="text-sm text-muted-foreground">Get notified of high usage</p>
                    </div>
                    <input type="checkbox" className="rounded" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function ActivitySection() {
  const [activities] = useState([
    {
      id: 1,
      type: 'server',
      action: 'VPS Restarted',
      description: 'Production Server (vps-001) was restarted successfully',
      timestamp: '2 hours ago',
      status: 'success',
      details: 'Server restart completed in 45 seconds'
    },
    {
      id: 2,
      type: 'payment',
      action: 'Payment Processed',
      description: 'Monthly subscription payment of $29.99 was processed',
      timestamp: '1 day ago',
      status: 'success',
      details: 'Payment method: **** 4242'
    },
    {
      id: 3,
      type: 'security',
      action: 'Login Attempt',
      description: 'Successful login from New York, USA',
      timestamp: '2 days ago',
      status: 'success',
      details: 'IP: 192.168.1.50, Browser: Chrome'
    },
    {
      id: 4,
      type: 'profile',
      action: 'Profile Updated',
      description: 'User profile information was updated',
      timestamp: '3 days ago',
      status: 'success',
      details: 'Changed: Phone number, Location'
    },
    {
      id: 5,
      type: 'server',
      action: 'VPS Deployed',
      description: 'New Development Server (vps-002) was deployed',
      timestamp: '5 days ago',
      status: 'success',
      details: 'Location: London, UK - Plan: Basic VPS'
    },
    {
      id: 6,
      type: 'security',
      action: 'Failed Login',
      description: 'Failed login attempt detected',
      timestamp: '1 week ago',
      status: 'warning',
      details: 'IP: 203.0.113.1, Multiple attempts blocked'
    },
    {
      id: 7,
      type: 'billing',
      action: 'Invoice Generated',
      description: 'Monthly invoice #INV-2024-001 was generated',
      timestamp: '1 week ago',
      status: 'info',
      details: 'Amount: $45.98, Due: Jan 15, 2024'
    },
    {
      id: 8,
      type: 'server',
      action: 'Backup Created',
      description: 'Automated backup created for Production Server',
      timestamp: '1 week ago',
      status: 'success',
      details: 'Backup size: 2.3GB, Retention: 30 days'
    }
  ])

  const [filter, setFilter] = useState('all')
  const [timeRange, setTimeRange] = useState('7days')

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'server': return <Server className="w-4 h-4" />
      case 'payment': return <CreditCard className="w-4 h-4" />
      case 'security': return <Shield className="w-4 h-4" />
      case 'profile': return <User className="w-4 h-4" />
      case 'billing': return <CreditCard className="w-4 h-4" />
      default: return <Activity className="w-4 h-4" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'text-green-600 bg-green-100'
      case 'warning': return 'text-yellow-600 bg-yellow-100'
      case 'error': return 'text-red-600 bg-red-100'
      case 'info': return 'text-blue-600 bg-blue-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const filteredActivities = activities.filter(activity => {
    if (filter === 'all') return true
    return activity.type === filter
  })

  return (
    <div className="space-y-6">
      {/* Header with Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Activity History</h2>
          <p className="text-muted-foreground">Track your account activities and system events</p>
        </div>
        <div className="flex gap-2">
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-3 py-2 border rounded-md bg-background text-sm"
          >
            <option value="all">All Activities</option>
            <option value="server">Server</option>
            <option value="payment">Payment</option>
            <option value="security">Security</option>
            <option value="profile">Profile</option>
            <option value="billing">Billing</option>
          </select>
          <select 
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border rounded-md bg-background text-sm"
          >
            <option value="24hours">Last 24 Hours</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="90days">Last 90 Days</option>
          </select>
        </div>
      </div>

      {/* Activity Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Recent Activities
          </CardTitle>
          <CardDescription>
            Showing {filteredActivities.length} activities from the {timeRange.replace('days', ' days').replace('hours', ' hours')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredActivities.map((activity, index) => (
              <div key={activity.id} className="flex gap-4">
                {/* Timeline Line */}
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${getStatusColor(activity.status)}`}>
                    {getActivityIcon(activity.type)}
                  </div>
                  {index < filteredActivities.length - 1 && (
                    <div className="w-px h-8 bg-border mt-2" />
                  )}
                </div>
                
                {/* Activity Content */}
                <div className="flex-1 pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium">{activity.action}</h4>
                        <Badge 
                          variant={activity.status === 'success' ? 'secondary' : 
                                 activity.status === 'warning' ? 'destructive' : 'outline'}
                          className="text-xs"
                        >
                          {activity.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {activity.description}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {activity.details}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap ml-4">
                      {activity.timestamp}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {filteredActivities.length === 0 && (
            <div className="text-center py-8">
              <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No activities found for the selected filters.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Activity Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Server Actions</p>
                <p className="text-2xl font-bold">12</p>
              </div>
              <Server className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Login Sessions</p>
                <p className="text-2xl font-bold">8</p>
              </div>
              <Shield className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Payments</p>
                <p className="text-2xl font-bold">3</p>
              </div>
              <CreditCard className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Profile Updates</p>
                <p className="text-2xl font-bold">5</p>
              </div>
              <User className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle>Export Activity Data</CardTitle>
          <CardDescription>Download your activity history for record keeping</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Button variant="outline">
              Export as CSV
            </Button>
            <Button variant="outline">
              Export as PDF
            </Button>
            <Button variant="outline">
              Email Report
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function SettingsSection() {
  const [showPassword, setShowPassword] = useState(false)
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [smsNotifications, setSmsNotifications] = useState(false)
  const [marketingEmails, setMarketingEmails] = useState(true)
  const [profileVisibility, setProfileVisibility] = useState('public')
  
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  })

  const handlePasswordChange = (field: string, value: string) => {
    setPasswords(prev => ({ ...prev, [field]: value }))
  }

  const handlePasswordSubmit = () => {
    if (passwords.new !== passwords.confirm) {
      alert('New passwords do not match')
      return
    }
    // Handle password change
    console.log('Password change requested')
    setPasswords({ current: '', new: '', confirm: '' })
  }

  return (
    <div className="space-y-6">
      {/* Security Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Security Settings
          </CardTitle>
          <CardDescription>Manage your account security and authentication</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Password Change */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Change Password</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Current Password</label>
                <div className="relative">
                  <input 
                    type={showPassword ? 'text' : 'password'}
                    value={passwords.current}
                    onChange={(e) => handlePasswordChange('current', e.target.value)}
                    className="w-full px-3 py-2 border rounded-md bg-background pr-10"
                    placeholder="Enter current password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">New Password</label>
                <input 
                  type={showPassword ? 'text' : 'password'}
                  value={passwords.new}
                  onChange={(e) => handlePasswordChange('new', e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  placeholder="Enter new password"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Confirm Password</label>
                <input 
                  type={showPassword ? 'text' : 'password'}
                  value={passwords.confirm}
                  onChange={(e) => handlePasswordChange('confirm', e.target.value)}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                  placeholder="Confirm new password"
                />
              </div>
            </div>
            <Button onClick={handlePasswordSubmit} className="w-fit">
              <Lock className="w-4 h-4 mr-2" />
              Update Password
            </Button>
          </div>
          
          <Separator />
          
          {/* Two-Factor Authentication */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-medium">Two-Factor Authentication</h3>
                <p className="text-sm text-muted-foreground">Add an extra layer of security to your account</p>
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  id="2fa" 
                  checked={twoFactorEnabled}
                  onChange={(e) => setTwoFactorEnabled(e.target.checked)}
                  className="rounded"
                />
                <label htmlFor="2fa" className="text-sm font-medium">
                  {twoFactorEnabled ? 'Enabled' : 'Disabled'}
                </label>
              </div>
            </div>
            {twoFactorEnabled && (
              <div className="bg-muted/50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Smartphone className="w-4 h-4 text-green-600" />
                  <span className="text-sm font-medium text-green-600">2FA is enabled</span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Your account is protected with two-factor authentication using your mobile device.
                </p>
                <Button variant="outline" size="sm">
                  <Key className="w-4 h-4 mr-2" />
                  View Recovery Codes
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Notification Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notification Preferences
          </CardTitle>
          <CardDescription>Choose how you want to receive notifications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">Email Notifications</p>
                  <p className="text-sm text-muted-foreground">Receive important updates via email</p>
                </div>
              </div>
              <input 
                type="checkbox" 
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="rounded"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">SMS Notifications</p>
                  <p className="text-sm text-muted-foreground">Receive alerts via text message</p>
                </div>
              </div>
              <input 
                type="checkbox" 
                checked={smsNotifications}
                onChange={(e) => setSmsNotifications(e.target.checked)}
                className="rounded"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">Marketing Emails</p>
                  <p className="text-sm text-muted-foreground">Receive promotional content and updates</p>
                </div>
              </div>
              <input 
                type="checkbox" 
                checked={marketingEmails}
                onChange={(e) => setMarketingEmails(e.target.checked)}
                className="rounded"
              />
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Privacy Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5" />
            Privacy Settings
          </CardTitle>
          <CardDescription>Control your privacy and data sharing preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Profile Visibility</label>
              <select 
                value={profileVisibility}
                onChange={(e) => setProfileVisibility(e.target.value)}
                className="w-full px-3 py-2 border rounded-md bg-background"
              >
                <option value="public">Public - Anyone can view your profile</option>
                <option value="private">Private - Only you can view your profile</option>
                <option value="friends">Friends - Only approved contacts can view</option>
              </select>
            </div>
            
            <div className="bg-muted/50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">Data Usage</h4>
              <p className="text-sm text-muted-foreground mb-3">
                We use your data to provide and improve our services. You can request a copy of your data or delete your account at any time.
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm">
                  Download My Data
                </Button>
                <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700">
                  Delete Account
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* API & Integrations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            API & Integrations
          </CardTitle>
          <CardDescription>Manage API keys and third-party integrations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <p className="font-medium">API Key</p>
                <p className="text-sm text-muted-foreground">Use this key to access our API programmatically</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm">
                  Generate New Key
                </Button>
                <Button variant="outline" size="sm">
                  View Documentation
                </Button>
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">Connected Services</h4>
              <div className="text-sm text-muted-foreground">
                No third-party services are currently connected to your account.
              </div>
              <Button variant="outline" size="sm">
                Browse Integrations
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}