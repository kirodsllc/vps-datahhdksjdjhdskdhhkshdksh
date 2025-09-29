import { NextRequest, NextResponse } from 'next/server'
import { datawagonAPI, checkRateLimit, getClientIdentifier, validateVPSId } from '@/lib/datawagon-api'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request)
    const rateLimit = checkRateLimit(clientId)
    
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Rate limit exceeded. Please try again later.',
          resetTime: rateLimit.resetTime 
        },
        { status: 429 }
      )
    }

    // Validate VPS ID
    const vpsId = validateVPSId(params.id)
    if (!vpsId) {
      return NextResponse.json(
        { success: false, error: 'Invalid VPS ID' },
        { status: 400 }
      )
    }

    // Get VPS details
    const result = await datawagonAPI.getVPS(vpsId)
    
    if (!result.success) {
      return NextResponse.json(result, { status: result.status || 500 })
    }

    return NextResponse.json({
      success: true,
      data: result.data
    })

  } catch (error) {
    console.error('VPS API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}