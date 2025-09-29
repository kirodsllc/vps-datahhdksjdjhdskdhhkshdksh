import { NextRequest } from 'next/server'
import { DatawagonAPI } from '@/lib/datawagon-api'

export async function GET(request: NextRequest) {
  try {
    console.log('🌐 DataWagon API: Fetching services...')
    
    const datawagonAPI = new DatawagonAPI()
    const response = await datawagonAPI.getServices()
    
    console.log('📋 DataWagon API response:', response)
    
    if (response.success) {
      console.log(`✅ Successfully fetched ${response.data?.products?.product?.length || 0} services from DataWagon`)
      return Response.json({
        success: true,
        data: response.data,
        message: `Fetched ${response.data?.products?.product?.length || 0} services from DataWagon API`
      })
    } else {
      console.error('❌ DataWagon API error:', response.error)
      return Response.json({
        success: false,
        error: response.error || 'Failed to fetch services from DataWagon API'
      }, 500)
    }
    
  } catch (error) {
    console.error('❌ DataWagon API error:', error)
    return Response.json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    }, 500)
  }
}