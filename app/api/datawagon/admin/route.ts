import { NextRequest, NextResponse } from 'next/server'
import { dataWagonService } from '@/lib/datawagon-admin-service'
import { authenticateRequest, requireRole, AuthUser } from '@/lib/auth'

// Authentication middleware
async function authenticateAdmin(request: NextRequest): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
  const authHeader = request.headers.get('authorization')
  const result = authenticateRequest(authHeader)
  
  if (!result.success) {
    return { success: false, error: result.error }
  }
  
  // Check if user has admin role
  if (!requireRole(result.user!, 'admin')) {
    return { success: false, error: 'Admin access required' }
  }
  
  return { success: true, user: result.user }
}

export async function GET(request: NextRequest) {
  // Authenticate admin access
  const auth = await authenticateAdmin(request)
  if (!auth.success) {
    return NextResponse.json({
      success: false,
      error: auth.error
    }, { status: 401 })
  }
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')
    
    switch (action) {
      case 'stats':
        const statsResult = await dataWagonService.getAdminStats()
        return NextResponse.json(statsResult)
        
      case 'vps':
        const vpsResult = await dataWagonService.getAllVPS()
        return NextResponse.json(vpsResult)
        
      case 'users':
        const usersResult = await dataWagonService.getAllUsers()
        return NextResponse.json(usersResult)
        
      case 'test-connection':
        const testResult = await dataWagonService.testConnection()
        return NextResponse.json(testResult)
        
      default:
        return NextResponse.json({
          success: false,
          error: 'Invalid action parameter'
        }, { status: 400 })
    }
  } catch (error) {
    console.error('Admin API Error:', error)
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
  // Authenticate admin access
  const auth = await authenticateAdmin(request)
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
        const startResult = await dataWagonService.startVPS(vpsId)
        return NextResponse.json(startResult)
        
      case 'stop-vps':
        if (!vpsId) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID is required'
          }, { status: 400 })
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
        const restartResult = await dataWagonService.restartVPS(vpsId)
        return NextResponse.json(restartResult)
        
      case 'rebuild-vps':
        if (!vpsId || !params.osid || !params.password) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID, OS ID, and password are required'
          }, { status: 400 })
        }
        // Log rebuild action without exposing password
        console.log(`VPS rebuild requested for VPS ${vpsId} with OS ${params.osid}`)
        const rebuildResult = await dataWagonService.rebuildVPS(vpsId, params.osid, params.password)
        return NextResponse.json(rebuildResult)
        
      case 'change-hostname':
        if (!vpsId || !params.hostname) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID and hostname are required'
          }, { status: 400 })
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
    console.error('Admin API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Internal server error' 
      },
      { status: 500 }
    )
  }
}
