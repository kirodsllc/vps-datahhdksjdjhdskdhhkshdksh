import { DatawagonAPI } from './datawagon-api'
import db from '@/config/database'

export interface RealServerData {
  id: number
  datawagon_service_id: number
  name: string
  plan: string
  type: string
  ip_address: string
  additional_ips?: string[]
  price: number
  next_due_date: string
  status: 'active' | 'suspended' | 'cancelled' | 'pending'
  hostname?: string
  os?: string
  cpu_cores?: number
  ram_mb?: number
  disk_gb?: number
  datacenter?: string
  node?: string
  raw_data?: any
  last_synced: Date
  created_at: Date
  updated_at: Date
}

export class DataWagonSyncService {
  private api: DatawagonAPI

  constructor() {
    this.api = new DatawagonAPI()
  }

  /**
   * Fetch all services from DataWagon API
   */
  async fetchDataWagonServices(): Promise<any[]> {
    try {
      console.log('🌐 Fetching services from DataWagon API...')
      
      const response = await this.api.getServices()
      
      if (!response.success) {
        console.error('❌ Failed to fetch DataWagon services:', response.error)
        return []
      }

      // Extract services from the response
      const services = response.data?.products?.product || []
      console.log(`✅ Fetched ${services.length} services from DataWagon API`)
      
      return Array.isArray(services) ? services : []
    } catch (error) {
      console.error('💥 Error fetching DataWagon services:', error)
      return []
    }
  }

  /**
   * Transform DataWagon service data to our database format
   */
  transformServiceData(service: any): Partial<RealServerData> {
    // Extract service ID - try different possible fields
    const serviceId = service.id || service.serviceid || service.vpsid || service.billing?.id
    
    // Extract name - try different possible fields
    const name = service.name || service.hostname || service.label || `Service-${serviceId}`
    
    // Extract plan information
    const plan = service.plan || service.product || service.package || 'Unknown'
    
    // Extract IP address
    const ipAddress = service.ip || service.main_ip || service.ipv4 || service.ips?.ipv4?.[0] || 'Unknown'
    
    // Extract additional IPs
    const additionalIps = service.ips?.ipv4?.slice(1) || service.additional_ips || []
    
    // Extract price
    const price = parseFloat(service.price || service.cost || service.amount || '0')
    
    // Extract next due date
    const nextDueDate = service.next_due_date || service.due_date || service.next_billing || new Date().toISOString().split('T')[0]
    
    // Extract status
    const status = this.mapStatus(service.status || service.state || 'active')
    
    // Extract hostname
    const hostname = service.hostname || service.name || service.label
    
    // Extract OS
    const os = service.os || service.os_name || service.operating_system || 'Unknown'
    
    // Extract CPU cores
    const cpuCores = parseInt(service.cpu || service.cpu_cores || service.cores || '1')
    
    // Extract RAM
    const ramMb = parseInt(service.ram || service.ram_mb || service.memory || '1024')
    
    // Extract disk space
    const diskGb = parseInt(service.disk || service.disk_gb || service.storage || '20')
    
    // Extract datacenter
    const datacenter = service.datacenter || service.location || service.region || 'Unknown'
    
    // Extract node
    const node = service.node || service.server || service.host || null

    return {
      datawagon_service_id: serviceId,
      name: name,
      plan: plan,
      type: 'vps',
      ip_address: ipAddress,
      additional_ips: additionalIps.length > 0 ? additionalIps : null,
      price: price,
      next_due_date: nextDueDate,
      status: status,
      hostname: hostname,
      os: os,
      cpu_cores: cpuCores,
      ram_mb: ramMb,
      disk_gb: diskGb,
      datacenter: datacenter,
      node: node,
      raw_data: service,
      last_synced: new Date(),
      updated_at: new Date()
    }
  }

  /**
   * Map DataWagon status to our status enum
   */
  private mapStatus(status: string): 'active' | 'suspended' | 'cancelled' | 'pending' {
    const statusLower = status.toLowerCase()
    
    if (statusLower.includes('active') || statusLower.includes('running') || statusLower === 'ok') {
      return 'active'
    } else if (statusLower.includes('suspend') || statusLower.includes('stopped')) {
      return 'suspended'
    } else if (statusLower.includes('cancel') || statusLower.includes('terminated')) {
      return 'cancelled'
    } else {
      return 'pending'
    }
  }

