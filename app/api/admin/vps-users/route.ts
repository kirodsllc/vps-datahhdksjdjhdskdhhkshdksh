import { NextRequest, NextResponse } from 'next/server'
import { dataWagonService } from '@/lib/datawagon-admin-service'
import { checkAdminAuth } from '@/lib/admin-auth'

export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth(request)
    if (!authResult.authorized) {
      return NextResponse.json({
        success: false,
        error: authResult.error || 'Unauthorized'
      }, { status: 401 })
    }

    // Get VPS-User mapping
    const mappingResult = await dataWagonService.getVPSUserMapping()
    
    if (!mappingResult.success) {
      return NextResponse.json({
        success: false,
        error: mappingResult.error || 'Failed to fetch VPS-user mapping'
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: mappingResult.data
    })
  } catch (error) {
    console.error('VPS-Users API Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}