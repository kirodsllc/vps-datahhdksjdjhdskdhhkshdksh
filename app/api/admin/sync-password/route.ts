import { NextRequest, NextResponse } from 'next/server'
import { dataWagonService } from '@/lib/datawagon-admin-service'
import { checkAdminAuth } from '@/lib/admin-auth'

export async function POST(request: NextRequest) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth(request)
    if (!authResult.authorized) {
      return NextResponse.json({
        success: false,
        error: authResult.error || 'Unauthorized'
      }, { status: 401 })
    }

    const { vpsId, newPassword } = await request.json()

    if (!vpsId || !newPassword) {
      return NextResponse.json({
        success: false,
        error: 'VPS ID and new password are required'
      }, { status: 400 })
    }

    // Validate password strength
    if (newPassword.length < 8) {
      return NextResponse.json({
        success: false,
        error: 'Password must be at least 8 characters long'
      }, { status: 400 })
    }

    // Sync VPS password
    const syncResult = await dataWagonService.syncVPSPassword(vpsId, newPassword)
    
    if (!syncResult.success) {
      return NextResponse.json({
        success: false,
        error: syncResult.error || 'Failed to sync VPS password'
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'VPS password synchronized successfully',
      data: syncResult.data
    })
  } catch (error) {
    console.error('Sync Password API Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}