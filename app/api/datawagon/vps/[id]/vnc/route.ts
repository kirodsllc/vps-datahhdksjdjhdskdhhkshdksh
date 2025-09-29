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

    // Get VNC connection details
    const result = await datawagonAPI.getVPSVNC(vpsId)
    
    if (!result.success) {
      return NextResponse.json(result, { status: result.status || 500 })
    }

    // Generate VNC URL
    const vncData = result.data
    const vncUrl = `https://vnc.datawagon.com/viewer.html?host=vnc.datawagon.com&port=8445&autoconnect=true&path=websockify%3Ftoken%3D${encodeURIComponent(vncData.token)}&password=${encodeURIComponent(vncData.pass)}&resize=scale`

    return NextResponse.json({
      success: true,
      data: {
        vpsId,
        vnc: {
          ip: vncData.ip,
          port: vncData.port,
          password: vncData.pass,
          token: vncData.token,
          url: vncUrl
        },
        warning: 'VNC connection details are only valid for approximately 5 seconds. Connect immediately or request new details.',
        expiresAt: new Date(Date.now() + 5000).toISOString() // 5 seconds from now
      }
    })

  } catch (error) {
    console.error('VPS VNC API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}