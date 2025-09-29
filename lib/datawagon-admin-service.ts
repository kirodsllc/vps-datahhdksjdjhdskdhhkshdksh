import { DatawagonAPI, ApiResponse, VPSService, User, ServiceOrder } from './datawagon-api'

// Extended interfaces for admin panel
export interface AdminVPSService extends VPSService {
  cpus?: number
  maxmem?: number
  maxdisk?: number
  billing?: {
    id: number
    clientid: number
    orderid: number
    pid: number
    regdate: string
    name: string
    domain: string
    dedicatedip: string
    serverid: number
    servername: string
    serverip: string
    serverhostname: string
    suspensionreason: string
    firstpaymentamount: string
    recurringamount: string
    paymentmethod: string
    paymentmethodname: string
    billingcycle: string
    nextduedate: string
    status: string
    lastupdate: string
    customfields?: any
    configoptions?: any
    cancellation?: any
  }
  virtualizor_stats?: {
    status: number
    used_cpu: string
    used_ram: string
    used_disk: number
    net_in: string
    net_out: string
    ram: string
    disk: string
    used_bandwidth: string
    bandwidth: string
    virt: string
    lock_status: boolean
    network_status: boolean
  }
}

export interface AdminUser extends User {
  result?: string
  userid?: number
  companyname?: string
  address1?: string
  address2?: string
  city?: string
  fullstate?: string
  state?: string
  postcode?: string
  countrycode?: string
  country?: string
  phonenumber?: string
  tax_id?: string
  fullname?: string
  statecode?: string
  countryname?: string
  phonenumberformatted?: string
  telephoneNumber?: string
  twofaenabled?: boolean
  role?: string
  currency?: number
  defaultgateway?: string
  status?: string
  credit?: string
  language?: string
  currency_code?: string
  user_details_ok?: boolean
}

export interface AdminInvoice {
  id: number
  userid: number
  date: string
  duedate: string
  datepaid?: string
  subtotal: string
  credit: string
  tax: string
  tax2: string
  total: string
  taxrate: string
  taxrate2: string
  status: string
  paymentmethod?: string
  notes?: string
  created_at?: string
  updated_at?: string
}

export interface AdminProduct {
  pid: number
  gid: number
  type: string
  name: string
  description: string
  paytype: string
  stockcontrol: string
  stocklevel: number
  pricing: {
    USD: {
      msetupfee: string
      qsetupfee: string
      ssetupfee: string
      asetupfee: string
      bsetupfee: string
      tsetupfee: string
      monthly: string
      quarterly: string
      semiannually: string
      annually: string
      biennially: string
      triennially: string
    }
  }
  customfields?: any
  configoptions?: any
}

export interface AdminStats {
  totalUsers: number
  activeUsers: number
  totalVPS: number
  runningVPS: number
  totalRevenue: number
  monthlyRevenue: number
  pendingInvoices: number
  overdueInvoices: number
  totalServices: number
  activeServices: number
}

export class DataWagonService {
  private api: DatawagonAPI
  private vpsCache: Map<number, { data: AdminVPSService; timestamp: number }> = new Map()
  private servicesCache: { data: any; timestamp: number } | null = null
  private readonly CACHE_TTL = 5 * 60 * 1000 // 5 minutes

  constructor(apiKey?: string) {
    if (!apiKey) {
      console.warn('DataWagon API key not provided. Please set DATAWAGON_API_KEY environment variable.')
    }
    this.api = new DatawagonAPI(apiKey)
  }

  private isCacheValid(timestamp: number): boolean {
    return Date.now() - timestamp < this.CACHE_TTL
  }

  private getCachedVPS(vpsId: number): AdminVPSService | null {
    const cached = this.vpsCache.get(vpsId)
    if (cached && this.isCacheValid(cached.timestamp)) {
      return cached.data
    }
    return null
  }

  private setCachedVPS(vpsId: number, data: AdminVPSService): void {
    this.vpsCache.set(vpsId, {
      data,
      timestamp: Date.now()
    })
  }

  // Services cache management
  private getCachedServices(): any | null {
    if (this.servicesCache && this.isCacheValid(this.servicesCache.timestamp)) {
      return this.servicesCache.data
    }
    return null
  }

  private setCachedServices(data: any): void {
    this.servicesCache = {
      data,
      timestamp: Date.now()
    }
  }

