import { NextRequest, NextResponse } from 'next/server';
import db from '@/config/database';

export async function GET(request: NextRequest) {
  try {
    const logs = await db('api_logs')
      .select('id', 'ip_address', 'method', 'endpoint', 'response_status', 'response_time_ms', 'created_at')
      .orderBy('created_at', 'desc')
      .limit(1000);

    return NextResponse.json({
      success: true,
      data: {
        logs: logs.map(log => ({
          id: log.id,
          ip_address: log.ip_address,
          method: log.method,
          endpoint: log.endpoint,
          response_status: log.response_status,
          response_time_ms: log.response_time_ms,
          created_at: log.created_at
        }))
      }
    });
  } catch (error) {
    console.error('Error fetching API logs:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch API logs'
    }, { status: 500 });
  }
}

