import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import crypto from 'crypto'

export interface AuthUser {
  userId: number
  role: 'admin' | 'user'
  email?: string
}

export interface AuthResult {
  success: boolean
  user?: AuthUser
  error?: string
}

// JWT Secret - must be provided via environment variables
function getJWTSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is required')
  }
  return secret
}

export function generateToken(user: AuthUser): string {
  try {
    return jwt.sign(user, getJWTSecret(), { expiresIn: '24h' })
  } catch (error) {
    throw new Error('JWT token generation failed: ' + (error instanceof Error ? error.message : 'Unknown error'))
  }
}

export function verifyToken(token: string): AuthResult {
  try {
    const decoded = jwt.verify(token, getJWTSecret()) as AuthUser
    return {
      success: true,
      user: decoded
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('JWT_SECRET')) {
      return {
        success: false,
        error: 'JWT configuration error'
      }
    }
    return {
      success: false,
      error: 'Invalid or expired token'
    }
  }
}

export async function hashPassword(password: string): Promise<string> {
  const rounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
  return bcrypt.hash(password, rounds);
}

export function generateApiKey(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function authenticateRequest(authHeader: string | null): AuthResult {
  if (!authHeader) {
    return {
      success: false,
      error: 'Authorization header required'
    }
  }

  const token = authHeader.replace('Bearer ', '')
  return verifyToken(token)
}

export function requireRole(user: AuthUser, requiredRole: 'admin' | 'user'): boolean {
  if (requiredRole === 'admin') {
    return user.role === 'admin'
  }
  return true // User role can access user endpoints
}

// TODO: Replace with real database connection
// For development only - remove in production
function getDevUsers() {
  if (process.env.NODE_ENV !== 'development') {
    return []
  }

  const adminPassword = process.env.DEV_ADMIN_PASSWORD
  const userPassword = process.env.DEV_USER_PASSWORD

  if (!adminPassword || !userPassword) {
    throw new Error('DEV_ADMIN_PASSWORD and DEV_USER_PASSWORD environment variables are required for development')
  }

  // Hash passwords for secure storage
  const hashedAdminPassword = bcrypt.hashSync(adminPassword, 10)
  const hashedUserPassword = bcrypt.hashSync(userPassword, 10)

  return [
    { id: 1, email: 'admin@example.com', role: 'admin' as const, password: hashedAdminPassword },
    { id: 2, email: 'user@example.com', role: 'user' as const, password: hashedUserPassword }
  ]
}

// Initialize DEV_USERS with error handling
let DEV_USERS: Array<{ id: number; email: string; role: 'admin' | 'user'; password: string }> = []
try {
  DEV_USERS = getDevUsers()
} catch (error) {
  console.warn('Failed to initialize development users:', error instanceof Error ? error.message : 'Unknown error')
  // Continue without development users - authentication will fail gracefully
}

export function authenticateUser(email: string, password: string): AuthResult {
  if (process.env.NODE_ENV !== 'development') {
    return {
      success: false,
      error: 'Authentication not implemented for production'
    }
  }

  const user = DEV_USERS.find(u => u.email === email && bcrypt.compareSync(password, u.password))
  
  if (!user) {
    return {
      success: false,
      error: 'Invalid credentials'
    }
  }

  return {
    success: true,
    user: {
      userId: user.id,
      role: user.role,
      email: user.email
    }
  }
}

export function getUserById(userId: number): AuthUser | null {
  if (process.env.NODE_ENV !== 'development') {
    return null
  }

  const user = DEV_USERS.find(u => u.id === userId)
  if (!user) return null
  
  return {
    userId: user.id,
    role: user.role,
    email: user.email
  }
}
