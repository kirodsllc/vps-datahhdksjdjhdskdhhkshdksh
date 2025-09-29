import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/rate-limit'

const limiter = rateLimit({
  interval: 60 * 1000, // 60 seconds
  uniqueTokenPerInterval: 500, // Limit each IP to 500 requests per interval
})

export async function GET(request: NextRequest) {
  try {
    // Apply rate limiting
    await limiter.check(request, 10, 'CACHE_TOKEN') // 10 requests per minute
  } catch {
    return NextResponse.json(
      { success: false, error: 'Rate limit exceeded' },
      { status: 429 }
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

    // For now, return mock data since DataWagon API doesn't have a direct invoices endpoint
    // In a real implementation, you would need to check DataWagon's actual API documentation
    // for the correct endpoint to fetch billing/invoice information
    const mockInvoicesData = {
      success: true,
      data: {
        message: 'Billing invoices endpoint - DataWagon API integration needed',
        invoices: [],
        total_count: 0,
        page: 1,
        per_page: 50,
        total_amount: 0,
        currency: 'USD'
      }
    }

    return NextResponse.json(mockInvoicesData)
  } catch (error) {
    console.error('Billing invoices API error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch invoices' 
      },
      { status: 500 }
    )
  }
}