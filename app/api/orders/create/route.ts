import { NextRequest, NextResponse } from 'next/server'
import db from '@/config/database'
import bcrypt from 'bcrypt'

export async function POST(request: NextRequest) {
  try {
    const orderData = await request.json()

    const {
      firstName,
      lastName,
      email,
      phone,
      password,
      transactionId,
      receipt,
      plan,
      hostname,
      location,
      os,
      billingCycle,
      quantity,
      additionalIPv4,
      dedicatedCPU,
      ipv6Subnet,
      sshKeys,
      basePrice,
      totalPrice,
      couponCode
    } = orderData

    // Validate required fields
    if (!firstName || !lastName || !email || !password || !plan || !totalPrice) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields'
      }, { status: 400 })
    }

    // Check if user already exists
    let user = await db('users').where({ email }).first()

    if (!user) {
      // Create new user account
      const hashedPassword = await bcrypt.hash(password, 12)
      const apiKey = generateAPIKey()

      const [userId] = await db('users').insert({
        email,
        password: hashedPassword,
        first_name: firstName,
        last_name: lastName,
        phone,
        role: 'user',
        status: 'active',
        balance: 0.00,
        api_key: apiKey,
        created_at: new Date(),
        updated_at: new Date()
      })

      user = await db('users').where({ id: userId }).first()
    }

    // Generate unique order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`

    // Calculate tax and totals
    const subtotal = totalPrice
    const taxRate = 0.08 // 8% tax
    const taxAmount = subtotal * taxRate
    const totalAmount = subtotal + taxAmount

    // Create order items
    const orderItems = [{
      type: 'vps',
      plan,
      hostname,
      location,
      os,
      billingCycle,
      quantity,
      basePrice,
      additionalOptions: {
        additionalIPv4,
        dedicatedCPU,
        ipv6Subnet,
        sshKeys
      },
      amount: totalPrice
    }]

    // Create order in database
    const [orderId] = await db('orders').insert({
      user_id: user.id,
      order_number: orderNumber,
      status: 'pending',
      subtotal,
      tax_amount: taxAmount,
      total_amount: totalAmount,
      currency: 'USD',
      payment_status: 'pending',
      payment_method: 'easypaisa',
      payment_reference: transactionId || 'RECEIPT_UPLOAD',
      order_items: JSON.stringify(orderItems),
      billing_address: JSON.stringify({
        name: `${firstName} ${lastName}`,
        email,
        phone,
        country: 'Pakistan'
      }),
      notes: couponCode ? `Coupon code applied: ${couponCode}` : null,
      created_at: new Date(),
      updated_at: new Date()
    })

    // Store receipt information if uploaded
    if (receipt) {
      // In production, you would store the receipt file to cloud storage (S3, etc.)
      await db('order_receipts').insert({
        order_id: orderId,
        receipt_filename: receipt.name || 'receipt.jpg',
        receipt_data: receipt.data || null, // Store file path or URL in production
        uploaded_at: new Date()
      }).catch(() => {
        // Table might not exist yet, that's okay
        console.log('Receipt storage skipped - table not created yet')
      })
    }

    // Log activity
    await db('activity_logs').insert({
      user_id: user.id,
      action: 'order_placed',
      details: `Order ${orderNumber} placed for ${plan} VPS`,
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
      user_agent: request.headers.get('user-agent') || 'unknown',
      created_at: new Date()
    }).catch(() => {
      console.log('Activity logging skipped - table not created yet')
    })

    // Send order confirmation email (implement email service)
    // await sendOrderConfirmationEmail(user.email, orderNumber, orderItems, totalAmount)

    return NextResponse.json({
      success: true,
      message: 'Order placed successfully',
      data: {
        orderId,
        orderNumber,
        userId: user.id,
        email: user.email,
        status: 'pending',
        totalAmount,
        message: 'Your order has been received and is awaiting admin approval. You will receive an email once your VPS is activated.'
      }
    })

  } catch (error) {
    console.error('Order Creation Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to create order. Please try again.'
    }, { status: 500 })
  }
}

// Helper function to generate API key
function generateAPIKey(): string {
  return `vps_${Date.now()}_${Math.random().toString(36).substr(2, 32)}`
}