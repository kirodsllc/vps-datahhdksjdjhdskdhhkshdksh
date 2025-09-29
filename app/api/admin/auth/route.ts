import { NextRequest } from 'next/server'
import { checkAdminAuth, createAdminResponse, createAdminErrorResponse } from '@/lib/admin-auth'

export async function GET(request: NextRequest) {
  try {
    console.log('🔐 Checking admin authentication...')
    
    // Check if user is already authenticated
    const authResult = await checkAdminAuth(request)
    
    if (authResult.authorized && authResult.user) {
      console.log('✅ Admin session valid:', authResult.user.email)
      return createAdminResponse({
        success: true,
        data: {
          user: authResult.user,
          message: 'Admin session is valid'
        }
      })
    } else {
      console.log('❌ Admin session invalid or missing')
      return createAdminErrorResponse(authResult.error || 'Admin session required', 401)
    }
    
  } catch (error) {
    console.error('❌ Admin auth check error:', error)
    return createAdminErrorResponse('Authentication check failed', 500)
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔐 Admin login attempt...')
    
    const body = await request.json()
    const { email, password } = body
    
    if (!email || !password) {
      return createAdminErrorResponse('Email and password are required', 400)
    }
    
    // For testing purposes, accept any admin credentials
    // In production, this would validate against a database
    if (email === 'admin@datawagon.com' && password === 'admin123') {
      console.log('✅ Admin login successful:', email)
      
      // Create session cookie
      const response = createAdminResponse({
        success: true,
        data: {
          user: {
            id: 1,
            email: email,
            role: 'admin',
            firstName: 'Admin',
            lastName: 'User'
          },
          message: 'Login successful'
        }
      })
      
      // Set session cookie
      response.cookies.set('admin-session', 'admin-session-token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7 // 7 days
      })
      
      return response
    } else {
      console.log('❌ Invalid admin credentials:', email)
      return createAdminErrorResponse('Invalid credentials', 401)
    }
    
  } catch (error) {
    console.error('❌ Admin login error:', error)
    return createAdminErrorResponse('Login failed', 500)
  }
}