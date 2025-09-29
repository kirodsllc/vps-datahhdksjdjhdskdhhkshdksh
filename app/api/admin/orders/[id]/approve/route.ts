import { NextRequest, NextResponse } from 'next/server'
import { checkAdminAuth } from '@/lib/admin-auth'
import db from '@/config/database'
import bcrypt from 'bcrypt'

// POST - Approve order and provision services
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth(request)
    if (!authResult.authorized) {
      return NextResponse.json({
        success: false,
        error: authResult.error || 'Unauthorized'
      }, { status: 401 })
    }

    const orderId = parseInt(params.id)
    const { approvalNotes } = await request.json()

    // Get order details
    const order = await db('orders')
      .where({ id: orderId })
      .first()

    if (!order) {
      return NextResponse.json({
        success: false,
        error: 'Order not found'
      }, { status: 404 })
    }

    if (order.status === 'completed') {
      return NextResponse.json({
        success: false,
        error: 'Order already completed'
      }, { status: 400 })
    }

    // Parse order items
    const orderItems = JSON.parse(order.order_items || '[]')

    // Begin transaction
    await db.transaction(async (trx) => {
      // Update order status
      await trx('orders')
        .where({ id: orderId })
        .update({
          status: 'processing',
          payment_status: 'paid',
          paid_at: new Date(),
          updated_at: new Date()
        })

      // Process each order item
      for (const item of orderItems) {
        if (item.type === 'vps') {
          // Create service record
          const nextDueDate = calculateNextDueDate(item.billingCycle)

          const [serviceId] = await trx('services').insert({
            user_id: order.user_id,
            name: item.hostname || `VPS-${Date.now()}`,
            type: 'vps',
            status: 'pending',
            plan: item.plan,
            price: item.basePrice,
            billing_cycle: item.billingCycle,
            next_due_date: nextDueDate,
            configuration: JSON.stringify({
              location: item.location,
              os: item.os,
              quantity: item.quantity,
              additionalOptions: item.additionalOptions
            }),
            created_at: new Date(),
            updated_at: new Date()
          })

          // Create VPS instance(s)
          for (let i = 0; i < (item.quantity || 1); i++) {
            const hostname = item.quantity > 1 
              ? `${item.hostname || 'vps'}-${i + 1}`
              : item.hostname || `vps-${Date.now()}`

            const mainIp = generateMockIP() // In production, get from DataWagon API
            const rootPassword = generateSecurePassword()
            const hashedPassword = await bcrypt.hash(rootPassword, 12)

            await trx('vps').insert({
              service_id: serviceId,
              hostname,
              main_ip: mainIp,
              additional_ips: item.additionalOptions?.additionalIPv4 
                ? JSON.stringify(generateAdditionalIPs(item.additionalOptions.additionalIPv4))
                : null,
              os: item.os,
              os_template: item.os,
              cpu_cores: item.plan === 'DW-16G' ? 4 : 2,
              ram_mb: item.plan === 'DW-16G' ? 8192 : 4096,
              disk_gb: item.plan === 'DW-16G' ? 160 : 80,
              bandwidth_gb: item.plan === 'DW-16G' ? 5120 : 2048,
              datacenter: item.location,
              power_status: 'online',
              root_password: hashedPassword,
              network_config: JSON.stringify({
                ipv6_enabled: item.additionalOptions?.ipv6Subnet || false,
                dedicated_cpu: item.additionalOptions?.dedicatedCPU || false
              }),
              created_at: new Date(),
              updated_at: new Date()
            })

            // Store plain password temporarily for email (in production, send securely)
            // This should be sent via email and not stored
          }

          // Activate service
          await trx('services')
            .where({ id: serviceId })
            .update({
              status: 'active',
              activated_at: new Date()
            })
        }
      }

      // Mark order as completed
      await trx('orders')
        .where({ id: orderId })
        .update({
          status: 'completed',
          completed_at: new Date(),
          notes: approvalNotes 
            ? `${order.notes || ''}\nAdmin Approval: ${approvalNotes}` 
            : order.notes
        })

      // Create invoice
      const invoiceNumber = `INV-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`
      const issueDate = new Date()
      const dueDate = new Date(issueDate)
      dueDate.setDate(dueDate.getDate() + 30) // 30 days to pay

      await trx('invoices').insert({
        user_id: order.user_id,
        order_id: orderId,
        invoice_number: invoiceNumber,
        status: 'paid',
        subtotal: order.subtotal,
        tax_amount: order.tax_amount,
        total_amount: order.total_amount,
        currency: order.currency,
        issue_date: issueDate,
        due_date: dueDate,
        paid_date: new Date(),
        line_items: order.order_items,
        billing_address: order.billing_address,
        payment_method: order.payment_method,
        payment_reference: order.payment_reference,
        created_at: new Date(),
        updated_at: new Date()
      })

      // Log admin action
      await trx('activity_logs').insert({
        user_id: authResult.user?.id,
        action: 'order_approved',
        details: `Admin approved order ${order.order_number}`,
        ip_address: request.headers.get('x-forwarded-for') || 'unknown',
        user_agent: request.headers.get('user-agent') || 'unknown',
        created_at: new Date()
      }).catch(() => {})
    })

    // Send activation email to customer
    // await sendServiceActivationEmail(order.user_id, order.order_number)

    return NextResponse.json({
      success: true,
      message: 'Order approved and services activated successfully',
      data: {
        orderId,
        orderNumber: order.order_number,
        status: 'completed'
      }
    })

  } catch (error) {
    console.error('Order Approval Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to approve order'
    }, { status: 500 })
  }
}

// Helper functions
function calculateNextDueDate(billingCycle: string): Date {
  const now = new Date()
  switch (billingCycle) {
    case 'monthly':
      return new Date(now.setMonth(now.getMonth() + 1))
    case 'quarterly':
      return new Date(now.setMonth(now.getMonth() + 3))
    case 'semi_annually':
      return new Date(now.setMonth(now.getMonth() + 6))
    case 'annually':
      return new Date(now.setFullYear(now.getFullYear() + 1))
    default:
      return new Date(now.setMonth(now.getMonth() + 1))
  }
}

function generateMockIP(): string {
  return `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`
}

function generateAdditionalIPs(count: number): string[] {
  const ips: string[] = []
  for (let i = 0; i < count; i++) {
    ips.push(generateMockIP())
  }
  return ips
}

function generateSecurePassword(): string {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
  let password = ''
  for (let i = 0; i < 16; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length))
  }
  return password
}