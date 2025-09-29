import { NextRequest } from 'next/server'
import db from '@/config/database'
import jwt from 'jsonwebtoken'

export interface AdminUser {
  id: number
  email: string
  role: 'admin' | 'user'
  firstName?: string
  lastName?: string
}

interface AdminSession {
  sessionToken: string
  userId: number
  email: string
  role: string
  createdAt: Date
  expiresAt: Date
}

// Admin authentication check using mock data for testing
export async function checkAdminAuth(request: NextRequest): Promise<{ authorized: boolean; success?: boolean; user?: AdminUser; error?: string; status?: number }> {
  try {
    // Check for admin session cookie
    const sessionToken = request.cookies.get('admin-session')?.value
    
    if (!sessionToken) {
      return {
        authorized: false,
        success: false,
        error: 'Admin session required. Please log in.',
        status: 401
      }
    }

    // For testing purposes, accept any session token
    console.log('🔐 Mock admin authentication - accepting session token for testing')
    
    return {
      authorized: true,
      success: true,
      user: {
        id: 1,
        email: 'admin@datawagon.com',
        role: 'admin',
        firstName: 'Admin',
        lastName: 'User'
      }
    }

  } catch (error) {
    console.error('Admin auth check error:', error)
    return {
      authorized: false,
      success: false,
      error: 'Authentication check failed',
      status: 500
    }
  }
}

// Helper function to create admin response
export function createAdminResponse(data: any, status: number = 200) {
  return new Response(JSON.stringify(data), { 
    status,
    headers: {
      'Content-Type': 'application/json'
    }
  })
}

// Helper function to create admin error response
export function createAdminErrorResponse(error: string, status: number = 401) {
  return Response.json({
    success: false,
    error
  }, { status })
}
