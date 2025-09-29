import { NextRequest, NextResponse } from 'next/server';
import db from '@/config/database';

export async function GET(request: NextRequest) {
  try {
    const vps = await db('vps')
      .leftJoin('services', 'vps.service_id', 'services.id')
      .leftJoin('users', 'services.user_id', 'users.id')
      .select(
        'vps.*',
        'users.id as user_id',
        'users.first_name',
        'users.last_name',
        'users.email',
        'services.plan',
        'services.price'
      )
      .orderBy('vps.created_at', 'desc');

    return NextResponse.json({
      success: true,
      data: {
        vps: vps.map(vps => ({
          id: vps.id,
          hostname: vps.hostname,
          main_ip: vps.main_ip,
          os: vps.os,
          cpu_cores: vps.cpu_cores,
          ram_mb: vps.ram_mb,
          disk_gb: vps.disk_gb,
          power_status: vps.power_status,
          datacenter: vps.datacenter,
          created_at: vps.created_at,
          user: {
            id: vps.user_id,
            name: `${vps.first_name} ${vps.last_name}`,
            email: vps.email
          },
          plan: vps.plan,
          monthly_cost: parseFloat(vps.price || '0')
        }))
      }
    });
  } catch (error) {
    console.error('Error fetching VPS:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch VPS'
    }, { status: 500 });
  }
}