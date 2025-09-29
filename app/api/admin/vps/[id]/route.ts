import { NextRequest, NextResponse } from 'next/server'
import { checkAdminAuth } from '@/lib/admin-auth'
import { DataWagonAdminService } from '@/lib/datawagon-admin-service'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify admin authentication
    const authResult = await checkAdminAuth(request)
    if (!authResult.authorized) {
      return NextResponse.json(
        { success: false, error: authResult.error || 'Unauthorized' },
        { status: 401 }
      )
    }

    const vpsId = parseInt(params.id)
    if (isNaN(vpsId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid VPS ID' },
        { status: 400 }
      )
    }

    // Initialize DataWagon service
    const dataWagonService = new DataWagonAdminService()

    // Get detailed VPS information
    const vpsData = await dataWagonService.getVPSById(vpsId)

    if (!vpsData) {
      return NextResponse.json(
        { success: false, error: 'VPS not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: vpsData
    })

  } catch (error) {
    console.error('Error fetching VPS details:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch VPS details' 
      },
      { status: 500 }
    )
  }
}