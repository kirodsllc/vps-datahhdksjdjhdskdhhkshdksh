import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit, getClientIdentifier } from './lib/datawagon-api'

// Define protected API routes
const PROTECTED_ROUTES = [
  '/api/datawagon/billing'
]

// Define public API routes (no authentication required)
const PUBLIC_ROUTES = [
  '/api/datawagon/test',
  '/api/datawagon/user',
  '/api/datawagon/services',
  '/api/datawagon/vps'
]

// Define admin-only routes (API routes only, not frontend pages)
const ADMIN_ROUTES = [
  '/api/datawagon/billing/order'
]

// Mock function to check if user is admin (replace with real authentication)
function isAdmin(request: NextRequest): boolean {
  // In a real implementation, you would:
  // 1. Extract JWT token from Authorization header
  // 2. Verify token signature
  // 3. Check user role/permissions
  // 4. Return true if user hasfunction isAdmin(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization')
  const adminToken = request.headers.get('x-admin-token')
  
  // For demo purposes, check for a specific admin token
  return adminToken === 'admin-demo-token' || (authHeader?.includes('admin') ?? false)
}

// Mock function to check if user is authenticated (replace with real authentication)
function isAuthenticated(request: NextRequest): boolean {
  // In a real implementation, you would:
  // 1. Extract JWT token from Authorization header or cookies
  // 2. Verify token signature and expiration
  // 3. Return true if token is valid
  
  const authHeader = request.headers.get('authorization')
  const sessionCookie = request.cookies.get('session')
  
  // For demo purposes, accept any Bearer token or session cookie
  return !!(authHeader?.startsWith('Bearer ') || sessionCookie?.value)
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Check if this is a protected API route
  const isProtectedRoute = PROTECTED_ROUTES.some(route => pathname.startsWith(route))
  const isPublicRoute = PUBLIC_ROUTES.some(route => pathname.startsWith(route))
  const isAdminRoute = ADMIN_ROUTES.some(route => pathname.startsWith(route))

  // Apply rate limiting to all API routes
  if (pathname.startsWith('/api/datawagon')) {
    const clientId = getClientIdentifier(request)
    const rateLimit = checkRateLimit(clientId)
    
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Rate limit exceeded. Please try again later.',
          resetTime: rateLimit.resetTime 
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': '100',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': rateLimit.resetTime?.toString() || ''
          }
        }
      )
    }
  }

  // Check authentication for protected routes (but not public routes)
  if (isProtectedRoute && !isPublicRoute) {
    if (!isAuthenticated(request)) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Authentication required. Please provide a valid API key or session token.' 
        },
        { status: 401 }
      )
    }
  }

  // Check admin privileges for admin routes
  if (isAdminRoute) {
    if (!isAdmin(request)) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Admin privileges required. Access denied.' 
        },
        { status: 403 }
      )
    }
  }

  // Add security headers
  const response = NextResponse.next()
  
  // Security headers
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  
  // CORS headers for API routes
  if (pathname.startsWith('/api/')) {
    response.headers.set('Access-Control-Allow-Origin', '*')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key, X-Admin-Token')
  }

  return response
}

// Handle preflight requests
export function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key, X-Admin-Token',
      'Access-Control-Max-Age': '86400',
    },
  })
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}