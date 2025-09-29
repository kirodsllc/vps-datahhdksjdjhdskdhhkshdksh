import { NextRequest, NextResponse } from 'next/server'
import db from '@/config/database'

export async function GET(request: NextRequest) {
  try {
    // Get all VPS with user and service information
    const vpsData = await db('vps as v')
      .leftJoin('services as s', 'v.service_id', 's.id')
      .leftJoin('users as u', 's.user_id', 'u.id')
      .select(
        'v.id',
        'v.hostname',
        'v.main_ip',
        'v.os',
        'v.cpu_cores',
        'v.ram_mb',
        'v.disk_gb',
        'v.datacenter',
        'v.power_status',
        'v.created_at',
        's.name as service_name',
        's.plan',
        's.price',
        's.status as service_status',
        'u.id as user_id',
        'u.email as user_email',
        'u.first_name',
        'u.last_name'
      )
      .orderBy('v.created_at', 'desc')

    // Transform data for admin panel
    const transformedVPS = vpsData.map(vps => ({
      id: vps.id,
      hostname: vps.hostname,
      main_ip: vps.main_ip,
      os: vps.os,
      cpu_cores: vps.cpu_cores,
      ram_mb: vps.ram_mb,
      disk_gb: vps.disk_gb,
      datacenter: vps.datacenter,
      power_status: vps.power_status,
      status: vps.power_status, // For compatibility
      service_name: vps.service_name,
      plan: vps.plan,
      price: parseFloat(vps.price || '0'),
      service_status: vps.service_status,
      user_id: vps.user_id,
      user_email: vps.user_email,
      user_name: `${vps.first_name} ${vps.last_name}`,
      created_at: vps.created_at,
      // Add mock metrics for display
      cpu_usage: Math.floor(Math.random() * 100),
      ram_usage: Math.floor(Math.random() * 100),
      disk_usage: Math.floor(Math.random() * 100)
    }))

    return NextResponse.json({
      success: true,
      data: {
        vps: transformedVPS,
        total: transformedVPS.length,
        online: transformedVPS.filter(v => v.power_status === 'online').length,
        offline: transformedVPS.filter(v => v.power_status === 'offline').length
      }
    })

  } catch (error) {
    console.error('Admin VPS API Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch VPS data'
    }, { status: 500 })
  }
}