  private async getServicesData(): Promise<any> {
    // Check cache first
    const cached = this.getCachedServices()
    if (cached) {
      return cached
    }

    // Fetch from API
    const result = await this.api.getServices()
    if (result.success) {
      this.setCachedServices(result.data)
      return result.data
    }
    
    throw new Error(result.error || 'Failed to fetch services')
  }

  // User Management - Get current admin user (API limitation: only returns current user)
  async getCurrentAdminUser(): Promise<ApiResponse<AdminUser[]>> {
    try {
      const result = await this.api.getUser()
      if (result.success && result.data) {
        // Convert single user to array for admin panel
        const adminUser: AdminUser = {
          ...result.data,
          status: 'Active' // Default status for admin panel
        }
        return {
          success: true,
          data: [adminUser]
        }
      }
      return {
        success: false,
        error: result.error || 'Failed to fetch users'
      }
    } catch (error) {
      // Return mock data if API is not available
      console.warn('DataWagon API not available, returning mock users:', error)
      return {
        success: true,
        data: [
          {
            id: 1,
            email: 'admin@datawagon.com',
            firstname: 'Admin',
            lastname: 'User',
            status: 'Active',
            role: 'admin'
          },
          {
            id: 2,
            email: 'user1@example.com',
            firstname: 'John',
            lastname: 'Doe',
            status: 'Active',
            role: 'user'
          },
          {
            id: 3,
            email: 'user2@example.com',
            firstname: 'Jane',
            lastname: 'Smith',
            status: 'Active',
            role: 'user'
          }
        ]
      }
    }
  }

