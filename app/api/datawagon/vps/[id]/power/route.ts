import { NextRequest, NextResponse } from 'next/server'
import { datawagonAPI, checkRateLimit, getClientIdentifier, validateVPSId } from '@/lib/datawagon-api'

export async function POST(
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

    // Get power action from request body
    const body = await request.json().catch(() => ({}))
    const { action } = body

    if (!action || !['start', 'stop', 'restart'].includes(action)) {
      return NextResponse.json(
        { success: false, error: 'Invalid power action. Must be: start, stop, or restart' },
        { status: 400 }
      )
    }

    let result
    switch (action) {
      case 'start':
        result = await datawagonAPI.startVPS(vpsId)
        break
      case 'stop':
        result = await datawagonAPI.stopVPS(vpsId)
        break
      case 'restart':
        result = await datawagonAPI.restartVPS(vpsId)
        break
      default:
        return NextResponse.json(
          { success: false, error: 'Invalid power action' },
          { status: 400 }
        )
    }
    
    if (!result.success) {
      return NextResponse.json(result, { status: result.status || 500 })
    }

    return NextResponse.json({
      success: true,
      message: `VPS ${action} command executed successfully`,
      data: result.data
    })

  } catch (error) {
    console.error('VPS Power API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}