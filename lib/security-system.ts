import { EventEmitter } from 'events'

interface FailedAttempt {
  ipAddress: string
  email?: string
  timestamp: Date
  userAgent: string
  count: number
}

interface SecurityEvent {
  id: string
  type: 'failed_login' | 'suspicious_activity' | 'brute_force' | 'unauthorized_access' | 'data_breach'
  ipAddress: string
  email?: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  message: string
  metadata: any
  timestamp: Date
  resolved: boolean
}

interface IPBlock {
  ipAddress: string
  blockedAt: Date
  expiresAt?: Date
  reason: string
  permanent: boolean
  attempts: number
}

export class SecuritySystem extends EventEmitter {
  private failedAttempts: Map<string, FailedAttempt[]> = new Map()
  private blockedIPs: Map<string, IPBlock> = new Map()
  private securityEvents: SecurityEvent[] = []
  private config = {
    maxFailedAttempts: 5,
    blockDuration: 15 * 60 * 1000, // 15 minutes
    permanentBlockThreshold: 10,
    alertThreshold: {
      low: 3,
      medium: 5,
      high: 8,
      critical: 10
    }
  }

  constructor() {
    super()
    this.startCleanupTasks()
  }

  /**
   * Track login attempt
   */
  trackLoginAttempt(ipAddress: string, email: string, success: boolean, userAgent: string = ''): void {
    if (success) {
      // Clear failed attempts on successful login
      this.clearFailedAttempts(ipAddress)
      return
    }

    const attempts = this.failedAttempts.get(ipAddress) || []
    const latestAttempt: FailedAttempt = {
      ipAddress,
      email,
      timestamp: new Date(),
      userAgent,
      count: attempts.length + 1
    }

    attempts.push(latestAttempt)
    this.failedAttempts.set(ipAddress, attempts)

    console.log(`🔒 Failed login attempt from ${ipAddress} (${attempts.length}/${this.config.maxFailedAttempts})`)

    // Check if IP should be blocked
    if (attempts.length >= this.config.maxFailedAttempts) {
      this.blockIP(ipAddress, `Too many failed login attempts: ${attempts.length}`)
      
      // Create security event
      const event = this.createSecurityEvent({
        type: 'brute_force',
        ipAddress,
        email,
        severity: attempts.length >= this.config.permanentBlockThreshold ? 'critical' : 'high',
        message: `Brute force attack detected from ${ipAddress}`,
        metadata: { attempts: attempts.length }
      })

      this.emit('ipBlocked', { ipAddress, reason: event.message, permanent: attempts.length >= this.config.permanentBlockThreshold })
      this.emit('securityAlert', event)
    }
  }

  /**
   * Block IP address
   */
  blockIP(ipAddress: string, reason: string, permanent: boolean = false): void {
    const attempts = this.failedAttempts.get(ipAddress) || []
    const isPermanent = permanent || attempts.length >= this.config.permanentBlockThreshold
    
    const block: IPBlock = {
      ipAddress,
      blockedAt: new Date(),
      expiresAt: isPermanent ? undefined : new Date(Date.now() + this.config.blockDuration),
      reason,
      permanent: isPermanent,
      attempts: attempts.length
    }

    this.blockedIPs.set(ipAddress, block)
    console.log(`🚫 Blocked IP ${ipAddress}: ${reason}`)
  }

  /**
   * Unblock IP address
   */
  unblockIP(ipAddress: string): boolean {
    const block = this.blockedIPs.get(ipAddress)
    if (!block) return false

    this.blockedIPs.delete(ipAddress)
    this.clearFailedAttempts(ipAddress)
    
    console.log(`✅ Unblocked IP ${ipAddress}`)
    this.emit('ipUnblocked', { ipAddress })
    
    return true
  }

  /**
   * Check if IP is blocked
   */
  isIPBlocked(ipAddress: string): IPBlock | null {
    const block = this.blockedIPs.get(ipAddress)
    
    if (!block) return null

    // Check if temporary block has expired
    if (!block.permanent && block.expiresAt && new Date() > block.expiresAt) {
      this.unblockIP(ipAddress)
      return null
    }

    return block
  }

  /**
   * Log suspicious activity
   */
  logSuspiciousActivity(data: {
    type: SecurityEvent['type']
    ipAddress: string
    email?: string
    message: string
    metadata?: any
    severity?: SecurityEvent['severity']
  }): SecurityEvent {
    const event = this.createSecurityEvent({
      type: data.type,
      ipAddress: data.ipAddress,
      email: data.email,
      severity: data.severity || this.calculateSeverity(data.type),
      message: data.message,
      metadata: data.metadata || {}
    })

    this.emit('securityEvent', event)

    // Auto-escalate critical events by blocking IP
    if (event.severity === 'critical') {
      this.blockIP(event.ipAddress, `${event.type}: ${event.message}`, true)
    } else if (event.severity === 'high') {
      const attempts = this.failedAttempts.get(event.ipAddress) || []
      if (attempts.length >= this.config.maxFailedAttempts) {
        this.blockIP(event.ipAddress, `${event.type}: ${event.message}`)
      }
    }

    return event
  }

  /**
   * Clear failed attempts for IP
   */
  private clearFailedAttempts(ipAddress: string): void {
    this.failedAttempts.delete(ipAddress)
  }

