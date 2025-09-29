import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/rate-limit'
import { DatawagonAPI } from '@/lib/datawagon-api'

const limiter = rateLimit({
  interval: 60 * 1000, // 60 seconds
  uniqueTokenPerInterval: 500, // Limit each IP to 500 requests per interval
})

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Apply rate limiting
    await limiter.check(request, 10, 'CACHE_TOKEN') // 10 requests per minute
  } catch {
    return NextResponse.json(
      { success: false, error: 'Rate limit exceeded' },
      { status: 429 }
    )
  }

  const { id } = params

  // Validate product ID
  if (!id || isNaN(Number(id))) {
    return NextResponse.json(
      { success: false, error: 'Invalid product ID' },
      { status: 400 }
    )
  }

  try {
    // Get API credentials from environment or request headers
    const apiKey = process.env.DATAWAGON_API_KEY || request.headers.get('x-api-key')
    
    if (!apiKey) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'API key not provided. Please set DATAWAGON_API_KEY environment variable or provide x-api-key header.' 
        },
        { status: 401 }
      )
    }

    // Initialize DataWagon API client
    const datawagonAPI = new DatawagonAPI(apiKey)
    
    // Make actual API call to DataWagon
    const result = await datawagonAPI.getProductsByGroup(id)
    
    if (result.success) {
      return NextResponse.json({
        success: true,
        data: result.data
      })
    } else {
      return NextResponse.json(
        { 
          success: false, 
          error: result.error || 'Failed to fetch products data',
          status: result.status
        },
        { status: result.status || 500 }
      )
    }

  } catch (error) {
    console.error('Billing products API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch products' 
      },
      { status: 500 }
    )
  }
}