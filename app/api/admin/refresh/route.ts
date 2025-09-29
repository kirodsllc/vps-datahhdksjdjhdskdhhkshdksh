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

    // Refresh all data
    const refreshResult = await dataWagonService.refreshAllData()
    
    if (!refreshResult.success) {
      return NextResponse.json({
        success: false,
        error: refreshResult.error || 'Failed to refresh data'
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Data refreshed successfully',
      data: refreshResult.data
    })
  } catch (error) {
    console.error('Refresh Data API Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}