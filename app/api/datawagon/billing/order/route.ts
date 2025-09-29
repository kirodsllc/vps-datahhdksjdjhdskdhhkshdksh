import { NextRequest, NextResponse } from 'next/server'
import { datawagonAPI, checkRateLimit, getClientIdentifier, ServiceOrder } from '@/lib/datawagon-api'

export async function POST(request: NextRequest) {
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

    // Get order data from request body
    const body = await request.json().catch(() => ({}))
    
    // Validate required fields
    const requiredFields = ['paymentmethod', 'pid', 'billingcycle', 'configoptions', 'customfields', 'domain', 'rootpw']
    const missingFields = requiredFields.filter(field => !body[field])
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Missing required fields: ${missingFields.join(', ')}` 
        },
        { status: 400 }
      )
    }

    // Validate arrays have matching lengths
    if (body.pid.length !== body.billingcycle.length || 
        body.pid.length !== body.configoptions.length || 
        body.pid.length !== body.customfields.length) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Array lengths must match for pid, billingcycle, configoptions, and customfields' 
        },
        { status: 400 }
      )
    }

    // Validate billing cycles
    const validBillingCycles = ['monthly', 'quarterly', 'semiannually', 'annually', 'biennially', 'triennially']
    const invalidCycles = body.billingcycle.filter((cycle: string) => !validBillingCycles.includes(cycle))
    
    if (invalidCycles.length > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Invalid billing cycles: ${invalidCycles.join(', ')}. Valid options: ${validBillingCycles.join(', ')}` 
        },
        { status: 400 }
      )
    }

    // Validate password strength
    if (body.rootpw.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Root password must be at least 8 characters long' },
        { status: 400 }
      )
    }

    // Validate domain format (basic validation)
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
    if (body.domain && !domainRegex.test(body.domain)) {
      return NextResponse.json(
        { success: false, error: 'Invalid domain format' },
        { status: 400 }
      )
    }

    // Create order object
    const orderData: ServiceOrder = {
      paymentmethod: body.paymentmethod,
      pid: body.pid,
      billingcycle: body.billingcycle,
      configoptions: body.configoptions,
      customfields: body.customfields,
      domain: body.domain,
      rootpw: body.rootpw
    }

    // Create order
    const result = await datawagonAPI.createOrder(orderData)
    
    if (!result.success) {
      return NextResponse.json(result, { status: result.status || 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Order created successfully',
      data: result.data
    })

  } catch (error) {
    console.error('Billing Order API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}