import { NextRequest, NextResponse } from 'next/server'
import { vpsManagementSystem } from '@/lib/vps-management-system'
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

    const { action, data } = await request.json()

    switch (action) {
      case 'queue_action':
        const actionId = await vpsManagementSystem.queueVPSAction(
          data.vpsId, 
          data.action, 
          authResult.user?.id
        )
        
        return NextResponse.json({
          success: true,
          message: `${data.action} action queued for VPS ${data.vpsId}`,
          data: { actionId, status: 'pending' }
        })

      case 'bulk_action':
        const actionIds = await vpsManagementSystem.bulkAction(
          data.vpsIds, 
          data.action, 
          authResult.user?.id
        )
        
        return NextResponse.json({
          success: true,
          message: `${data.action} action queued for ${data.vpsIds.length} VPS instances`,
          data: { actionIds, count: data.vpsIds.length }
        })

      case 'create_backup':
        const backupId = await vpsManagementSystem.createBackup(data.vpsId, {
          backupType: data.backupType || 'full',
          retentionDays: data.retentionDays || 30,
          description: data.description
        }, authResult.user?.id)
        
        // Send notification about backup creation
        notificationSystem.createVPSAlertNotification({
          vpsId: data.vpsId,
          vpsName: data.vpsName || `VPS-${data.vpsId}`,
          alertType: 'cpu', // Generic notification type
          severity: 'low',
          message: `${data.backupType} backup initiated for VPS`,
          userId: data.userId,
          adminId: authResult.user?.id
        })
        
        return NextResponse.json({
          success: true,
          message: `${data.backupType} backup created for VPS ${data.vpsId}`,
          data: { backupId, status: 'creating' }
        })

      case 'create_snapshot':
        const snapshotId = await vpsManagementSystem.createSnapshot(
          data.vpsId, 
          data.name, 
          data.description
        )
        
        return NextResponse.json({
          success: true,
          message: `Snapshot "${data.name}" created for VPS ${data.vpsId}`,
          data: { snapshotId }
        })

      case 'restore_snapshot':
        const restoreResult = await vpsManagementSystem.restoreFromSnapshot(
          data.vpsId, 
          data.snapshotId
        )
        
        return NextResponse.json({
          success: restoreResult,
          message: restoreResult 
            ? `VPS ${data.vpsId} restored from snapshot`
            : `Failed to restore VPS ${data.vpsId}`,
          data: { snapshotId:<｜tool▁sep｜>snapshotId, success: restoreResult }
        })

      case 'configure_network':
        const networkResult = await vpsManagementSystem.configureNetwork(
          data.vpsId,
          data.networkConfig
        )
        
        return NextResponse.json({
          success: networkResult,
          message:networkResult 
            ? `Network configured for VPS ${data.vpsId}`
            : `Failed to configure network for VPS ${data.vpsId}`,
          data: { vpsId: data.vpsId, success: networkResult }
        })

      case 'initialize_vps':
        const initResult = await vpsManagementSystem.initializeVPS(data.vpsId, {
          os: data.os,
          hostname: data.hostname,
          sshKeys: data.sshKeys,
          initScript: data.initScript
        })
        
        return NextResponse.json({
          success: initResult,
          message: initResult
            ? `VPS ${data.vpsId} initialized successfully`
            : `Failed to initialize VPS ${data.vpsId}`,
          data: { vpsId: data.vpsId, success: initResult }
        })

      case 'cancel_action':
        const cancelResult = await vpsManagementSystem.cancelAction(data.actionId)
        
        return NextResponse.json({
          success: cancelResult,
          message: cancelResult
            ? `Action ${data.actionId} cancelled`
            : `Failed to cancel action ${data.actionId}`,
          data: { actionId: data.actionId, success: cancelResult }
        })

      default:
        return NextResponse.json({
          success: false,
          error: `Unknown action: ${action}`
        }, { status: 400 })
    }

  } catch (error) {
    console.error('Enhanced VPS Management API Error:', error)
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
    const vpsId = url.searchParams.get('vpsId')
    const actionId = url.searchParams.get('actionId')
    const type = url.searchParams.get('type')

    switch (type) {
      case 'action_history':
        if (!vpsId) {
          return NextResponse.json({
            success: false,
            error: 'VPS ID is required for action history'
          }, { status: 400 })
        }
        
        const history = vpsManagementSystem.getActionHistory(parseInt(vpsId))
        return NextResponse.json({
          success: true,
          data: { actions: history, count: history.length }
        })

      case 'action_status':
        if (!actionId) {
          return NextResponse.json({
            success: false,
            error: 'Action ID is required for action status'
          }, { status: 400 })
        }
        
        const actionStatus = vpsManagementSystem.getActionStatus(actionId)
        return NextResponse.json({
          success: true,
          data: { action: actionStatus }
        })

      case 'statistics':
        const stats = vpsManagementSystem.getStatistics()
        return NextResponse.json({
          success: true,
          data: { statistics: stats }
        })

      case 'system_status':
        const monitoringStatus = realTimeMonitoring.getMonitoringStatus()
        const vpsStats = vpsManagementSystem.getStatistics()
        
        return NextResponse.json({
          success: true,
          data: {
            system: {
              totalVPS: 0, // Would be fetched from database
              monitoredVPS: Object.keys(monitoringStatus).length,
              activeActions: vpsStats.pendingActions,
              completedActions: vpsStats.successfulActions,
              systemHealth: 'operational'
            },
            monitoring: monitoringStatus,
            actions: vpsStats
          }
        })

      default:
        return NextResponse.json({
          success: true,
          message: 'Enhanced VPS Management API endpoints',
          endpoints: {
            actions: [
              'queue_action',
              'bulk_action',
              'create_backup',
              'create_snapshot', 
              'restore_snapshot',
              'configure_network',
              'initialize_vps',
              'cancel_action'
            ],
            queries: [
              'action_history? vpsId=123',
              'action_status? actionId=action_123',
              'statistics',
              'system_status'
            ]
          }
        })
    }

  } catch (error) {
    console.error('Enhanced VPS Management GET Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}