  /**
   * Sync DataWagon services to database
   */
  async syncServicesToDatabase(): Promise<{ success: boolean; count: number; error?: string }> {
    try {
      console.log('🔄 Starting DataWagon services sync to database...')
      
      // Fetch services from DataWagon API
      const services = await this.fetchDataWagonServices()
      
      if (services.length === 0) {
        console.log('⚠️ No services found from DataWagon API')
        return { success: true, count: 0 }
      }

      // Fetch all existing services in one query to avoid N+1 pattern
      const existingServices = await db('real_servers')
        .select('datawagon_service_id')
        .whereIn('datawagon_service_id', services.map(s => s.id || s.serviceid || s.vpsid || s.billing?.id).filter(Boolean))
      
      const existingServiceIds = new Set(existingServices.map(s => s.datawagon_service_id))
      
      let syncedCount = 0
      let errorCount = 0
      const updates: any[] = []
      const inserts: any[] = []

      for (const service of services) {
        try {
          const transformedData = this.transformServiceData(service)
          
          if (!transformedData.datawagon_service_id) {
            console.warn('⚠️ Skipping service without valid ID:', service)
            continue
          }

          if (existingServiceIds.has(transformedData.datawagon_service_id)) {
            // Prepare for bulk update
            updates.push({
              ...transformedData,
              updated_at: new Date()
            })
            console.log(`🔄 Prepared update for service: ${transformedData.name} (ID: ${transformedData.datawagon_service_id})`)
          } else {
            // Prepare for bulk insert
            inserts.push({
              ...transformedData,
              created_at: new Date()
            })
            console.log(`➕ Prepared insert for service: ${transformedData.name} (ID: ${transformedData.datawagon_service_id})`)
          }
          
          syncedCount++
        } catch (serviceError) {
          console.error(`❌ Error processing service:`, serviceError)
          errorCount++
        }
      }

      // Perform bulk operations
      if (updates.length > 0) {
        // Bulk update using individual updates (Knex doesn't have bulk update with different values)
        for (const update of updates) {
          await db('real_servers')
            .where('datawagon_service_id', update.datawagon_service_id)
            .update(update)
        }
        console.log(`✅ Bulk updated ${updates.length} services`)
      }

      if (inserts.length > 0) {
        await db('real_servers').insert(inserts)
        console.log(`✅ Bulk inserted ${inserts.length} services`)
      }

      console.log(`✅ Sync completed: ${syncedCount} services synced, ${errorCount} errors`)
      
      return { 
        success: true, 
        count: syncedCount,
        error: errorCount > 0 ? `${errorCount} services failed to sync` : undefined
      }
    } catch (error) {
      console.error('💥 Error syncing services to database:', error)
      return { 
        success: false, 
        count: 0, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }
    }
  }

  /**
   * Get all real servers from database
   */
  async getRealServers(): Promise<RealServerData[]> {
    try {
      const servers = await db('real_servers')
        .select('*')
        .orderBy('name', 'asc')
      
      return servers
    } catch (error) {
      console.error('❌ Error fetching real servers:', error)
      return []
    }
  }

  /**
   * Get server by DataWagon service ID
   */
  async getServerByDataWagonId(serviceId: number): Promise<RealServerData | null> {
    try {
      const server = await db('real_servers')
        .where('datawagon_service_id', serviceId)
        .first()
      
      return server || null
    } catch (error) {
      console.error('❌ Error fetching server by DataWagon ID:', error)
      return null
    }
  }

  /**
   * Update server status
   */
  async updateServerStatus(serviceId: number, status: 'active' | 'suspended' | 'cancelled' | 'pending'): Promise<boolean> {
    try {
      await db('real_servers')
        .where('datawagon_service_id', serviceId)
        .update({
          status: status,
          updated_at: new Date()
        })
      
      return true
    } catch (error) {
      console.error('❌ Error updating server status:', error)
      return false
    }
  }

  /**
   * Delete server from database
   */
  async deleteServer(serviceId: number): Promise<boolean> {
    try {
      await db('real_servers')
        .where('datawagon_service_id', serviceId)
        .del()
      
      return true
    } catch (error) {
      console.error('❌ Error deleting server:', error)
      return false
    }
  }
}

// Export singleton instance
export const dataWagonSyncService = new DataWagonSyncService()