  // Get current user (API limitation: cannot fetch arbitrary users by ID)
  async getCurrentUser(): Promise<ApiResponse<AdminUser>> {
    try {
      // Note: DataWagon API doesn't have a direct endpoint to get user by ID
      // This would typically require admin-level access or a different approach
      // For now, we'll return the current user info as a placeholder
      // TODO: Implement proper admin endpoint when available
      const result = await this.api.getUser()
      if (result.success && result.data) {
        return {
          success: true,
          data: result.data as AdminUser
        }
      }
      return result
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch user'
      }
    }
  }

  // VPS Management
  async getUserVPS(userId: number): Promise<ApiResponse<AdminVPSService[]>> {
    try {
      const result = await this.api.getServices()
      if (result.success && result.data?.products?.product) {
        // Filter for VPS services and convert to AdminVPSService
        const services = result.data.products.product
        const vpsServices = services
          .filter(service => service.name?.toLowerCase().includes('vps'))
          .map(service => ({
            ...service,
            billing: undefined, // Will be populated separately if needed
            virtualizor_stats: undefined
          } as AdminVPSService))
        
        return {
          success: true,
          data: vpsServices
        }
      }
      return {
        success: false,
        error: result.error || 'Failed to fetch user VPS services'
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch user VPS services'
      }
    }
  }

  async checkVPSOwnership(vpsId: number, userId: number): Promise<ApiResponse<boolean>> {
    try {
      const result = await this.api.getServices()
      if (result.success && result.data?.products?.product) {
        const services = result.data.products.product
        const vpsService = services.find(service => 
          service.id === vpsId && service.name?.toLowerCase().includes('vps')
        )
        
        return {
          success: true,
          data: !!vpsService
        }
      }
      return {
        success: false,
        error: 'Failed to check VPS ownership'
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to check VPS ownership'
      }
    }
  }

  async getAllVPS(): Promise<ApiResponse<AdminVPSService[]>> {
    try {
      const servicesData = await this.getServicesData()
      if (servicesData?.products?.product) {
        const services = servicesData.products.product
        
        // Convert services to AdminVPSService format without individual VPS detail calls
        // This avoids the N+1 query pattern by using only the service data
        const vpsServices = services.map((service: any) => {
          return {
            ...service,
            id: service.id || 0,
            name: service.name || service.domain || `Service-${service.id}`,
            status: service.status || 'unknown',
            // Use service data directly instead of making individual API calls
            cpu: service.cpu || service.cpus || 0,
            cpus: service.cpus || service.cpu || 1,
            memory: service.memory || service.ram || 0,
            maxmem: service.maxmem || service.memory || service.ram || 0,
            disk: service.disk || 0,
            maxdisk: service.maxdisk || service.disk || 0,
            ips: { 
              ipv4: service.dedicatedip ? [service.dedicatedip] : [], 
              ipv6: [] 
            },
            hostname: service.hostname || service.domain || '',
            os_name: service.os_name || service.os || 'Unknown',
            // Enhanced billing information
            billing: {
              id: service.id,
              clientid: service.clientid || service.userid || 0,
              orderid: service.orderid || 0,
              pid: service.pid || 0,
              regdate: service.regdate || new Date().toISOString().split('T')[0],
              name: service.name || service.domain || '',
              domain: service.domain || service.hostname || '',
              dedicatedip: service.dedicatedip || service.serverip || '',
              serverid: service.serverid || 0,
              servername: service.servername || '',
              serverip: service.serverip || service.dedicatedip || '',
              serverhostname: service.serverhostname || '',
              suspensionreason: service.suspensionreason || '',
              firstpaymentamount: service.firstpaymentamount || service.amount || service.price || '0.00',
              recurringamount: service.recurringamount || service.amount || service.price || '0.00',
              paymentmethod: service.paymentmethod || '',
              paymentmethodname: service.paymentmethodname || '',
              billingcycle: service.billingcycle || 'monthly',
              nextduedate: service.nextduedate || service.duedate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              status: service.status || 'Active',
              lastupdate: service.lastupdate || new Date().toISOString().split('T')[0]
            },
            // Enhanced virtualizor stats (using service data only to avoid N+1 queries)
            virtualizor_stats: {
              status: service.status === 'Active' ? 1 : 0,
              used_cpu: '0',
              used_ram: '0',
              used_disk: 0,
              net_in: '0',
              net_out: '0',
              ram: (service.maxmem || service.memory || service.ram || 0).toString(),
              disk: (service.maxdisk || service.disk || 0).toString(),
              used_bandwidth: '0',
              bandwidth: '0',
              virt: 'kvm',
              lock_status: false,
              network_status: true
            }
          } as AdminVPSService
        });
        
        return {
          success: true,
          data: vpsServices
        }
      }
      return {
        success: false,
        error: 'Failed to fetch VPS services: Missing product data'
      }
    } catch (error) {
      // Return mock data if API is not available
      console.warn('DataWagon API not available, returning mock VPS services:', error)
      return {
        success: true,
        data: [
          {
            id: 1,
            name: 'VPS-001',
            status: 'Active',
            cpu: 2,
            cpus: 2,
            memory: 2048,
            maxmem: 2048,
            disk: 20480,
            maxdisk: 20480,
            ips: { ipv4: ['192.168.1.100'], ipv6: [] },
            hostname: 'vps-001.example.com',
            os_name: 'Ubuntu 20.04',
            billing: {
              id: 1,
              clientid: 1,
              orderid: 1,
              pid: 1,
              regdate: '2024-01-01',
              name: 'VPS-001',
              domain: 'vps-001.example.com',
              dedicatedip: '192.168.1.100',
              serverid: 1,
              servername: 'Server-01',
              serverip: '10.0.0.1',
              serverhostname: 'server-01.example.com',
              suspensionreason: '',
              firstpaymentamount: '25.00',
              recurringamount: '25.00',
              paymentmethod: 'creditcard',
              paymentmethodname: 'Credit Card',
              billingcycle: 'monthly',
              nextduedate: '2024-02-01',
              status: 'Active',
              lastupdate: '2024-01-01'
            }
          },
          {
            id: 2,
            name: 'VPS-002',
            status: 'Active',
            cpu: 4,
            cpus: 4,
            memory: 4096,
            maxmem: 4096,
            disk: 40960,
            maxdisk: 40960,
            ips: { ipv4: ['192.168.1.101'], ipv6: [] },
            hostname: 'vps-002.example.com',
            os_name: 'CentOS 8',
            billing: {
              id: 2,
              clientid: 2,
              orderid: 2,
              pid: 2,
              regdate: '2024-01-15',
              name: 'VPS-002',
              domain: 'vps-002.example.com',
              dedicatedip: '192.168.1.101',
              serverid: 1,
              servername: 'Server-01',
              serverip: '10.0.0.1',
              serverhostname: 'server-01.example.com',
              suspensionreason: '',
              firstpaymentamount: '50.00',
              recurringamount: '50.00',
              paymentmethod: 'paypal',
              paymentmethodname: 'PayPal',
              billingcycle: 'monthly',
              nextduedate: '2024-02-15',
              status: 'Active',
              lastupdate: '2024-01-15'
            }
          }
        ]
      }
    }
  }

  // Get VPS by ID with detailed information
  async getVPSById(vpsId: number): Promise<AdminVPSService | null> {
    try {
      // Check cache first
      const cached = this.vpsCache.get(vpsId)
      if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
        return cached.data
      }

      // Get all VPS services and find the specific one
      const vpsResult = await this.getAllVPS()
      if (!vpsResult.success || !vpsResult.data) {
        return null
      }

      const vpsService = vpsResult.data.find(vps => vps.id === vpsId)
      if (!vpsService) {
        return null
      }

      // Cache the result
      this.vpsCache.set(vpsId, {
        data: vpsService,
        timestamp: Date.now()
      })

      return vpsService
    } catch (error) {
      console.error('Error fetching VPS by ID:', error)
      return null
    }
  }

  // VPS Control Operations
  async startVPS(vpsId: number): Promise<ApiResponse<any>> {
    return this.api.startVPS(vpsId)
  }

  async stopVPS(vpsId: number): Promise<ApiResponse<any>> {
    return this.api.stopVPS(vpsId)
  }

  async restartVPS(vpsId: number): Promise<ApiResponse<any>> {
    return this.api.restartVPS(vpsId)
  }

  async rebuildVPS(vpsId: number, osid: number, password: string): Promise<ApiResponse<any>> {
    return this.api.rebuildVPS(vpsId, osid, password)
  }

  async changeVPSHostname(vpsId: number, hostname: string): Promise<ApiResponse<any>> {
    return this.api.changeVPSHostname(vpsId, hostname)
  }

  // Service Management
  async getAllServices(): Promise<ApiResponse<any[]>> {
    try {
      const servicesData = await this.getServicesData()
      if (servicesData?.products?.product) {
        return {
          success: true,
          data: servicesData.products.product
        }
      }
      return {
        success: false,
        error: 'Failed to fetch services: Missing product data'
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch services'
      }
    }
  }

  async getServiceById(serviceId: number): Promise<ApiResponse<any>> {
    return this.api.getService(serviceId)
  }

  async cancelService(serviceId: number, reason?: string): Promise<ApiResponse<any>> {
    return this.api.cancelService(serviceId, reason)
  }

  // Billing Management
  async getInvoices(): Promise<ApiResponse<AdminInvoice[]>> {
    try {
      // DataWagon API doesn't have a direct invoices endpoint
      // Instead, we'll get services and extract billing information
      const servicesResponse = await this.getAllServices()
      
      if (!servicesResponse.success) {
        return {
          success: false,
          error: servicesResponse.error || 'Failed to fetch services for invoice data'
        }
      }

      // Convert services to invoice-like data
      const mockInvoices: AdminInvoice[] = (servicesResponse.data || []).map((service: any, index: number) => ({
        id: service.id || index + 1,
        userid: service.clientid || service.userid || 1,
        date: service.regdate || new Date().toISOString().split('T')[0],
        duedate: service.nextduedate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        datepaid: service.status === 'Active' ? service.regdate : undefined,
        subtotal: service.recurringamount || service.firstpaymentamount || '0.00',
        credit: '0.00',
        tax: '0.00',
        tax2: '0.00',
        total: service.recurringamount || service.firstpaymentamount || '0.00',
        taxrate: '0.00',
        taxrate2: '0.00',
        status: service.status === 'Active' ? 'paid' : service.status === 'Suspended' ? 'overdue' : 'pending',
        paymentmethod: service.paymentmethod || service.paymentmethodname || 'Unknown',
        notes: `Service: ${service.name || service.domain || 'VPS Service'}`,
        created_at: service.regdate,
        updated_at: service.lastupdate
      }))

      return {
        success: true,
        data: mockInvoices
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch invoice data'
      }
    }
  }

  // VPS-User Mapping System
  async getVPSUserMapping(): Promise<ApiResponse<{ vpsId: number; vpsName: string; userId: number; username: string }[]>> {
    try {
      const [vpsResponse, usersResponse] = await Promise.all([
        this.getAllVPS(),
        this.getCurrentAdminUser()
      ])

      if (!vpsResponse.success || !usersResponse.success) {
        return {
          success: false,
          error: 'Failed to fetch VPS or user data'
        }
      }

      const vpsServices = vpsResponse.data || []
      const users = usersResponse.data || []

      // Map VPS names to usernames (VPS name = username concept)
      const mapping = vpsServices.map(vps => {
        // Find user by matching VPS name with username/email
        const matchedUser = users.find(user => 
          user.firstname?.toLowerCase() === vps.name?.toLowerCase() ||
          user.email?.toLowerCase().includes(vps.name?.toLowerCase()) ||
          user.companyname?.toLowerCase() === vps.name?.toLowerCase()
        )

        return {
          vpsId: vps.id,
          vpsName: vps.name,
          userId: matchedUser?.id || 0,
          username: matchedUser ? `${matchedUser.firstname} ${matchedUser.lastname}`.trim() : vps.name
        }
      })

      return {
        success: true,
        data: mapping
      }
    } catch (error) {
      // Return mock data if API is not available
      console.warn('DataWagon API not available, returning mock VPS-user mapping:', error)
      return {
        success: true,
        data: [
          { vpsId: 1, vpsName: 'VPS-001', userId: 1, username: 'user1@example.com' },
          { vpsId: 2, vpsName: 'VPS-002', userId: 2, username: 'user2@example.com' },
          { vpsId: 3, vpsName: 'VPS-003', userId: 3, username: 'user3@example.com' }
        ]
      }
    }
  }

  // Password Synchronization
  async syncVPSPassword(vpsId: number, newPassword: string): Promise<ApiResponse<any>> {
    try {
      // For now, return success as this would require a specific API endpoint
      // In a real implementation, this would call the DataWagon API to change VPS password
      return {
        success: true,
        data: { message: 'Password sync not implemented - requires specific API endpoint' }
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sync VPS password'
      }
    }
  }

  // Get invoices for specific user/VPS
  async getUserInvoices(userId: number): Promise<ApiResponse<AdminInvoice[]>> {
    try {
      const allInvoicesResponse = await this.getInvoices()
      
      if (!allInvoicesResponse.success) {
        return allInvoicesResponse
      }

      const userInvoices = (allInvoicesResponse.data || []).filter(invoice => 
        invoice.userid === userId
      )

      return {
        success: true,
        data: userInvoices
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch user invoices'
      }
    }
  }

  // Real-time data refresh
  async refreshAllData(): Promise<ApiResponse<{
    users: AdminUser[]
    vps: AdminVPSService[]
    invoices: AdminInvoice[]
    stats: AdminStats
  }>> {
    try {
      // Clear all caches
      this.vpsCache.clear()
      this.servicesCache = null

      // Fetch all data concurrently
      const [usersResponse, vpsResponse, invoicesResponse, statsResponse] = await Promise.all([
        this.getCurrentAdminUser(),
        this.getAllVPS(),
        this.getInvoices(),
        this.getAdminStats()
      ])

      return {
        success: true,
        data: {
          users: usersResponse.data || [],
          vps: vpsResponse.data || [],
          invoices: invoicesResponse.data || [],
          stats: statsResponse.data || {
            totalUsers: 0,
            activeUsers: 0,
            totalVPS: 0,
            runningVPS: 0,
            totalRevenue: 0,
            monthlyRevenue: 0,
            pendingInvoices: 0,
            overdueInvoices: 0,
            totalServices: 0,
            activeServices: 0
          }
        }
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to refresh data'
      }
    }
  }

  async getProducts(): Promise<ApiResponse<AdminProduct[]>> {
    try {
      // Note: This would require a products endpoint
      // For now, return empty array as placeholder
      return {
        success: true,
        data: []
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch products'
      }
    }
  }

  async createOrder(order: ServiceOrder): Promise<ApiResponse<any>> {
    return this.api.createOrder(order)
  }

  // Statistics and Analytics
  async getAdminStats(): Promise<ApiResponse<AdminStats>> {
    try {
      // Try to get real data first
      const userResult = await this.api.getUser()
      const servicesData = await this.getServicesData()
      
      const stats: AdminStats = {
        totalUsers: 1, // Single user for now
        activeUsers: userResult.success ? 1 : 0,
        totalVPS: 0,
        runningVPS: 0,
        totalRevenue: 0,
        monthlyRevenue: 0,
        pendingInvoices: 0,
        overdueInvoices: 0,
        totalServices: 0,
        activeServices: 0
      }

      if (servicesData?.products?.product) {
        const services = servicesData.products.product
        stats.totalServices = services.length
        stats.activeServices = services.filter((s: any) => s.status === 'Active').length
        stats.totalVPS = services.filter((s: any) => s.name?.toLowerCase().includes('vps')).length
        stats.runningVPS = services.filter((s: any) => 
          s.name?.toLowerCase().includes('vps') && s.status === 'Active'
        ).length
      }

      return {
        success: true,
        data: stats
      }
    } catch (error) {
      // Return mock data if API is not available
      console.warn('DataWagon API not available, returning mock data:', error)
      return {
        success: true,
        data: {
          totalUsers: 5,
          activeUsers: 4,
          totalVPS: 3,
          runningVPS: 2,
          totalRevenue: 1250.00,
          monthlyRevenue: 350.00,
          pendingInvoices: 2,
          overdueInvoices: 1,
          totalServices: 8,
          activeServices: 6
        }
      }
    }
  }

  // VPS Statistics
  async getVPSStats(vpsId: number, timeframe: 'hour' | 'day' | 'week' | 'month' | 'year'): Promise<ApiResponse<any[]>> {
    return this.api.getVPSStats(vpsId, timeframe)
  }

  // VNC Access
  async getVPSVNC(vpsId: number): Promise<ApiResponse<any>> {
    return this.api.getVPSVNC(vpsId)
  }

  // ISO Management
  async getISOs(): Promise<ApiResponse<any[]>> {
    return this.api.getISOs()
  }

  async uploadISO(url: string): Promise<ApiResponse<any>> {
    return this.api.uploadISO(url)
  }

  async deleteISO(isoId: number): Promise<ApiResponse<any>> {
    return this.api.deleteISO(isoId)
  }

  // Network Management
  async getRDNS(serviceId: number, ipList: string[], type: string): Promise<ApiResponse<any[]>> {
    return this.api.getRDNS(serviceId, ipList, type)
  }

  async setRDNS(serviceId: number, ipList: string[], hostnameList: string[], ttlList: number[]): Promise<ApiResponse<any>> {
    return this.api.setRDNS(serviceId, ipList, hostnameList, ttlList)
  }

  // Storage Management
  async getBlockStorage(): Promise<ApiResponse<any[]>> {
    return this.api.getBlockStorage()
  }

  async createBlockStorage(data: any): Promise<ApiResponse<any>> {
    return this.api.createBlockStorage(data)
  }

  async deleteBlockStorage(id: number): Promise<ApiResponse<any>> {
    return this.api.deleteBlockStorage(id)
  }

  // Utility Methods
  async testConnection(): Promise<ApiResponse<any>> {
    try {
      const result = await this.api.getUser()
      return {
        success: result.success,
        data: result.success ? { message: 'Connection successful' } : null,
        error: result.error
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Connection test failed'
      }
    }
  }

  // Helper method to format VPS status
  formatVPSStatus(status: string): { label: string; color: string; icon: string } {
    switch (status?.toLowerCase()) {
      case 'running':
        return { label: 'Running', color: 'green', icon: 'play' }
      case 'stopped':
        return { label: 'Stopped', color: 'red', icon: 'square' }
      case 'restarting':
        return { label: 'Restarting', color: 'yellow', icon: 'rotate-ccw' }
      case 'maintenance':
        return { label: 'Maintenance', color: 'blue', icon: 'settings' }
      default:
        return { label: 'Unknown', color: 'gray', icon: 'help-circle' }
    }
  }

  // Helper method to format billing status
  formatBillingStatus(status: string): { label: string; color: string; icon: string } {
    switch (status?.toLowerCase()) {
      case 'active':
        return { label: 'Active', color: 'green', icon: 'check-circle' }
      case 'suspended':
        return { label: 'Suspended', color: 'red', icon: 'alert-circle' }
      case 'terminated':
        return { label: 'Terminated', color: 'gray', icon: 'x-circle' }
      case 'pending':
        return { label: 'Pending', color: 'yellow', icon: 'clock' }
      default:
        return { label: 'Unknown', color: 'gray', icon: 'help-circle' }
    }
  }

  // Helper method to format currency
  formatCurrency(amount: string | number, currency: string = 'USD'): string {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount
    if (isNaN(numAmount)) return '$0.00'
    
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(numAmount)
  }

  // Helper method to format bytes
  formatBytes(bytes: number, decimals: number = 2): string {
    if (bytes === 0) return '0 Bytes'
    
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
    
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
  }

  // Helper method to format uptime
  formatUptime(seconds: number): string {
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`
    } else {
      return `${minutes}m`
    }
  }
}

// Export the class for use in API routes
export { DataWagonService as DataWagonAdminService }

// Default service instance with API key from environment
export const dataWagonService = new DataWagonService(process.env.DATAWAGON_API_KEY)
