import { NextRequest, NextResponse } from 'next/server'
import { checkAdminAuth, createAdminResponse, createAdminErrorResponse } from '@/lib/admin-auth'
import { DataWagonService } from '@/lib/datawagon-admin-service'
import db from '@/config/database'

const dataWagonService = new DataWagonService()

export async function GET(request: NextRequest) {
  try {
    const authResult = await checkAdminAuth(request)
    if (!authResult.success) {
      return createAdminErrorResponse(authResult.error || 'Admin authentication required', authResult.status || 401)
    }

    // Get all orders with user information
    const orders = await db('orders')
      .join('users', 'orders.user_id', 'users.id')
      .select(
        'orders.*',
        'users.email',
        'users.first_name',
        'users.last_name',
        'users.company',
        'users.status as user_status'
      )
      .orderBy('orders.created_at', 'desc')

    return createAdminResponse({
      orders,
      total: orders.length,
      pending: orders.filter(order => order.status === 'pending').length,
      processing: orders.filter(order => order.status === 'processing').length,
      completed: orders.filter(order => order.status === 'completed').length,
      cancelled: orders.filter(order => order.status === 'cancelled').length
    })

  } catch (error) {
    console.error('Admin Orders API Error:', error)
    return createAdminErrorResponse('Failed to fetch orders')
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await checkAdminAuth(request)
    if (!authResult.success) {
      return createAdminErrorResponse(authResult.error || 'Admin authentication required', authResult.status || 401)
    }

    const { orderId, action, ...actionData } = await request.json()

    if (!orderId || !action) {
      return createAdminErrorResponse('Order ID and action are required')
    }

    // Get order details
    const order = await db('orders')
      .join('users', 'orders.user_id', 'users.id')
      .select(
        'orders.*',
        'users.email',
        'users.first_name',
        'users.last_name'
      )
      .where('orders.id', orderId)
      .first()

    if (!order) {
      return createAdminErrorResponse('Order not found')
    }

    let result

    switch (action) {
      case 'approve':
        // Update order status to approved
        await db('orders')
          .where('id', orderId)
          .update({
            status: 'approved',
            approved_by: authResult.admin?.id || 1,
            approved_at: new Date(),
            approval_notes: actionData.notes || 'Order approved by admin'
          })

        // Create service record
        const orderItems = JSON.parse(order.order_items || '[]')
        const vpsItem = orderItems.find((item: any) => item.type === 'vps')
        
        if (vpsItem) {
          await db('services').insert({
            user_id: order.user_id,
            name: `${order.first_name}'s VPS`,
            type: 'vps',
            status: 'pending',
            plan: vpsItem.plan,
            price: order.total_amount,
            billing_cycle: vpsItem.billing_cycle,
            next_due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
            configuration: JSON.stringify({
              os: vpsItem.os,
              datacenter: vpsItem.datacenter,
              plan: vpsItem.plan
            })
          })
        }

        result = {
          success: true,
          message: 'Order approved successfully',
          orderId,
          action: 'approved'
        }
        break

      case 'reject':
        await db('orders')
          .where('id', orderId)
          .update({
            status: 'cancelled',
            cancelled_at: new Date(),
            cancellation_reason: actionData.reason || 'Order rejected by admin'
          })

        result = {
          success: true,
          message: 'Order rejected successfully',
          orderId,
          action: 'rejected'
        }
        break

      case 'activate':
        // This would trigger VPS provisioning via DataWagon API
        const serviceResponse = await dataWagonService.createVPS({
          userId: order.user_id,
          plan: vpsItem?.plan || 'basic',
          os: vpsItem?.os || 'ubuntu-22.04',
          datacenter: vpsItem?.datacenter || 'us-east-1'
        })

        if (serviceResponse.success) {
          // Update order and service status
          await db('orders')
            .where('id', orderId)
            .update({
              status: 'completed',
              completed_at: new Date()
            })

          await db('services')
            .where('user_id', order.user_id)
            .where('type', 'vps')
            .update({
              status: 'active',
              activated_at: new Date(),
              external_id: serviceResponse.data?.vpsId || 'DW-VPS-' + orderId
            })

          result = {
            success: true,
            message: 'VPS activated successfully',
            orderId,
            action: 'activated',
            vpsId: serviceResponse.data?.vpsId
          }
        } else {
          result = {
            success: false,
            error: serviceResponse.error || 'Failed to activate VPS'
          }
        }
        break

      default:
        return createAdminErrorResponse('Invalid action')
    }

    if (result.success) {
      return createAdminResponse(result)
    } else {
      return createAdminErrorResponse(result.error || 'Action failed')
    }

  } catch (error) {
    console.error('Admin Order Action API Error:', error)
    return createAdminErrorResponse('Failed to process order action')
  }
}
