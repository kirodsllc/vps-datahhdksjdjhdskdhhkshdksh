import { NextRequest, NextResponse } from 'next/server'
import { datawagonAPI, checkRateLimit, getClientIdentifier, validateVPSId, validateTimeframe } from '@/lib/datawagon-api'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; timeframe: string } }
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

    // Validate timeframe
    const timeframe = validateTimeframe(params.timeframe)
    if (!timeframe) {
      return NextResponse.json(
        { success: false, error: 'Invalid timeframe. Must be: hour, day, week, month, or year' },
        { status: 400 }
      )
    }

    // Get VPS statistics
    const result = await datawagonAPI.getVPSStats(vpsId, timeframe)
    
    if (!result.success) {
      return NextResponse.json(result, { status: result.status || 500 })
    }

    // Process and format statistics data
    const stats = result.data || []
    const processedStats = stats.map((stat: any) => ({
      timestamp: stat.time,
      date: new Date(stat.time * 1000).toISOString(),
      cpu: {
        usage: Math.round(stat.cpu * 100 * 100) / 100, // Convert to percentage with 2 decimal places
        cores: stat.maxcpu || 0
      },
      memory: {
        used: Math.round(stat.mem / (1024 * 1024)), // Convert to MB
        total: Math.round(stat.maxmem / (1024 * 1024)), // Convert to MB
        percentage: Math.round((stat.mem / stat.maxmem) * 100 * 100) / 100
      },
      disk: {
        used: Math.round(stat.disk / (1024 * 1024 * 1024)), // Convert to GB
        total: Math.round(stat.maxdisk / (1024 * 1024 * 1024)), // Convert to GB
        percentage: stat.maxdisk > 0 ? Math.round((stat.disk / stat.maxdisk) * 100 * 100) / 100 : 0
      },
      network: {
        inbound: Math.round(stat.netin * 100) / 100, // bytes/s
        outbound: Math.round(stat.netout * 100) / 100, // bytes/s
        diskRead: Math.round(stat.diskread * 100) / 100, // bytes/s
        diskWrite: Math.round(stat.diskwrite * 100) / 100 // bytes/s
      }
    }))

    return NextResponse.json({
      success: true,
      data: {
        vpsId,
        timeframe,
        dataPoints: processedStats.length,
        statistics: processedStats
      }
    })

  } catch (error) {
    console.error('VPS Stats API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error' 
      },
      { status: 500 }
    )
  }
}