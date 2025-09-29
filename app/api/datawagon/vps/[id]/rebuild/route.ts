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

    // Get rebuild parameters from request body
    const body = await request.json().catch(() => ({}))
    const { osid, password } = body

    // Validate required parameters
    if (!osid || !password) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameters: osid and password' },
        { status: 400 }
      )
    }

    // Validate OS ID
    const osIdNumber = parseInt(osid)
    if (isNaN(osIdNumber) || osIdNumber <= 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid OS ID' },
        { status: 400 }
      )
    }

    // Validate password strength
    if (password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 8 characters long' },
        { status: 400 }
      )
    }

    // Rebuild VPS
    const result = await datawagonAPI.rebuildVPS(vpsId, osIdNumber, password)
    
    if (!result.success) {
      return NextResponse.json(result, { status: result.status || 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'VPS rebuild initiated successfully',
      data: result.data
    })

  } catch (error) {
    console.error('VPS Rebuild API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}