import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import db from '@/config/database'

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    // Validate input
    if (!email || !password) {
      return NextResponse.json({
        success: false,
        error: 'Email and password are required'
      }, { status: 400 })
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid email format'
      }, { status: 400 })
    }

    // Find user by email
    const user = await db('users')
      .select('id', 'email', 'password', 'role', 'status', 'first_name', 'last_name', 'last_login_at')
      .where('email', email)
      .first()

    if (!user) {
      // Log failed login attempt
      await db('activity_logs').insert({
        action: 'login_failed',
        details: `Failed login attempt for email: ${email}`,
        ip_address: request.headers.get('x-forwarded-for') || 'unknown',
        user_agent: request.headers.get('user-agent') || 'unknown',
        created_at: new Date()
      })

      return NextResponse.json({
        success: false,
        error: 'Invalid credentials'
      }, { status: 401 })
    }

    // Check if user is active
    if (user.status !== 'active') {
      return NextResponse.json({
        success: false,
        error: 'Account is not active. Please contact support.'
      }, { status: 401 })
    }

    // Verify password using bcrypt
    const passwordMatch = await bcrypt.compare(password, user.password)

    if (!passwordMatch) {
      // Log failed login attempt
      await db('activity_logs').insert({
        user_id: user.id,
        action: 'login_failed',
        details: 'Invalid password attempt',
        ip_address: request.headers.get('x-forwarded-for') || 'unknown',
        user_agent: request.headers.get('user-agent') || 'unknown',
        created_at: new Date()
      })

      return NextResponse.json({
        success: false,
        error: 'Invalid credentials'
      }, { status: 401 })
    }

    // Generate JWT token
    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
      console.error('JWT_SECRET not configured')
      return NextResponse.json({
        success: false,
        error: 'Server configuration error'
      }, { status: 500 })
    }

    const token = jwt.sign({
      userId: user.id,
      email: user.email,
      role: user.role
    }, jwtSecret, { expiresIn: '24h' })

    // Update last login timestamp
    await db('users')
      .where('id', user.id)
      .update({
        last_login_at: new Date(),
        updated_at: new Date()
      })

    // Log successful login
    await db('activity_logs').insert({
      user_id: user.id,
      action: 'login_success',
      details: 'User logged in successfully',
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
      user_agent: request.headers.get('user-agent') || 'unknown',
      created_at: new Date()
    })

    // Create response with user data
    const response = NextResponse.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        status: user.status,
        lastLoginAt: user.last_login_at
      },
      token
    })

    // Set HTTP-only cookie for session management
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 // 24 hours
    })

    return response

  } catch (error) {
    console.error('Login API Error:', error)
    
    // Log system error
    try {
      await db('activity_logs').insert({
        action: 'login_error',
        details: `System error during login: ${error instanceof Error ? error.message : 'Unknown error'}`,
        ip_address: request.headers.get('x-forwarded-for') || 'unknown',
        user_agent: request.headers.get('user-agent') || 'unknown',
        created_at: new Date()
      })
    } catch (logError) {
      console.error('Failed to log error:', logError)
    }

    return NextResponse.json({
      success: false,
      error: 'Login failed. Please try again.'
    }, { status: 500 })
  }
}