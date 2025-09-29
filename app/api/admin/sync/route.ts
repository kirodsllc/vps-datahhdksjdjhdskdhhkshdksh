import { NextRequest, NextResponse } from 'next/server';
import { dataWagonSync } from '@/lib/datawagon-sync';

export async function POST(request: NextRequest) {
  try {
    // Get the sync type from request body
    const body = await request.json();
    const { syncType = 'all' } = body;

    console.log(`Starting DataWagon sync: ${syncType}`);

    let result;
    switch (syncType) {
      case 'users':
        result = await dataWagonSync.syncUsers();
        break;
      case 'services':
        result = await dataWagonSync.syncServices();
        break;
      case 'vps':
        result = await dataWagonSync.syncVPS();
        break;
      case 'invoices':
        result = await dataWagonSync.syncInvoices();
        break;
      case 'all':
      default:
        result = await dataWagonSync.syncAll();
        break;
    }

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: `DataWagon ${syncType} sync completed successfully`,
        data: result
      });
    } else {
      return NextResponse.json({
        success: false,
        error: result.error || 'Sync failed',
        data: result
      }, { status: 500 });
    }

  } catch (error) {
    console.error('Sync API Error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get sync status or trigger a quick sync
    const url = new URL(request.url);
    const action = url.searchParams.get('action');

    if (action === 'status') {
      // Return sync status information
      return NextResponse.json({
        success: true,
        message: 'DataWagon sync service is available',
        endpoints: {
          syncAll: 'POST /api/admin/sync with { "syncType": "all" }',
          syncUsers: 'POST /api/admin/sync with { "syncType": "users" }',
          syncServices: 'POST /api/admin/sync with { "syncType": "services" }',
          syncVPS: 'POST /api/admin/sync with { "syncType": "vps" }',
          syncInvoices: 'POST /api/admin/sync with { "syncType": "invoices" }'
        }
      });
    }

    // Default: trigger full sync
    const result = await dataWagonSync.syncAll();
    
    return NextResponse.json({
      success: result.success,
      message: 'Full DataWagon sync completed',
      data: result
    });

  } catch (error) {
    console.error('Sync Status API Error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 });
  }
}