import { NextRequest } from 'next/server'
import { checkAdminAuth, createAdminResponse, createAdminErrorResponse } from '@/lib/admin-auth'
import { dataWagonSyncService } from '@/lib/datawagon-real-sync'

export async function POST(request: NextRequest) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth(request)
    if (!authResult.authorized) {
      return createAdminErrorResponse(authResult.error || 'Unauthorized', 401)
    }

    console.log('🔄 Starting real DataWagon data sync...')
    
    // Sync services from DataWagon API to database
    const syncResult = await dataWagonSyncService.syncServicesToDatabase()
    
    if (syncResult.success) {
      console.log(`✅ DataWagon sync completed successfully: ${syncResult.count} services synced`)
      
      return createAdminResponse({
        success: true,
        message: `Successfully synced ${syncResult.count} services from DataWagon API`,
        data: {
          syncedCount: syncResult.count,
          syncTime: new Date().toISOString(),
          hasErrors: !!syncResult.error
        }
      })
    } else {
      console.error('❌ DataWagon sync failed:', syncResult.error)
      
      return createAdminResponse({
        success: false,
        error: syncResult.error || 'Failed to sync DataWagon services',
        data: {
          syncedCount: syncResult.count,
          syncTime: new Date().toISOString()
        }
      }, 500)
    }
  } catch (error) {
    console.error('💥 DataWagon sync API error:', error)
    return createAdminResponse(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Internal server error' 
      },
      500
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth(request)
    if (!authResult.authorized) {
      return createAdminErrorResponse(authResult.error || 'Unauthorized', 401)
    }

    // Get all real servers from database
    const servers = await dataWagonSyncService.getRealServers()
    
    console.log(`📋 Retrieved ${servers.length} real servers from database`)
    
    return createAdminResponse({
      success: true,
      data: {
        servers: servers,
        count: servers.length,
        lastUpdated: servers.length > 0 ? Math.max(...servers.map(s => new Date(s.last_synced).getTime())) : null
      }
    })
  } catch (error) {
    console.error('💥 Error fetching real servers:', error)
    return createAdminResponse(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Internal server error' 
      },
      500
    )
  }
}
