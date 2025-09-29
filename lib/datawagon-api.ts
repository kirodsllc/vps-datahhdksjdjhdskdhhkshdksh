import { NextRequest } from 'next/server'

// API Configuration
const DATAWAGON_API_BASE = process.env.DATAWAGON_API_URL || 'https://beta.api.datawagon.com/api'
const API_KEY = process.env.DATAWAGON_API_KEY || ''

// Rate limiting configuration
const RATE_LIMIT_WINDOW = 60 * 1000 // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 100 // Max requests per window
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

// Types
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  status?: number
}

export interface VPSService {
  id: number
  name: string
  status: string
  cpu: number
  memory: number
  disk: number
  ips: {
    ipv4: string[]
    ipv6: string[]
  }
  hostname: string
  os_name: string
}

export interface ServiceOrder {
  paymentmethod: string
  pid: number[]
  billingcycle: string[]
  configoptions: Array<Array<{ id: number; optionid: number }>>
  customfields: Array<Array<{ id?: number; customfield?: string }>>
  domain: string
  rootpw: string
}

export interface User {
  id: number
  firstname: string
  lastname: string
  email: string
  companyname?: string
  address1?: string
  city?: string
  state?: string
  postcode?: string
  country?: string
  phonenumber?: string
}

// Rate limiting function
export function checkRateLimit(identifier: string): { allowed: boolean; resetTime?: number } {
  const now = Date.now()
  const userLimit = rateLimitMap.get(identifier)

  if (!userLimit || now > userLimit.resetTime) {
    // Reset or create new limit window
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW
    })
    return { allowed: true }
  }

  if (userLimit.count >= RATE_LIMIT_MAX_REQUESTS) {
    return { 
      allowed: false, 
      resetTime: userLimit.resetTime 
    }
  }

  userLimit.count++
  return { allowed: true }
}

// Get client identifier for rate limiting
export function getClientIdentifier(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const realIp = request.headers.get('x-real-ip')
  const ip = forwarded ? forwarded.split(',')[0] : realIp || 'unknown'
  return ip.trim()
}

// Base API client class
export class DatawagonAPI {
  private baseURL: string
  private apiKey: string

  constructor(apiKey?: string) {
    this.baseURL = DATAWAGON_API_BASE
    this.apiKey = apiKey || API_KEY
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const url = `${this.baseURL}${endpoint}`
      
      const response = await fetch(url, {
        ...options,
        headers: {
          'X-API-Key': this.apiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...options.headers,
        },
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        return {
          success: false,
          error: data.message || `HTTP ${response.status}: ${response.statusText}`,
          status: response.status,
        }
      }

      return {
        success: true,
        data,
        status: response.status,
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        status: 500,
      }
    }
  }

  // User Management
  async getUser(): Promise<ApiResponse<User>> {
    return this.makeRequest<User>('/user')
  }

  // Service Management
  async getServices(): Promise<ApiResponse<{ products: { product: VPSService[] } }>> {
    return this.makeRequest('/services')
  }

  async getService(id: number): Promise<ApiResponse<{ billing: VPSService }>> {
    return this.makeRequest(`/services/${id}`)
  }

