import { NextRequest, NextResponse } from 'next/server'
import { checkUserAuth, createUserResponse, createUserErrorResponse } from '@/lib/user-auth'
import db from '@/config/database'

export async function GET(request: NextRequest) {
  try {
    const authResult = await checkUserAuth(request)
    if (!authResult.success) {
      return createUserErrorResponse(authResult.error || 'Authentication required', authResult.status || 401)
    }

    const userId = authResult.user?.id || 1 // Mock user ID

    // Get user's orders
    const orders = await db('orders')
      .where('user_id', userId)
      .orderBy('created_at', 'desc')

    return createUserResponse({
      orders,
      total: orders.length,
      pending: orders.filter(order => order.status === 'pending').length,
      completed: orders.filter(order => order.status === 'completed').length
    })

  } catch (error) {
    console.error('User Orders API Error:', error)
    return createUserErrorResponse('Failed to fetch orders')
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await checkUserAuth(request)
    if (!authResult.success) {
      return createUserErrorResponse(authResult.error || 'Authentication required', authResult.status || 401)
    }

    const userId = authResult.user?.id || 1 // Mock user ID
    const orderData = await request.json()

    const {
      planType,
      os,
      datacenter,
      billingCycle,
      totalAmount,
      orderItems
    } = orderData

    if (!planType || !os || !datacenter || !billingCycle || !totalAmount) {
      return createUserErrorResponse('Missing required order fields')
    }

    // Generate order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`

    // Create order
    const [orderId] = await db('orders').insert({
      user_id: userId,
      order_number: orderNumber,
      status: 'pending',
      subtotal: totalAmount,
      tax_amount: 0,
      total_amount: totalAmount,
      currency: 'USD',
      payment_status: 'pending',
      order_items: JSON.stringify(orderItems || [{
        type: 'vps',
        plan: planType,
        os: os,
        datacenter: datacenter,
        billing_cycle: billingCycle,
        amount: totalAmount
      }]),
      billing_address: JSON.stringify({
        // Mock billing address - in real app, get from user profile
        name: `${authResult.user?.first_name} ${authResult.user?.last_name}`,
        email: authResult.user?.email,
        address: '123 Main Street',
        city: 'New York',
        state: 'NY',
        country: 'USA',
        postal_code: '10001'
      })
    })

    return createUserResponse({
      orderId,
      orderNumber,
      status: 'pending',
      message: 'Order created successfully. Awaiting admin approval.',
      totalAmount
    })

  } catch (error) {
    console.error('Create Order API Error:', error)
    return createUserErrorResponse('Failed to create order')
  }
}
