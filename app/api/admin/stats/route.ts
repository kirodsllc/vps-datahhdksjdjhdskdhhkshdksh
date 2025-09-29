import { NextRequest, NextResponse } from 'next/server'
import db from '@/config/database'

export async function GET(request: NextRequest) {
  try {
    // Get statistics from database
    const [
      totalUsersResult,
      activeUsersResult,
      totalVPSResult,
      runningVPSResult,
      totalServicesResult,
      activeServicesResult,
      totalInvoicesResult,
      paidInvoicesResult,
      pendingInvoicesResult,
      overdueInvoicesResult
    ] = await Promise.all([
      db('users').count('id as count').first(),
      db('users').where('status', 'active').count('id as count').first(),
      db('vps').count('id as count').first(),
      db('vps').where('power_status', 'online').count('id as count').first(),
      db('services').count('id as count').first(),
      db('services').where('status', 'active').count('id as count').first(),
      db('invoices').sum('total_amount as total').first(),
      db('invoices').where('status', 'paid').sum('total_amount as total').first(),
      db('invoices').where('status', 'pending').count('id as count').first(),
      db('invoices').where('status', 'overdue').count('id as count').first()
    ]);

    // Calculate monthly revenue (current month)
    const currentMonth = new Date();
    const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const monthlyRevenueResult = await db('invoices')
      .where('status', 'paid')
      .where('created_at', '>=', startOfMonth)
      .sum('total_amount as total')
      .first();

    const stats = {
      totalUsers: parseInt(String(totalUsersResult?.count || '0')),
      activeUsers: parseInt(String(activeUsersResult?.count || '0')),
      totalVPS: parseInt(String(totalVPSResult?.count || '0')),
      runningVPS: parseInt(String(runningVPSResult?.count || '0')),
      totalRevenue: parseFloat(String(paidInvoicesResult?.total || '0')),
      monthlyRevenue: parseFloat(String(monthlyRevenueResult?.total || '0')),
      pendingInvoices: parseInt(String(pendingInvoicesResult?.count || '0')),
      overdueInvoices: parseInt(String(overdueInvoicesResult?.count || '0')),
      totalServices: parseInt(String(totalServicesResult?.count || '0')),
      activeServices: parseInt(String(activeServicesResult?.count || '0'))
    };

    return NextResponse.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Admin Stats API Error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch statistics'
    }, { status: 500 });
  }
}
