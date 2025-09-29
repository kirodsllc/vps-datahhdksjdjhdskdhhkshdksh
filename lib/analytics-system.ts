import { EventEmitter } from 'events'

interface MetricData {
  id: string
  timestamp: Date
  value: number | string
  metadata?: any
}

interface UserAction {
  userId: number
  action: string
  timestamp: Date
  metadata?: any
  sessionId?: string
}

interface VPSEvent {
  vpsId: number
  eventType: 'created' | 'started' | 'stopped' | 'restarted' | 'deleted' | 'upgraded'
  timestamp: Date
  userId: number
  metadata?: any
}

interface RevenueMetric {
  date: Date
  revenue: number
  invoices: number
  averageInvoiceValue: number
}

interface AnalyticsReport {
  id: string
  type: 'performance' | 'revenue' | 'usage' | 'user_behavior'
  timeframe: '24h' | '7d' | '30d' | '90d'
  data: any
  created: Date
}

export class AnalyticsSystem extends EventEmitter {
  private metrics: Map<string, MetricData[]> = new Map()
  private userActions: UserAction[] = []
  private vpsEvents: VPSEvent[] = []
  private revenueData: RevenueMetric[] = []
  private reports: AnalyticsReport[] = []

  constructor() {
    super()
    this.initializeMetrics()
    this.generateSampleData()
  }

  /**
   * Initialize default metrics
   */
  private initializeMetrics(): void {
    const defaultMetrics = [
      'cpu_usage',
      'memory_usage', 
      'disk_usage',
      'network_traffic',
      'active_users',
      'api_calls',
      'response_time',
      'error_rate'
    ]

    defaultMetrics.forEach(metric => {
      this.metrics.set(metric, [])
    })
  }

  /**
   * Track VPS metric
   */
  trackVPSEvent(vpsId: number, eventType: VPSEvent['eventType'], userId: number, metadata?: any): void {
    const event: VPSEvent = {
      vpsId,
      eventType,
      timestamp: new Date(),
      userId,
      metadata
    }

    this.vpsEvents.push(event)
    console.log(`📊 VPS Event tracked: ${eventType} for VPS ${vpsId}`)
    
    this.emit('vpsEvent', event)

    // Auto-generate metrics based on events
    if (eventType === 'created') {
      this.trackMetric('active_vps', 1)
    } else if (eventType === 'deleted') {
      this.trackMetric('active_vps', -1)
    }
  }

  /**
   * Track user action
   */
  trackUserAction(userId: number, action: string, metadata?: any, sessionId?: string): void {
    const userAction: UserAction = {
      userId,
      action,
      timestamp: new Date(),
      metadata,
      sessionId
    }

    this.userActions.push(userAction)
    console.log(`👤 User action tracked: ${userId} performed ${action}`)
    
    this.emit('userAction', userAction)
  }