  /**
   * Calculate event severity based on type and context
   */
  private calculateSeverity(eventType: SecurityEvent['type']): SecurityEvent['severity'] {
    switch (eventType) {
      case 'data_breach':
      case 'unauthorized_access':
        return 'critical'
      case 'brute_force':
        return 'high'
      case 'suspicious_activity':
        return 'medium'
      case 'failed_login':
        return 'low'
      default:
        return 'low'
    }
  }

  /**
   * Create security event
   */
  private createSecurityEvent(data: {
    type: SecurityEvent['type']
    ipAddress: string
    email?: string
    severity: SecurityEvent['severity']
    message: string
    metadata?: any
  }): SecurityEvent {
    const event: SecurityEvent = {
      id: `security_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: data.type,
      ipAddress: data.ipAddress,
      email: data.email,
      severity: data.severity,
      message: data.message,
      metadata: data.metadata || {},
      timestamp: new Date(),
      resolved: false
    }

    this.securityEvents.push(event)
    return event
  }

  /**
   * Get security statistics
   */
  getSecurityStats(): {
    totalEvents: number
    blockedIPs: number
    recentEvents: number
    criticalEvents: number
    failedAttempts: number
  } {
    const now = Date.now()
    const last24Hours = now - (24 * 60 * 60 * 1000)
    
    const recentEvents = this.securityEvents.filter(
      event => event.timestamp.getTime() > last24Hours
    )
    
    const criticalEvents = recentEvents.filter(
      event => event.severity === 'critical'
    )

    const totalFailedAttempts = Array.from(this.failedAttempts.values())
      .reduce((sum, attempts) => sum + attempts.length, 0)

    return {
      totalEvents: this.securityEvents.length,
      blockedIPs: this.blockedIPs.size,
      recentEvents: recentEvents.length,
      criticalEvents: criticalEvents.length,
      failedAttempts: totalFailedAttempts
    }
  }

  /**
   * Get blocked IPs list
   */
  getBlockedIPs(): IPBlock[] {
    return Array.from(this.blockedIPs.values())
  }

  /**
   * Get security events
   */
  getSecurityEvents(limit: number = 50): SecurityEvent[] {
    return this.securityEvents
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit)
  }

  /**
   * Update security configuration
   */
  updateConfig(newConfig: Partial<typeof this.config>): void {
    this.config = { ...this.config, ...newConfig }
    console.log('🔧 Security configuration updated:', this.config)
  }

  /**
   * Start cleanup tasks
   */
  private startCleanupTasks(): void {
    // Clean up expired blocks every hour
    setInterval(() => {
      const now = new Date()
      const expiredIPs = []

      for (const [ipAddress, block] of this.blockedIPs) {
        if (!block.permanent && block.expiresAt && now > block.expiresAt) {
          expiredIPs.push(ipAddress)
        }
      }

      expiredIPs.forEach(ip => this.unblockIP(ip))

      if (expiredIPs.length > 0) {
        console.log(`🧹 Cleaned up ${expiredIPs.length} expired IP blocks`)
      }
    }, 60 * 60 * 1000) // Every hour

    // Clean up old security events (keep last 1000)
    setInterval(() => {
      if (this.securityEvents.length > 1000) {
        this.securityEvents = this.securityEvents
          .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
          .slice(0, 1000)
        console.log('🧹 Cleaned up old security events')
      }
    }, 24 * 60 * 60 * 1000) // Every day
  }

  /**
   * Generate security report
   */
  generateSecurityReport(timeframe: '24h' | '7d' | '30d'): {
    summary: any
    events: SecurityEvent[]
    blockedIPs: IPBlock[]
    recommendations: string[]
  } {
    const now = Date.now()
    const timeframes = {
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000
    }

    const timeframeMs = timeframes[timeframe]
    const cutoffTime = now - timeframeMs

    const recentEvents = this.securityEvents.filter(
      event => event.timestamp.getTime() > cutoffTime
    )

    const recentBlocks = Array.from(this.blockedIPs.values()).filter(
      block => block.blockedAt.getTime() > cutoffTime
    )

    const eventsByType = recentEvents.reduce((acc, event) => {
      acc[event.type] = (acc[event.type] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const severityCounts = recentEvents.reduce((acc, event) => {
      acc[event.severity] = (acc[event.severity] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const recommendations = []
    if (severityCounts.critical > 0) {
      recommendations.push('Immediate attention required: Critical security events detected')
    }
    if (recentBlocks.length > 50) {
      recommendations.push('Consider reviewing IP blocking strategy: High number of blocked IPs')
    }
    if (eventsByType.brute_force > 10) {
      recommendations.push('Implement additional authentication measures')
    }

    return {
      summary: {
        totalEvents: recentEvents.length,
        totalBlocks: recentBlocks.length,
        eventsByType,
        severityCounts,
        timeframe
      },
      events: recentEvents.slice(0, 100),
      blockedIPs: recentBlocks.slice(0, 50),
      recommendations
    }
  }
}

// Export singleton instance
export const securitySystem = new SecuritySystem()

// Add event handlers for demo
securitySystem.on('securityAlert', (event: SecurityEvent) => {
  console.log(`🚨 SECURITY ALERT [${event.severity.toUpperCase()}]:`, event.message)
})

securitySystem.on('ipBlocked', ({ ipAddress, reason }) => {
  console.log(`🚫 IP BLOCKED: ${ipAddress} - Reason: ${reason}`)
})

securitySystem.on('securityEvent', (event: SecurityEvent) => {
  console.log(`📝 Security Event: ${event.type} from ${event.ipAddress}`)
})
