import { NextRequest, NextResponse } from 'next/server'
import db from '@/config/database'

export async function GET(request: NextRequest) {
  try {
    // Get comprehensive stats from database
    const [
      userStats,
      serviceStats,
      vpsStats,
      invoiceStats,
      revenueStats
    ] = await Promise.all([
      // User statistics
      db('users')
        .select(
          db.raw('COUNT(*) as total'),
          db.raw('SUM(CASE WHEN status = "active" THEN 1 ELSE 0 END) as active'),
          db.raw('SUM(CASE WHEN role = "admin" THEN 1 ELSE 0 END) as admins'),
          db.raw('SUM(CASE WHEN role = "user" THEN 1 ELSE 0 END) as users')
        )
        .first(),
      
      // Service statistics
      db('services')
        .select(
          db.raw('COUNT(*) as total'),
          db.raw('SUM(CASE WHEN status = "active" THEN 1 ELSE 0 END) as active'),
          db.raw('SUM(CASE WHEN status = "suspended" THEN 1 ELSE 0 END) as suspended'),
          db.raw('SUM(CASE WHEN type = "vps" THEN 1 ELSE 0 END) as vps_services')
        )
        .first(),
      
      // VPS statistics
      db('vps')
        .select(
          db.raw('COUNT(*) as total'),
          db.raw('SUM(CASE WHEN power_status = "online" THEN 1 ELSE 0 END) as online'),
          db.raw('SUM(CASE WHEN power_status = "offline" THEN 1 ELSE 0 END) as offline'),
          db.raw('AVG(cpu_cores) as avg_cpu'),
          db.raw('AVG(ram_mb) as avg_ram'),
          db.raw('AVG(disk_gb) as avg_disk')
        )
        .first(),
      
      // Invoice statistics
      db('invoices')
        .select(
          db.raw('COUNT(*) as total'),
          db.raw('SUM(CASE WHEN status = "paid" THEN 1 ELSE 0 END) as paid'),
          db.raw('SUM(CASE WHEN status = "sent" THEN 1 ELSE 0 END) as pending'),
          db.raw('SUM(CASE WHEN status = "overdue" THEN 1 ELSE 0 END) as overdue')
        )
        .first(),
      
      // Revenue statistics
      db('invoices')
        .select(
          db.raw('SUM(CASE WHEN status = "paid" THEN total_amount ELSE 0 END) as total_revenue'),
          db.raw('SUM(CASE WHEN status = "sent" THEN total_amount ELSE 0 END) as pending_revenue'),
          db.raw('SUM(CASE WHEN status = "overdue" THEN total_amount ELSE 0 END) as overdue_revenue'),
          db.raw('AVG(CASE WHEN status = "paid" THEN total_amount ELSE NULL END) as avg_invoice_amount')
        )
        .first()
    ])

    // Calculate additional metrics
    const totalRevenue = parseFloat(revenueStats.total_revenue || '0')
    const pendingRevenue = parseFloat(revenueStats.pending_revenue || '0')
    const overdueRevenue = parseFloat(revenueStats.overdue_revenue || '0')
    const avgInvoiceAmount = parseFloat(revenueStats.avg_invoice_amount || '0')

    // Get recent activity (last 30 days)
    const recentUsers = await db('users')
      .where('created_at', '>=', db.raw('DATE_SUB(NOW(), INTERVAL 30 DAY)'))
      .count('* as count')
      .first()

    const recentInvoices = await db('invoices')
      .where('created_at', '>=', db.raw('DATE_SUB(NOW(), INTERVAL 30 DAY)'))
      .count('* as count')
      .first()

    return NextResponse.json({
      success: true,
      data: {
        users: {
          total: parseInt(userStats.total || '0'),
          active: parseInt(userStats.active || '0'),
          admins: parseInt(userStats.admins || '0'),
          regularUsers: parseInt(userStats.users || '0'),
          recentSignups: parseInt(recentUsers.count || '0')
        },
        services: {
          total: parseInt(serviceStats.total || '0'),
          active: parseInt(serviceStats.active || '0'),
          suspended: parseInt(serviceStats.suspended || '0'),
          vpsServices: parseInt(serviceStats.vps_services || '0')
        },
        vps: {
          total: parseInt(vpsStats.total || '0'),
          online: parseInt(vpsStats.online || '0'),
          offline: parseInt(vpsStats.offline || '0'),
          avgCpuCores: parseFloat(vpsStats.avg_cpu || '0'),
          avgRamMb: parseFloat(vpsStats.avg_ram || '0'),
          avgDiskGb: parseFloat(vpsStats.avg_disk || '0')
        },
        invoices: {
          total: parseInt(invoiceStats.total || '0'),
          paid: parseInt(invoiceStats.paid || '0'),
          pending: parseInt(invoiceStats.pending || '0'),
          overdue: parseInt(invoiceStats.overdue || '0'),
          recentInvoices: parseInt(recentInvoices.count || '0')
        },
        revenue: {
          total: totalRevenue,
          pending: pendingRevenue,
          overdue: overdueRevenue,
          avgInvoiceAmount: avgInvoiceAmount,
          monthlyRecurring: totalRevenue // Simplified - in real app this would be calculated differently
        }
      }
    })

  } catch (error) {
    console.error('Admin Stats API Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch statistics data'
    }, { status: 500 })
  }
}
