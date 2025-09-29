import { NextRequest } from 'next/server'

interface RateLimitConfig {
  interval: number // Time window in milliseconds
  uniqueTokenPerInterval: number // Max unique tokens (IPs) to track
}

interface RateLimitData {
  count: number
  resetTime: number
}

// In-memory store for rate limiting (in production, use Redis or similar)
const rateLimitStore = new Map<string, RateLimitData>()

export function rateLimit(config: RateLimitConfig) {
  return {
    check: async (request: NextRequest, limit: number, token: string = 'CACHE_TOKEN') => {
      // Get client identifier
      const forwarded = request.headers.get('x-forwarded-for')
  const ip = forwarded ? forwarded.split(',')[0] : request.headers.get('x-real-ip') || 'unknown'
      const key = `${ip}:${token}`
      
      const now = Date.now()
      const windowStart = now - config.interval
      
      // Clean up expired entries
      const keysToDelete: string[] = []
      
      rateLimitStore.forEach((data, storeKey) => {
        if (data.resetTime < now) {
          keysToDelete.push(storeKey)
        }
      })
      
      keysToDelete.forEach(key => rateLimitStore.delete(key))
      
      // Get current rate limit data
      let rateLimitData = rateLimitStore.get(key)
      
      if (!rateLimitData || rateLimitData.resetTime < now) {
        // Create new rate limit window
        rateLimitData = {
          count: 1,
          resetTime: now + config.interval
        }
        rateLimitStore.set(key, rateLimitData)
        return // Allow the request
      }
      
      // Check if limit exceeded
      if (rateLimitData.count >= limit) {
        throw new Error('Rate limit exceeded')
      }
      
      // Increment counter
      rateLimitData.count++
      rateLimitStore.set(key, rateLimitData)
    }
  }
}

// Export a default rate limiter for convenience
export const defaultRateLimit = rateLimit({
  interval: 60 * 1000, // 1 minute
  uniqueTokenPerInterval: 500 // Track up to 500 unique IPs
})