  /**
   * Track metric value
   */
  trackMetric(metricName: string, value: number | string, metadata?: any): void {
    const metric: MetricData = {
      id: `${metricName}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      value,
      metadata
    }

    const metrics = this.metrics.get(metricName) || []
    metrics.push(metric)

    // Keep only last 1000 data points for performance
    if (metrics.length > 1000) {
      metrics.splice(0, metrics.length - 1000)
    }

    this.metrics.set(metricName, metrics)
    this.emit('metricTracked', { metricName, value, metadata })
  }

  /**
   * Track revenue data
   */
  trackRevenue(date: Date, revenue: number, invoiceCount: number, averageValue: number): void {
    const revenueMetric: RevenueMetric = {
      date,
      revenue,
      invoices: invoiceCount,
      averageInvoiceValue: averageValue
    }

    this.revenueData.push(revenueMetric)
    console.log(`💰 Revenue tracked: $${revenue} on ${date.toDateString()}`)
    
    this.emit('revenueTracked', revenueMetric)
  }

  /**
   * Get metric data for specific timeframe
   */
  getMetrics(metricName: string, timeframe: '24h' | '7d' | '30d'): MetricData[] {
    const metrics = this.metrics.get(metricName) || []
    const timeframes = {
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000
    }

    const cutoffTime = Date.now() - timeframes[timeframe]
    return metrics.filter(metric => metric.timestamp.getTime() > cutoffTime)
  }

  /**
   * Get VPS usage analytics
   */
  getVPSCreationTrends(timeframe: '24h' | '7d' | '30d'): { date: string; count: number }[] {
    const timeframes = {
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000
    }

    const cutoffTime = Date.now() - timeframes[timeframe]
    const events = this.vpsEvents.filter(event => event.timestamp.getTime() > cutoffTime)

    // Group by date
    const groupedEvents = events.reduce((acc, event) => {
      const date = event.timestamp.toISOString().split('T')[0]
      if (!acc[date]) acc[date] = 0
      if (event.eventType === 'created') acc[date]++
      return acc
    }, {} as Record<string, number>)

    return Object.entries(groupedEvents).map(([date, count]) => ({
      date,
      count
    }))
  }

  /**
   * Get user activity analytics
   */
  getUserActivityStats(timeframe: '24h'): {
    totalActions: number
    uniqueUsers: number
    topActions: { action: string; count: number }[]
    hourlyDistribution: { hour: number; count: number }[]
  } {
    const timeframes = {
      '24h': 24 * 60 * 60 * 1000
    }

    const cutoffTime = Date.now() - timeframes[timeframe]
    const actions = this.userActions.filter(action => action.timestamp.getTime() > cutoffTime)

    const uniqueUsers = new Set(actions.map(a => a.userId)).size

    // Count actions by type
    const actionCounts = actions.reduce((acc, action) => {
      acc[action.action] = (acc[action.action] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const topActions = Object.entries(actionCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([action, count]) => ({ action, count }))

    // Hourly distribution
    const hourlyDistribution = actions.reduce((acc, action) => {
      const hour = action.timestamp.getHours()
      acc[hour] = (acc[hour] || 0) + 1
      return acc
    }, {} as Record<number, number>)

    const hourlyArray = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      count: hourlyDistribution[hour] || 0
    }))

    return {
      totalActions: actions.length,
      uniqueUsers,
      topActions,
      hourlyDistribution: hourlyArray
    }
  }

  /**
   * Generate revenue analytics
   */
  getRevenueAnalytics(timeframe: '30d' | '90d'): {
    totalRevenue: number
    totalInvoices: number
    averageDailyRevenue: number
    revenueTrend: 'up' | 'down' | 'stable'
    topGrowthPeriod: string
  } {
    const timeframes = {
      '30d': 30 * 24 * 60 * 60 * 1000,
      '90d': 90 * 24 * 60 * 60 * 1000
    }

    const cutoffTime = Date.now / 1000 - timeframes[timeframe] / 1000
    const revenuePeriod = this.revenueData.filter(
      data => data.date.getTime() > cutoffTime
    )

    const totalRevenue = revenuePeriod.reduce((sum, data) => sum + data.revenue, 0)
    const totalInvoices = revenuePeriod.reduce((sum, data) => sum + data.invoices, 0)
    const averageDailyRevenue = totalRevenue / Math.max(revenuePeriod.length, 1)

    // Calculate trend
    const midpoint = Math.floor(revenuePeriod.length / 2)
    const firstHalf = revenuePeriod.slice(0, midpoint).reduce((sum, data) => sum + data.revenue, 0)
    const secondHalf = revenuePeriod.slice(midpoint).reduce((sum, data) => sum + data.revenue, 0)
    
    let revenueTrend: 'up' | 'down' | 'stable' = 'stable'
    if (secondHalf > firstHalf * 1.1) revenueTrend = 'up'
    else if (secondHalf < firstHalf * 0.9) revenueTrend = 'down'

    // Find top growth period
    let topGrowthPeriod = 'N/A'
    if (revenuePeriod.length >= 2) {
      const maxPeriod = revenuePeriod.reduce((prev, current) => 
        current.revenue > prev.revenue ? current : prev
      )
      topGrowthPeriod = maxPeriod.date.toISOString().split('T')[0]
    }

    return {
      totalRevenue
      totalInvoices,
      averageDailyRevenue,
      revenueTrend,
      topGrowthPeriod
    }
  }

  /**
   * Generate comprehensive analytics reporting
   */
  async generateReport(options: {
    type: AnalyticsReport['type']
    timeframe: AnalyticsReport['timeframe']
    includeRecommendations?: boolean
  }): Promise<AnalyticsReport> {
    const reportId = `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    let reportData: any
    
    switch (options.type) {
      case 'performance':
        reportData = this.generatePerformanceReport()
        break
      case 'revenue':
        reportData = this.generateRevenueReport(options.timeframe)
        break
      case 'usage':
        reportData = this.generateUsageReport(options.timeframe)
        break
      case 'user_behavior':
        reportData = this.generateUserBehaviorReport(options.timeframe)
        break
      default:
        throw new Error(`Unknown report type: ${options.type}`)
    }

    const report: AnalyticsReport = {
      id: reportId,
      type: options.type,
      timeframe: options.timeframe,
      data: reportData,
      created: new Date()
    }

    this.reports.push(report)
    console.log(`📊 Analytics report generated: ${options.type} (${options.timeframe})`)
    
    this.emit('reportGenerated', report)
    return report
  }

  /**
   * Generate performance report
   */
  private generatePerformanceReport(): any {
    return {
      systemMetrics: {
        averageResponseTime: this.calculateAverageMetric('response_time'),
        errorRate: this.calculateAverageMetric('error_rate'),
        uptime: 99.9,
        activeConnections: this.calculateAverageMetric('active_users')
      },
      recommendations: [
        'Consider scaling resources during peak usage periods',
        'Monitor error rates and implement alerting',
        'Optimize database queries for better performance'
      ]
    }
  }

  /**
   * Generate revenue report
   */
  private generateRevenueReport(timeframe: AnalyticsReport['timeframe']): any {
    const revenueData = this.getRevenueAnalytics(timeframe === '30d' ? '30d' : '90d')
    
    return {
      summary: revenueData,
      trends: this.getVPSCreationTrends(timeframe === '30d' ? '30d' : '7d'),
      recommendations: [
        'Consider promotional pricing during low-growth periods',
        'Implement referral programs to boost customer acquisition',
        'Review pricing strategy based on competitor analysis'
      ]
    }
  }

  /**
   * Generate usage report
   */
  private generateUsageReport(timeframe: AnalyticsReport['timeframe']): any {
    return {
      usageMetrics: {
        vpsCreations: this.getVPSCreationTrends(timeframe === '30d' ? '30d' : '7d'),
        resourceUtilization: this.getResourceUtilization(),
        topVPSApplications: this.getTopVPSApplications()
      },
      insights: [
        'VPS creation peaks during business hours',
        'Most users prefer standard configurations',
        'Resource utilization varies by time of day'
      ]
    }
  }

  /**
   * Generate user behavior report
   */
  private generateUserBehaviorReport(timeframe: AnalyticsReport['timeframe']): any {
    const userStats = this.getUserActivityStats('24h')
    
    return {
      userMetrics: userStats,
      patterns: {
        peakHours: this.findPeakUsageHours(),
        userRetention: this.calculateUserRetention(),
        featureAdoption: this.getFeatureAdoptionStats()
      },
      recommendations: [
        'Focus onboarding improvements based on user behavior patterns',
        'Implement feature tutorials for underused features',
        'Optimize user experience during peak usage hours'
      ]
    }
  }

  /**
   * Helper method to calculate average metric value
   */
  private calculateAverageMetric(metricName: string): number {
    const metrics = this.metrics.get(metricName) || []
    if (metrics.length === 0) return 0
    
    const numericValues = metrics
      .map(m => typeof m.value === 'number' ? m.value : parseFloat(m.value.toString()))
      .filter(v => !isNaN(v))
    
    return numericValues.reduce((sum, value) => sum + value, 0) / numericValues.length
  }

  /**
   * Generate sample data for demonstration
   */
  private generateSampleData(): void {
    // Generate sample metrics
    const metricsToGenerate = [
      { name: 'cpu_usage', values: Array.from({ length: 100 }, () => Math.random() * 100) },
      { name: 'memory_usage', values: Array.from({ length: 100 }, () => Math.random() * 100) },
      { name: 'disk_usage', values: Array.from({ length: 100 }, () => Math.random() * 100) },
      { name: 'api_calls', values: Array.from({ length: 100 }, () => Math.floor(Math.random() * 1000)) },
      { name: 'response_time', values: Array.from({ length: 100 }, () => Math.random() * 500 + 50) }
    ]

    metricsToGenerate.forEach(({ name, values }) => {
      values.forEach((value, index) => {
        this.trackMetric(name, value, { sample: true, index })
      })
    })

    // Generate sample user actions
    const actions = ['login', 'vps_created', 'vps_started', 'vps_stopped', 'payment_made']
    for (let i = 0; i < 50; i++) {
      const userId = Math.floor(Math.random() * 10) + 1
      const action = actions[Math.floor(Math.random() * actions.length)]
      const timestamp = new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)
      
      this.userActions.push({
        userId,
        action,
        timestamp,
        metadata: { sample: true }
      })
    }

    // Generate sample VPS events
    const eventTypes: VPSEvent['eventType'][] = ['created', 'started', 'stopped', 'restarted']
    for (let i = 0; i < 30; i++) {
      const vpsId = Math.floor(Math.random() * 10) + 1
      const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)]
      const userId = Math.floor(Math.random() * 10) + 1
      const timestamp = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
      
