import { NextRequest, NextResponse } from 'next/server'
import { dataWagonService } from '@/lib/datawagon-admin-service'
import { authenticateRequest, requireRole, getUserById, AuthUser } from '@/lib/auth'

// Authentication middleware
async function authenticateUser(request: NextRequest): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
  const authHeader = request.headers.get('authorization')
  const result = authenticateRequest(authHeader)
  
  if (!result.success) {
    return { success: false, error: result.error }
  }
  
  return { success: true, user: result.user }
}

export async function GET(request: NextRequest) {
  // Authenticate user access
  const auth = await authenticateUser(request)
  if (!auth.success) {
    return NextResponse.json({
      success: false,
      error: auth.error
    }, { status: 401 })
  }
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')
    const userId = auth.user?.userId?.toString() || '1' // Use authenticated user ID
    
    switch (action) {
      case 'user':
        const userResult = await dataWagonService.getUserById(parseInt(userId))
        return NextResponse.json(userResult)
        
      case 'vps':
        // Only allow users to see their own VPS data
        const vpsResult = await dataWagonService.getUserVPS(parseInt(userId))
        return NextResponse.json(vpsResult)
        
      case 'stats':
        // Only allow admin users to see admin stats
        if (!requireRole(auth.user!, 'admin')) {
          return NextResponse.json({
            success: false,
            error: 'Admin access required'
          }, { status: 403 })
        }
        const statsResult = await dataWagonService.getAdminStats()
        return NextResponse.json(statsResult)
        
      case 'vps-stats':
        const vpsId = searchParams.get('vpsId')
        const timeframe = searchParams.get('timeframe') as 'hour' | 'day' | 'week' | 'month' | 'year' || 'day'
        
        if (!vpsId) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID is required'
          }, { status: 400 })
        }
        
        const vpsStatsResult = await dataWagonService.getVPSStats(parseInt(vpsId), timeframe)
        return NextResponse.json(vpsStatsResult)
        
      case 'vnc':
        const vncVpsId = searchParams.get('vpsId')
        
        if (!vncVpsId) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID is required'
          }, { status: 400 })
        }
        
        const vncResult = await dataWagonService.getVPSVNC(parseInt(vncVpsId))
        return NextResponse.json(vncResult)
        
      default:
        return NextResponse.json({
          success: false,
          error: 'Invalid action parameter'
        }, { status: 400 })
    }
  } catch (error) {
    console.error('Dashboard API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Internal server error' 
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  // Authenticate user access
  const auth = await authenticateUser(request)
  if (!auth.success) {
    return NextResponse.json({
      success: false,
      error: auth.error
    }, { status: 401 })
  }
  
  try {
    const body = await request.json()
    const { action, vpsId, ...params } = body
    
    switch (action) {
      case 'start-vps':
        if (!vpsId) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID is required'
          }, { status: 400 })
        }
        // Check if user owns this VPS
        const ownershipCheck = await dataWagonService.checkVPSOwnership(vpsId, auth.user!.userId)
        if (!ownershipCheck.success) {
          return NextResponse.json({
            success: false,
            error: 'Access denied: VPS not found or not owned by user'
          }, { status: 403 })
        }
        const startResult = await dataWagonService.startVPS(vpsId)
        return NextResponse.json(startResult)
        
      case 'stop-vps':
        if (!vpsId) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID is required'
          }, { status: 400 })
        }
        // Check if user owns this VPS
        const stopOwnershipCheck = await dataWagonService.checkVPSOwnership(vpsId, auth.user!.userId)
        if (!stopOwnershipCheck.success) {
          return NextResponse.json({
            success: false,
            error: 'Access denied: VPS not found or not owned by user'
          }, { status: 403 })
        }
        const stopResult = await dataWagonService.stopVPS(vpsId)
        return NextResponse.json(stopResult)
        
      case 'restart-vps':
        if (!vpsId) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID is required'
          }, { status: 400 })
        }
        // Check if user owns this VPS
        const restartOwnershipCheck = await dataWagonService.checkVPSOwnership(vpsId, auth.user!.userId)
        if (!restartOwnershipCheck.success) {
          return NextResponse.json({
            success: false,
            error: 'Access denied: VPS not found or not owned by user'
          }, { status: 403 })
        }
        const restartResult = await dataWagonService.restartVPS(vpsId)
        return NextResponse.json(restartResult)
        
      case 'change-hostname':
        if (!vpsId || !params.hostname) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID and hostname are required'
          }, { status: 400 })
        }
        // Check if user owns this VPS
        const hostnameOwnershipCheck = await dataWagonService.checkVPSOwnership(vpsId, auth.user!.userId)
        if (!hostnameOwnershipCheck.success) {
          return NextResponse.json({
            success: false,
            error: 'Access denied: VPS not found or not owned by user'
          }, { status: 403 })
        }
        const hostnameResult = await dataWagonService.changeVPSHostname(vpsId, params.hostname)
        return NextResponse.json(hostnameResult)
        
      default:
        return NextResponse.json({
          success: false,
          error: 'Invalid action parameter'
        }, { status: 400 })
    }
  } catch (error) {
    console.error('Dashboard API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Internal server error' 
      },
      { status: 500 }
    )
  }
}
