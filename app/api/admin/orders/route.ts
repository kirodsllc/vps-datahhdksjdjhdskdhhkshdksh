import { NextRequest, NextResponse } from 'next/server'
import { checkAdminAuth } from '@/lib/admin-auth'
import db from '@/config/database'

// GET - List all orders
export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth(request)
    if (!authResult.authorized) {
      return NextResponse.json({
        success: false,
        error: authResult.error || 'Unauthorized'
      }, { status: 401 })
    }

    // Get query parameters for filtering
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const paymentStatus = searchParams.get('paymentStatus')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Build query
    let query = db('orders as o')
      .leftJoin('users as u', 'o.user_id', 'u.id')
      .select(
        'o.*',
        'u.email as user_email',
        'u.first_name',
        'u.last_name',
        'u.phone'
      )
      .orderBy('o.created_at', 'desc')
      .limit(limit)
      .offset(offset)

    // Apply filters
    if (status) {
      query = query.where('o.status', status)
    }
    if (paymentStatus) {
      query = query.where('o.payment_status', paymentStatus)
    }

    const orders = await query

    // Get total count
    const totalQuery = db('orders')
    if (status) totalQuery.where('status', status)
    if (paymentStatus) totalQuery.where('payment_status', paymentStatus)
    const [{ total }] = await totalQuery.count('* as total')

    // Format orders
    const formattedOrders = orders.map(order => ({
      ...order,
      order_items: JSON.parse(order.order_items || '[]'),
      billing_address: JSON.parse(order.billing_address || '{}')
    }))

    return NextResponse.json({
      success: true,
      data: {
        orders: formattedOrders,
        total,
        limit,
        offset
      }
    })

  } catch (error) {
    console.error('Admin Orders API Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch orders'
    }, { status: 500 })
  }
}

// POST - Create manual order (admin only)
export async function POST(request: NextRequest) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth(request)
    if (!authResult.authorized) {
      return NextResponse.json({
        success: false,
        error: authResult.error || 'Unauthorized'
      }, { status: 401 })
    }

    const orderData = await request.json()

    const {
      userId,
      orderItems,
      subtotal,
      taxAmount,
      totalAmount,
      paymentMethod,
      notes
    } = orderData

    if (!userId || !orderItems || !totalAmount) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields'
      }, { status: 400 })
    }

    // Generate order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`

    // Create order
    const [orderId] = await db('orders').insert({
      user_id: userId,
      order_number: orderNumber,
      status: 'pending',
      subtotal: subtotal || totalAmount,
      tax_amount: taxAmount || 0,
      total_amount: totalAmount,
      currency: 'USD',
      payment_status: 'pending',
      payment_method: paymentMethod || 'manual',
      order_items: JSON.stringify(orderItems),
      notes,
      created_at: new Date(),
      updated_at: new Date()
    })

    // Log admin action
    await db('activity_logs').insert({
      user_id: authResult.user?.id,
      action: 'admin_order_created',
      details: `Admin created order ${orderNumber} for user ${userId}`,
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
      user_agent: request.headers.get('user-agent') || 'unknown',
      created_at: new Date()
    }).catch(() => {})

    return NextResponse.json({
      success: true,
      message: 'Order created successfully',
      data: {
        orderId,
        orderNumber,
        status: 'pending'
      }
    })

  } catch (error) {
    console.error('Admin Create Order Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to create order'
    }, { status: 500 })
  }
}