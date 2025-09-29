import { NextRequest } from 'next/server'
import { checkAdminAuth, createAdminResponse, createAdminErrorResponse } from '@/lib/admin-auth'
import knex from 'knex'

// Database configuration
const db = knex({
  client: 'mysql2',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'datawagon_db',
    charset: 'utf8mb4',
    timezone: 'UTC'
  },
  pool: {
    min: 2,
    max: 10
  }
});

// DataWagon API configuration
const DATAWAGON_API_URL = process.env.DATAWAGON_API_URL || 'https://beta.api.datawagon.com/api'
const DATAWAGON_API_KEY = process.env.DATAWAGON_API_KEY || ''

// Helper function to get VPS statistics
async function getVPSStats(vpsId: number) {
  try {
    // Mock statistics for now - in production, this would come from monitoring
    return {
      cpu_percent: Math.floor(Math.random() * 50) + 20, // 20-70%
      memory_percent: Math.floor(Math.random() * 40) + 30, // 30-70%
      disk_percent: Math.floor(Math.random() * 30) + 10, // 10-40%
      network_in: Math.floor(Math.random() * 1000) + 500, // 500-1500 MB
      network_out: Math.floor(Math.random() * 800) + 300, // 300-1100 MB
      uptime_hours: Math.floor(Math.random() * 720) + 24, // 1-30 days
      load_average: (Math.random() * 2 + 0.5).toFixed(2) // 0.5-2.5
    }
  } catch (error) {
    console.error('Error getting VPS stats:', error)
    return {
      cpu_percent: 0,
      memory_percent: 0,
      disk_percent: 0,
      network_in: 0,
      network_out: 0,
      uptime_hours: 0,
      load_average: '0.00'
    }
  }
}

// Helper function to get recent activity logs
async function getVPSActivityLogs(vpsId: number) {
  try {
    const logs = await db('activity_logs')
      .where('details', 'like', `%VPS ${vpsId}%`)
      .orWhere('details', 'like', `%vpsid:${vpsId}%`)
      .orWhere('details', 'like', `%server:${vpsId}%`)
      .orderBy('created_at', 'desc')
      .limit(10)

    return logs.map(log => ({
      id: log.id,
      action: log.action,
      message: log.details,
      timestamp: log.created_at,
      status: log.action.includes('success') ? 'success' : 
               log.action.includes('fail') ? 'error' : 'info'
    }))
  } catch (error) {
    console.error('Error getting VPS activity logs:', error)
    return []
  }
}

// Helper function to get VPS status updates
async function getVPSStatusHistory(vpsId: number) {
  try {
    // Mock status history for demonstration
    const statusHistory = []
    const statuses = ['online', 'offline', 'running', 'suspended']
    
    for (let i = 24; i >= 0; i--) {
      const timestamp = new Date()
      timestamp.setHours(timestamp.getHours() - i)
      
      statusHistory.push({
        timestamp: timestamp.toISOString(),
        status: statuses[Math.floor(Math.random() * statuses.length)],
        cpu: Math.floor(Math.random() * 100),
        memory: Math.floor(Math.random() * 100),
        api_endpoint: 'mock_endpoint'
      })
    }
    
    return statusHistory
  } catch (error) {
    console.error('Error getting VPS status history:', error)
    return []
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth(request)
    if (!authResult.authorized) {
      return createAdminErrorResponse(authResult.error || 'Unauthorized', 401)
    }

    const resolvedParams = await params
    const vpsId = parseInt(resolvedParams.id)
    if (isNaN(vpsId)) {
      return createAdminErrorResponse('Invalid VPS ID', 400)
    }

    // Get comprehensive VPS information
    const vpsDetails = await db('vps')
      .select([
        'vps.*',
        'services.name as service_name',
        'services.type as service_type',
        'services.plan as service_plan',
        'services.price as service_price',
        'services.status as service_status',
        'services.next_due_date',
        'services.activated_at',
        'users.id as user_id',
        'users.email as user_email',
        'users.first_name',
        'users.last_name',
        'users.company as user_company',
        'users.phone as user_phone'
      ])
      .leftJoin('services', 'vps.service_id', 'services.id')
      .leftJoin('users', 'services.user_id', 'users.id')
      .where('vps.id', vpsId)
      .first()

    if (!vpsDetails) {
      return createAdminErrorResponse(`VPS with ID ${vpsId} not found`, 404)
    }

    // Get additional information
    const [currentStats, activityLogs, statusHistory] = await Promise.all([
      getVPSStats(vpsId),
      getVPSActivityLogs(vpsId),
      getVPSStatusHistory(vpsId)
    ])

    // Get recent invoices for this user's service
    const recentInvoices = vpsDetails.user_id ? await db('invoices')
      .where('user_id', vpsDetails.user_id)
      .orderBy('created_at', 'desc')
      .limit(5)
      .select('invoice_number', 'status', 'total_amount', 'currency', 'created_at', 'due_date') : []

    return createAdminResponse({
      success: true,
      data: {
        vps: {
          id: vpsDetails.id,
          hostname: vpsDetails.hostname,
          main_ip: vpsDetails.main_ip,
          os: vpsDetails.os,
          cpu_cores: vpsDetails.cpu_cores,
          ram_mb: vpsDetails.ram_mb,
          disk_gb: vpsDetails.disk_gb,
          datacenter: vpsDetails.datacenter,
          power_status: vpsDetails.power_status || 'unknown',
          created_at: vpsDetails.created_at,
          updated_at: vpsDetails.updated_at
        },
        service: {
          id: vpsDetails.service_id,
          name: vpsDetails.service_name,
          type: vpsDetails.service_type,
          plan: vpsDetails.service_plan,
          price: vpsDetails.service_price,
          status: vpsDetails.service_status,
          next_due_date: vpsDetails.next_due_date,
          activated_at: vpsDetails.activated_at
        },
        user: {
          id: vpsDetails.user_id,
          name: `${vpsDetails.first_name || ''} ${vpsDetails.last_name || ''}`.trim(),
          email: vpsDetails.user_email,
          company: vpsDetails.user_company,
          phone: vpsDetails.user_phone
        },
        statistics: currentStats,
        recent_activity: activityLogs,
        status_history: statusHistory,
        recent_invoices: recentInvoices,
        metadata: {
          fetched_at: new Date().toISOString(),
          cache_duration: '5 minutes',
          data_source: 'database_and_mock_stats'
        }
      }
    })

  } catch (error) {
    console.error('VPS Details API Error:', error)
    return createAdminResponse(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Internal server error' 
      },
      500
    )
  }
}