      this.vpsEvents.push({
        vpsId,
        eventType,
        userId,
        timestamp,
        metadata: { sample: true }
      })
    }
  }

  // Helper methods for various statistics
  private getResourceUtilization(): any {
    return {
      cpu: this.calculateAverageMetric('cpu_usage'),
      memory: this.calculateAverageMetric('memory_usage'),
      disk: this.calculateAverageMetric('disk_usage')
    }
  }

  private getTopVPSApplications(): { application: string; usage: number }[] {
    return [
      { application: 'Web Hosting', usage: 45 },
      { application: 'Development', usage: 30 },
      { application: 'Database', usage: 15 },
      { application: 'Gaming', usage: 10 }
    ]
  }

  private findPeakUsageHours(): number[] {
    const userStats = this.getUserActivityStats('24h')
    return userStats.hourlyDistribution
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map(h => h.hour)
  }

  private calculateUserRetention(): number {
    return 0.85 // 85% retention rate
  }

  private getFeatureAdoptionStats(): { feature: string; adoption: number }[] {
    return [
      { feature: 'VPS Management', adoption: 95 },
      { feature: 'Backup Service', adoption: 78 },
      { feature: 'VPN Access', adoption: 45 },
      { feature: 'API Integration', adoption: 32 }
    ]
  }
}

// Export singleton instance
export const analyticsSystem = new AnalyticsSystem()

// Add event handlers
analyticsSystem.on('metricTracked', ({ metricName, value }) => {
  console.log(`📊 Metric tracked: ${metricName} = ${value}`)
})

analyticsSystem.on('vpsEvent', (event: VPSEvent) => {
  console.log(`📊 VPS Event: ${event.eventType} for VPS ${event.vpsId}`)
})

analyticsSystem.on('reportGenerated', (report: AnalyticsReport) => {
  console.log(`📊 Report generated: ${report.type} (${report.timeframe})`)
})
