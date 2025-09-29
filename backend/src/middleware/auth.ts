import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, extractTokenFromHeader, JWTPayload } from '@/utils/auth';
import { logger } from '@/utils/logger';
import db from '@/config/database';

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload & { id: number };
    }
  }
}

/**
 * Middleware to authenticate JWT tokens
 */
export async function authenticateToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Access token required'
      });
      return;
    }

    // Verify the token
    const payload = verifyAccessToken(token);
    
    if (!payload) {
      res.status(401).json({
        success: false,
        error: 'Invalid or expired token'
      });
      return;
    }

    // Check if user still exists and is active
    const user = await db('users')
      .where({ id: payload.userId, status: 'active' })
      .first();

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'User not found or inactive'
      });
      return;
    }

    // Add user info to request
    req.user = {
      ...payload,
      id: payload.userId
    };

    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    res.status(401).json({
      success: false,
      error: 'Invalid or expired token'
    });
  }
}

/**
 * Middleware to check if user has admin role
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
    return;
  }

  if (req.user.role !== 'admin') {
    res.status(403).json({
      success: false,
      error: 'Admin privileges required'
    });
    return;
  }

  next();
}

/**
 * Middleware to check if user has admin or reseller role
 */
export function requireAdminOrReseller(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
    return;
  }

  if (!['admin', 'reseller'].includes(req.user.role)) {
    res.status(403).json({
      success: false,
      error: 'Admin or reseller privileges required'
    });
    return;
  }

  next();
}

/**
 * Middleware for API key authentication (alternative to JWT)
 */
export async function authenticateApiKey(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const apiKey = req.headers['x-api-key'] as string;

    if (!apiKey) {
      res.status(401).json({
        success: false,
        error: 'API key required'
      });
      return;
    }

    // Find user by API key
    const user = await db('users')
      .where({ api_key: apiKey, status: 'active' })
      .first();

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Invalid API key'
      });
      return;
    }

    // Add user info to request
    req.user = {
      userId: user.id,
      id: user.id,
      email: user.email,
      role: user.role
    };

    next();
  } catch (error) {
    logger.error('API key authentication error:', error);
    res.status(401).json({
      success: false,
      error: 'Authentication failed'
    });
  }
}

/**
 * Optional authentication middleware (doesn't fail if no token)
 */
export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const token = extractTokenFromHeader(authHeader);

    if (token) {
      const payload = verifyAccessToken(token);
      
      if (payload) {
        const user = await db('users')
          .where({ id: payload.userId, status: 'active' })
          .first();

        if (user) {
          req.user = {
            ...payload,
            id: payload.userId
          };
        }
      }
    }

    next();
  } catch (error) {
    // Don't fail on optional auth errors, just log them
    logger.warn('Optional authentication failed:', error);
    next();
  }
}