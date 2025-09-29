import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import db from '@/config/database'

// Helper function to verify JWT token
function verifyToken(token: string) {
  try {
    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
      throw new Error('JWT_SECRET not configured')
    }
    return jwt.verify(token, jwtSecret) as { userId: number; email: string; role: string }
  } catch (error) {
    return null
  }
}

// Helper function to get user from request
async function getUserFromRequest(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const cookieToken = request.cookies.get('auth-token')?.value
  
  const token = authHeader?.replace('Bearer ', '') || cookieToken
  
  if (!token) {
    return null
  }
  
  const decoded = verifyToken(token)
  if (!decoded) {
    return null
  }
  
  return decoded
}

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required'
      }, { status: 401 })
    }

    // Get user's VPS services through services table
    const vpsServices = await db('services as s')
      .leftJoin('vps as v', 's.id', 'v.service_id')
      .select(
        'v.id',
        'v.hostname',
        'v.main_ip',
        'v.os',
        'v.cpu_cores',
        'v.ram_mb',
        'v.disk_gb',
        'v.datacenter',
        'v.power_status as status',
        's.plan as plan_type',
        's.price as monthly_cost',
        'v.created_at',
        's.activated_at'
      )
      .where('s.user_id', user.userId)
      .where('s.type', 'vps')
      .where('s.status', 'active')
      .orderBy('v.created_at', 'desc')

    // Log user action
    await db('activity_logs').insert({
      user_id: user.userId,
      action: 'vps_list_viewed',
      details: `User viewed VPS list (${vpsServices.length} services)`,
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
      user_agent: request.headers.get('user-agent') || 'unknown',
      created_at: new Date()
    })

    return NextResponse.json({
      success: true,
      data: {
        vps: vpsServices.map(vps => ({
          id: vps.id,
          hostname: vps.hostname,
          mainIp: vps.main_ip,
          os: vps.os,
          cpuCores: vps.cpu_cores,
          ramMb: vps.ram_mb,
          diskGb: vps.disk_gb,
          datacenter: vps.datacenter,
          status: vps.status,
          planType: vps.plan_type,
          monthlyCost: parseFloat(vps.monthly_cost || '0'),
          createdAt: vps.created_at,
          activatedAt: vps.activated_at,
          metrics: {
            cpuUsage: vps.cpu_usage || 0,
            ramUsage: vps.ram_usage || 0,
            diskUsage: vps.disk_usage || 0,
            lastUpdated: vps.last_updated
          }
        })),
        total: vpsServices.length,
        active: vpsServices.filter(vps => vps.status === 'active').length
      }
    })

  } catch (error) {
    console.error('User VPS API Error:', error)
    
    // Log system error
    try {
      await db('activity_logs').insert({
        action: 'vps_list_error',
        details: `System error in user VPS list: ${error instanceof Error ? error.message : 'Unknown error'}`,
        ip_address: request.headers.get('x-forwarded-for') || 'unknown',
        user_agent: request.headers.get('user-agent') || 'unknown',
        created_at: new Date()
      })
    } catch (logError) {
      console.error('Failed to log error:', logError)
    }

    return NextResponse.json({
      success: false,
      error: 'Failed to fetch VPS services'
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const user = await getUserFromRequest(request)
    if (!user) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required'
      }, { status: 401 })
    }

    const { action, vpsId, ...actionData } = await request.json()

    if (!action || !vpsId) {
      return NextResponse.json({
        success: false,
        error: 'Action and VPS ID are required'
      }, { status: 400 })
    }

    // Verify user owns the VPS through services table
    const vps = await db('vps as v')
      .leftJoin('services as s', 'v.service_id', 's.id')
      .where('v.id', vpsId)
      .where('s.user_id', user.userId)
      .where('s.type', 'vps')
      .where('s.status', 'active')
      .first()

    if (!vps) {
      return NextResponse.json({
        success: false,
        error: 'VPS not found or access denied'
      }, { status: 404 })
    }

    let result: { success: boolean; error?: string } = { success: false, error: 'Unknown action' }
    let actionDetails = ''

    switch (action) {
      case 'start':
        // In a real implementation, this would call DataWagon API
        await db('vps').where('id', vpsId).update({ 
          power_status: 'running',
          updated_at: new Date()
        })
        result = { success: true }
        actionDetails = 'VPS started'
        break

      case 'stop':
        await db('vps').where('id', vpsId).update({ 
          power_status: 'stopped',
          updated_at: new Date()
        })
        result = { success: true }
        actionDetails = 'VPS stopped'
        break

      case 'restart':
        await db('vps').where('id', vpsId).update({ 
          power_status: 'restarting',
          updated_at: new Date()
        })
        // Simulate restart completion
        setTimeout(async () => {
          await db('vps').where('id', vpsId).update({ 
            power_status: 'running',
            updated_at: new Date()
          })
        }, 5000)
        result = { success: true }
        actionDetails = 'VPS restart initiated'
        break

      case 'changePassword':
        if (!actionData.newPassword) {
          return NextResponse.json({
            success: false,
            error: 'New password is required'
          }, { status: 400 })
        }
        
        // Hash password and update
        const bcrypt = require('bcrypt')
        const hashedPassword = await bcrypt.hash(actionData.newPassword, 12)
        
        await db('vps').where('id', vpsId).update({ 
          root_password: hashedPassword,
          password_changed_at: new Date(),
          updated_at: new Date()
        })
        
        result = { success: true }
        actionDetails = 'VPS password changed'
        break

      default:
        return NextResponse.json({
          success: false,
          error: 'Invalid action'
        }, { status: 400 })
    }

    // Log user action
    await db('activity_logs').insert({
      user_id: user.userId,
      action: `vps_${action}`,
      target_vps_id: vpsId,
      details: actionDetails,
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
      user_agent: request.headers.get('user-agent') || 'unknown',
      created_at: new Date()
    })

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: `VPS ${action} successful`,
        data: {
          action,
          vpsId,
          timestamp: new Date().toISOString()
        }
      })
    } else {
      return NextResponse.json({
        success: false,
        error: result.error || `Failed to ${action} VPS`
      }, { status: 500 })
    }

  } catch (error) {
    console.error('User VPS Action API Error:', error)
    
    // Log system error
    try {
      await db('activity_logs').insert({
        action: 'vps_action_error',
        details: `System error in VPS action: ${error instanceof Error ? error.message : 'Unknown error'}`,
        ip_address: request.headers.get('x-forwarded-for') || 'unknown',
        user_agent: request.headers.get('user-agent') || 'unknown',
        created_at: new Date()
      })
    } catch (logError) {
      console.error('Failed to log error:', logError)
    }

    return NextResponse.json({
      success: false,
      error: 'Failed to perform VPS action'
    }, { status: 500 })
  }
}