  async cancelService(id: number, reason?: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/services/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'User requested cancellation' }),
    })
  }

  // VPS Management
  async getVPS(id: number): Promise<ApiResponse<{ vps: { data: VPSService }, billing: any }>> {
    return this.makeRequest(`/services/vps/v2/${id}`)
  }

  async startVPS(id: number): Promise<ApiResponse<any>> {
    return this.makeRequest(`/services/vps/v2/${id}/start`, {
      method: 'POST',
    })
  }

  async stopVPS(id: number): Promise<ApiResponse<any>> {
    return this.makeRequest(`/services/vps/v2/${id}/powerOff`, {
      method: 'POST',
    })
  }

  async restartVPS(id: number): Promise<ApiResponse<any>> {
    return this.makeRequest(`/services/vps/v2/${id}/restart`, {
      method: 'POST',
    })
  }

  async rebuildVPS(id: number, osid: number, password: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/services/vps/v2/${id}/rebuild`, {
      method: 'POST',
      body: JSON.stringify({
        osid,
        password,
        password_confirm: password,
        custom: false,
      }),
    })
  }

  async changeVPSHostname(id: number, hostname: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/services/vps/v2/${id}/hostname`, {
      method: 'PATCH',
      body: JSON.stringify({ hostname }),
    })
  }

  async getVPSTemplates(id: number): Promise<ApiResponse<any[]>> {
    return this.makeRequest(`/services/vps/v2/${id}/templates`)
  }

  async getVPSStats(id: number, timeframe: 'hour' | 'day' | 'week' | 'month' | 'year'): Promise<ApiResponse<any[]>> {
    return this.makeRequest(`/services/vps/v2/${id}/stats/${timeframe}`)
  }

  async getVPSVNC(id: number): Promise<ApiResponse<{
    ip: string
    port: string
    pass: string
    token: string
  }>> {
    return this.makeRequest(`/services/vps/v2/${id}/vnc`)
  }

  // ISO Management
  async getISOs(): Promise<ApiResponse<any[]>> {
    return this.makeRequest('/services/vps/v2/iso')
  }

  async uploadISO(url: string): Promise<ApiResponse<any>> {
    return this.makeRequest('/services/vps/v2/iso/add', {
      method: 'POST',
      body: JSON.stringify({ url }),
    })
  }

  async deleteISO(id: number): Promise<ApiResponse<any>> {
    return this.makeRequest(`/services/vps/v2/iso/${id}`, {
      method: 'DELETE',
    })
  }

  // Network Management
  async getRDNS(serviceId: number, ipList: string[], type: string): Promise<ApiResponse<any[]>> {
    const params = new URLSearchParams()
    ipList.forEach(ip => params.append('ip_list[]', ip))
    params.append('type', type)
    
    return this.makeRequest(`/services/${serviceId}/rdns?${params.toString()}`)
  }

  async setRDNS(serviceId: number, ipList: string[], hostnameList: string[], ttlList: number[]): Promise<ApiResponse<any>> {
    return this.makeRequest(`/services/${serviceId}/rdns`, {
      method: 'POST',
      body: JSON.stringify({
        ip_list: ipList,
        hostname_list: hostnameList,
        ttl_list: ttlList,
      }),
    })
  }

  // Billing Management
  async getProduct(pid: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/billing/product/${pid}`)
  }

  async getProductsByGroup(gid: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/billing/products/${gid}`)
  }

  async createOrder(order: ServiceOrder): Promise<ApiResponse<{
    orderid: number
    productids: string
    serviceids: string
    addonids: string
    domainids: string
    invoiceid: number
  }>> {
    return this.makeRequest('/billing/order', {
      method: 'POST',
      body: JSON.stringify(order),
    })
  }

  // VPS Password Management
  async changeVPSPassword(id: number, password: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/vps/${id}/password`, {
      method: 'POST',
      body: JSON.stringify({
        password,
        password_confirm: password
      })
    })
  }

  // Invoice Management (Note: DataWagon API doesn't have direct invoice endpoints)
  // These methods are placeholders for future implementation
  async getInvoices(): Promise<ApiResponse<any[]>> {
    // DataWagon API doesn't have a direct invoices endpoint
    // Return services data instead which contains billing information
    return this.getServices()
  }

  async getInvoice(id: number): Promise<ApiResponse<any>> {
    // DataWagon API doesn't have a direct invoice endpoint
    // Return service data instead
    return this.getService(id)
  }

  // User Invoice Management
  async getUserInvoices(userId: number): Promise<ApiResponse<any[]>> {
    // DataWagon API doesn't have user-specific invoice endpoints
    // This would need to be implemented based on available service data
    return this.getServices()
  }

  // Block Storage Management
  async getBlockStorage(): Promise<ApiResponse<any[]>> {
    return this.makeRequest('/services/vps/v2/blockStorage')
  }

  async createBlockStorage(data: any): Promise<ApiResponse<any>> {
    return this.makeRequest('/services/vps/v2/blockStorage/add', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async deleteBlockStorage(id: number): Promise<ApiResponse<any>> {
    return this.makeRequest(`/services/vps/v2/blockStorage/${id}`, {
      method: 'DELETE',
    })
  }
}

// Default API instance
export const datawagonAPI = new DatawagonAPI()

// Validation helpers
export function validateVPSId(id: any): number | null {
  const parsed = parseInt(id)
  return isNaN(parsed) || parsed <= 0 ? null : parsed
}

export function validateTimeframe(timeframe: any): 'hour' | 'day' | 'week' | 'month' | 'year' | null {
  const validTimeframes = ['hour', 'day', 'week', 'month', 'year']
  return validTimeframes.includes(timeframe) ? timeframe : null
}

export function validateHostname(hostname: string): boolean {
  const hostnameRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
  return hostnameRegex.test(hostname) && hostname.length <= 253
}

export function validateIPAddress(ip: string): boolean {
  const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
  const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$|^::$/
  return ipv4Regex.test(ip) || ipv6Regex.test(ip)
}

// Error handling helper
export function handleAPIError(error: any): ApiResponse {
  if (error.response) {
    return {
      success: false,
      error: error.response.data?.message || error.message,
      status: error.response.status,
    }
  }
  
  return {
    success: false,
    error: error.message || 'Unknown error occurred',
    status: 500,
  }
}