import { NextRequest, NextResponse } from 'next/server'
import { DatawagonAPI } from '@/lib/datawagon-api'

export async function GET(request: NextRequest) {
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
    
    // Make actual API call to DataWagon - get services and filter for VPS
    const result = await datawagonAPI.getServices()
    
    if (result.success) {
      // Filter for VPS services from the services response
      const vpsServices = result.data?.products?.product?.filter((service: any) => 
        service.type === 'vps' || service.name?.toLowerCase().includes('vps')
      ) || []
      
      return NextResponse.json({
        success: true,
        data: {
          vps: vpsServices
        }
      })
    } else {
      return NextResponse.json(
        { 
          success: false, 
          error: result.error || 'Failed to fetch VPS data',
          status: result.status
        },
        { status: result.status || 500 }
      )
    }

  } catch (error) {
    console.error('VPS API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Internal server error' 
      },
      { status: 500 }
    )
  }
}