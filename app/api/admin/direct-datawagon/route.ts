import { NextRequest, NextResponse } from 'next/server';

interface DataWagonResponse {
  result: string;
  [key: string]: any;
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const endpoint = url.searchParams.get('endpoint') || 'getclients';
    
    const apiUrl = process.env.DATAWAGON_API_URL || 'https://beta.api.datawagon.com/api';
    const apiKey = process.env.DATAWAGON_API_KEY || '';

    if (!apiKey) {
      return NextResponse.json({
        success: false,
        error: 'DataWagon API key not configured'
      }, { status: 500 });
    }

    // Build API request URL
    const requestUrl = new URL(apiUrl);
    const searchParams = new URLSearchParams({
      identifier: apiKey,
      secret: apiKey,
      action: endpoint,
      responsetype: 'json'
    });

    const response = await fetch(`${requestUrl}?${searchParams}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'DataWagon-Admin-Panel/1.0'
      }
    });

    if (!response.ok) {
      throw new Error(`DataWagon API call failed: ${response.status} ${response.statusText}`);
    }

    const data: DataWagonResponse = await response.json();

    if (data.result !== 'success') {
      return NextResponse.json({
        success: false,
        error: data.message || 'DataWagon API returned error',
        data: data
      }, { status: 400 });
    }

    // Transform data based on endpoint
    let transformedData;
    switch (endpoint) {
      case 'getclients':
        transformedData = {
          users: Array.isArray(data.clients?.client) ? data.clients.client : (data.clients?.client ? [data.clients.client] : [])
        };
        break;
      
      case 'getclientsproducts':
        transformedData = {
          services: Array.isArray(data.products?.product) ? data.products.product : (data.products?.product ? [data.products.product] : [])
        };
        break;
      
      case 'listvps':
        transformedData = {
          vps: Array.isArray(data.vps) ? data.vps : (data.vps ? [data.vps] : [])
        };
        break;
      
      case 'getinvoices':
        transformedData = {
          invoices: Array.isArray(data.invoices?.invoice) ? data.invoices.invoice : (data.invoices?.invoice ? [data.invoices.invoice] : [])
        };
        break;
      
      default:
        transformedData = data;
    }

    return NextResponse.json({
      success: true,
      data: transformedData,
      raw: data
    });

  } catch (error) {
    console.error('Direct DataWagon API Error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { endpoint, params = {} } = body;
    
    const apiUrl = process.env.DATAWAGON_API_URL || 'https://beta.api.datawagon.com/api';
    const apiKey = process.env.DATAWAGON_API_KEY || '';

    if (!apiKey) {
      return NextResponse.json({
        success: false,
        error: 'DataWagon API key not configured'
      }, { status: 500 });
    }

    // Build API request URL
    const requestUrl = new URL(apiUrl);
    const searchParams = new URLSearchParams({
      identifier: apiKey,
      secret: apiKey,
      action: endpoint,
      responsetype: 'json',
      ...params
    });

    const response = await fetch(`${requestUrl}?${searchParams}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'DataWagon-Admin-Panel/1.0'
      }
    });

    if (!response.ok) {
      throw new Error(`DataWagon API call failed: ${response.status} ${response.statusText}`);
    }

    const data: DataWagonResponse = await response.json();

    return NextResponse.json({
      success: data.result === 'success',
      data: data,
      error: data.result !== 'success' ? data.message : undefined
    });

  } catch (error) {
    console.error('Direct DataWagon API Error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 });
  }
}