import { NextRequest, NextResponse } from 'next/server'
import db from '@/config/database'

export async function GET(request: NextRequest) {
  try {
    // Get all users with their service counts
    const users = await db('users as u')
      .leftJoin('services as s', 'u.id', 's.user_id')
      .select(
        'u.id',
        'u.email',
        'u.first_name',
        'u.last_name',
        'u.company',
        'u.phone',
        'u.role',
        'u.status',
        'u.balance',
        'u.created_at',
        'u.last_login_at',
        db.raw('COUNT(s.id) as service_count'),
        db.raw('SUM(CASE WHEN s.status = "active" THEN 1 ELSE 0 END) as active_services')
      )
      .groupBy('u.id')
      .orderBy('u.created_at', 'desc')

    // Transform data for admin panel
    const transformedUsers = users.map(user => ({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      fullName: `${user.first_name} ${user.last_name}`,
      company: user.company,
      phone: user.phone,
      role: user.role,
      status: user.status,
      balance: parseFloat(user.balance || '0'),
      serviceCount: parseInt(user.service_count || '0'),
      activeServices: parseInt(user.active_services || '0'),
      createdAt: user.created_at,
      lastLoginAt: user.last_login_at
    }))

    return NextResponse.json({
      success: true,
      data: {
        users: transformedUsers,
        total: transformedUsers.length,
        active: transformedUsers.filter(u => u.status === 'active').length,
        admins: transformedUsers.filter(u => u.role === 'admin').length
      }
    })

  } catch (error) {
    console.error('Admin Users API Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch users data'
    }, { status: 500 })
  }
}
