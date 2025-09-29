import { NextRequest, NextResponse } from 'next/server'
import { realTimeMonitoring } from '@/lib/real-time-monitoring'
import { notificationSystem } from '@/lib/notification-system'
import { checkAdminAuth } from '@/lib/admin-auth'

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

    const { action, vpsId, config } = await request.json()

    switch (action) {
      case 'start_monitoring':
        if (!vpsId) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID is required for monitoring'
          }, { status: 400 })
        }

        realTimeMonitoring.startMonitoring(vpsId)
        return NextResponse.json({
          success: true,
          message: `Monitoring started for VPS ${vpsId}`,
          data: { vpsId }
        })

      case 'stop_monitoring':
        if (!vpsId) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID is required to stop monitoring'
          }, { status: 400 })
        }

        realTimeMonitoring.stopMonitoring(vpsId)
        return NextResponse.json({
          success: true,
          message: `Monitoring stopped for VPS ${vpsId}`,
          data: { vpsId }
        })

      case 'update_thresholds':
        realTimeMonitoring.updateThresholds(config.thresholds)
        return NextResponse.json({
          success: true,
          message: 'Monitoring thresholds updated',
          data: { thresholds: config.thresholds }
        })

      case 'get_status':
        const monitoringStatus = realTimeMonitoring.getMonitoringStatus()
        return NextResponse.json({
          success: true,
          data: { monitoringStatus }
        })

      case 'test_notification':
        const testResult = await notificationSystem.testNotification(config.channelType)
        return NextResponse.json({
          success: testResult,
          message: testResult ? 'Test notification sent successfully' : 'Test notification failed',
          data: { channelType: config.channelType }
        })

      case 'configure_notification':
        notificationSystem.configureChannel(config.channelType, config.config)
        return NextResponse.json({
          success: true,
          message: `Notification channel ${config.channelType} configured`,
          data: { channelType: config.channelType }
        })

      case 'send_alert':
        const alertId = notificationSystem.createVPSAlertNotification({
          vpsId: config.vpsId,
          vpsName: config.vpsName,
          alertType: config.alertType,
          severity: config.severity,
          message: config.message,
          userId: config.userId,
          adminId: authResult.user?.id
        })
        
        return NextResponse.json({
          success: true,
          message: 'Alert notification sent',
          data: { alertId }
        })

      case 'send_billing_notification':
        const billingAlertId = notificationSystem.createBillingNotification({
          userId: config.userId,
          customerName: config.customerName,
          invoiceNumber: config.invoiceNumber,
          amount: config.amount,
          dueDate: config.dueDate,
          serviceDescriptions: config.serviceDescriptions
        })
        
        return NextResponse.json({
          success: true,
          message: 'Billing notification sent',
          data: { notificationId: billingAlertId }
        })

      case 'stop_all_monitoring':
        realTimeMonitoring.stopAllMonitoring()
        return NextResponse.json({
          success: true,
          message: 'All VPS monitoring stopped',
          data: {}
        })

      default:
        return NextResponse.json({
          success: false,
          error: `Unknown action: ${action}`
        }, { status: 400 })
    }

  } catch (error) {
    console.error('Enhanced Monitoring API Error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal server error'
    }, { status: 500 })
  }
}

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

    const url = new URL(request.url)
    const type = url.searchParams.get('type')

    switch (type) {
      case 'monitoring_status':
        return NextResponse.json({
          success: true,
          data: {
            monitoringStatus: realTimeMonitoring.getMonitoringStatus(),
            statistics: {
              vpsCount: Object.keys(realTimeMonitoring.getMonitoringStatus()).length,
              activeMonitoring: Object.values(realTimeMonitoring.getMonitoringStatus()).filter(s => s).length
            }
          }
        })

      case 'notification_stats':
        return NextResponse.json({
          success: true,
          data: {
            statistics: notificationSystem.getStatistics()
          }
        })

      case 'all_systems':
        return NextResponse.json({
          success: true,
          data: {
            monitoring: {
              status: realTimeMonitoring.getMonitoringStatus(),
              isActive: Object.keys(realTimeMonitoring.getMonitoringStatus()).length > 0
            },
            notifications: {
              statistics: notificationSystem.getStatistics(),
              isConfigured: notificationSystem.getStatistics().channelsEnabled > 0
            }
          }
        })

      default:
        return NextResponse.json({
          success: true,
          message: 'Enhanced monitoring system endpoints',
          endpoints: {
            actions: [
              'start_monitoring',
              'stop_monitoring', 
              'update_thresholds',
              'get_status',
              'test_notification',
              'configure_notification',
              'send_alert',
              'send_billing_notification',
              'stop_all_monitoring'
            ],
            queries: [
              'monitoring_status',
              'notification_stats',
              'all_systems'
            ]
          }
        })
    }

  } catch (error) {
    console.error('Enhanced Monitoring GET Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}
