import { NextRequest, NextResponse } from 'next/server'

interface ApiCredentials {
  apiKey: string
  apiUrl: string
}

interface TestRequest {
  endpoint: string
  method: string
  credentials: ApiCredentials
}

export async function POST(request: NextRequest) {
  try {
    const body: TestRequest = await request.json()
    const { endpoint, method, credentials } = body

    // Validate required fields
    if (!endpoint || !method || !credentials.apiKey) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields: endpoint, method, or API key' 
        },
        { status: 400 }
      )
    }

    // Construct full URL
    const fullUrl = `${credentials.apiUrl}${endpoint}`

    // Prepare headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-API-Key': credentials.apiKey,
      'User-Agent': 'DataWagon-Test-Client/1.0'
    }

    // Make request to DataWagon API
    const response = await fetch(fullUrl, {
      method: method.toUpperCase(),
      headers,
      // Add timeout
      signal: AbortSignal.timeout(30000) // 30 seconds
    })

    // Get response data
    let responseData: any
    const contentType = response.headers.get('content-type')
    
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json()
    } else {
      responseData = await response.text()
    }

    // Return result
    if (response.ok) {
      return NextResponse.json({
        success: true,
        data: responseData,
        status: response.status,
        headers: Object.fromEntries(response.headers.entries())
      })
    } else {
      return NextResponse.json({
        success: false,
        error: responseData.error || responseData.message || `HTTP ${response.status}`,
        status: response.status,
        data: responseData
      })
    }

  } catch (error) {
    console.error('DataWagon API Test Error:', error)
    
    // Handle different types of errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Network error: Unable to connect to DataWagon API' 
        },
        { status: 502 }
      )
    }
    
    if (error instanceof Error && error.name === 'AbortError') {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Request timeout: API request took too long' 
        },
        { status: 408 }
      )
    }

    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Internal server error' 
      },
      { status: 500 }
    )
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}