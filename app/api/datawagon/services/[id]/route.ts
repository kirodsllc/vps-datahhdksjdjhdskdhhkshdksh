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

    // Validate service ID
    const serviceId = validateVPSId(params.id)
    if (!serviceId) {
      return NextResponse.json(
        { success: false, error: 'Invalid service ID' },
        { status: 400 }
      )
    }

    // Get service details
    const result = await datawagonAPI.getService(serviceId)
    
    if (!result.success) {
      return NextResponse.json(result, { status: result.status || 500 })
    }

    return NextResponse.json({
      success: true,
      data: result.data
    })

  } catch (error) {
    console.error('Service API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}

export async function DELETE(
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

    // Validate service ID
    const serviceId = validateVPSId(params.id)
    if (!serviceId) {
      return NextResponse.json(
        { success: false, error: 'Invalid service ID' },
        { status: 400 }
      )
    }

    // Get cancellation reason from request body
    const body = await request.json().catch(() => ({}))
    const reason = body.reason || 'User requested cancellation'

    // Cancel service
    const result = await datawagonAPI.cancelService(serviceId, reason)
    
    if (!result.success) {
      return NextResponse.json(result, { status: result.status || 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Service cancellation requested successfully',
      data: result.data
    })

  } catch (error) {
    console.error('Service Cancellation API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}