import { NextRequest, NextResponse } from 'next/server'
import db from '@/config/database'

export async function checkUserAuth(request: NextRequest) {
  try {
    const sessionToken = request.cookies.get('user-session')?.value

    if (!sessionToken) {
      return {
        success: false,
        error: 'User session required',
        status: 401
      }
    }

    // In a real implementation, you would validate the session token
    // For now, we'll check if the user exists and is active
    // This is a simplified version - in production you'd store session tokens in the database
    
    // For demo purposes, we'll create a mock user session
    const mockUser = {
      id: 1,
      email: 'user@example.com',
      first_name: 'John',
      last_name: 'Doe',
      role: 'user',
      status: 'active'
    }

    return {
      success: true,
      user: mockUser
    }

  } catch (error) {
    console.error('User Auth Check Error:', error)
    return {
      success: false,
      error: 'Authentication failed',
      status: 500
    }
  }
}

export function createUserResponse(data: any, status = 200) {
  return NextResponse.json({
    success: true,
    data
  }, { status })
}

export function createUserErrorResponse(error: string, status = 400) {
  return NextResponse.json({
    success: false,
    error
  }, { status })
}
