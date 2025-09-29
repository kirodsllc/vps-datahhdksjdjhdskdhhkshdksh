import { EventEmitter } from 'events'

export interface VPSSystemMetrics {
  cpuUsage: number
  memoryUsage: number
  diskUsage: number
  networkIn: number
  networkOut: number
  loadAverage: number[]
  processes: number
  uptime: number
  timestamp: Date
}

export interface VPSAlert {
  id: string
  vpsId: number
  alertType: 'cpu' | 'memory' | 'disk' | 'network' | 'service_down'
  severity: 'low' | 'medium' | 'high' | 'critical'
  message: string
  timestamp: Date
  resolved: boolean
}

export class RealTimeMonitoringService extends EventEmitter {
  private monitoringIntervals: Map<number, NodeJS.Timeout> = new Map()
  private alertThresholds = {
    cpu: { medium: 70, high: 85, critical: 95 },
    memory: { medium: 80, high: 90, critical: 95 },
    disk: { medium: 85, high: 95, critical: 98 },
    network: { medium: 1000, high: 2000, critical: 5000 } // MB/s
  }

  /**
   * Start monitoring a VPS instance
   */
  startMonitoring(vpsId: number): void {
    if (this.monitoringIntervals.has(vpsId)) {
      return // Already monitoring
    }

    console.log(`🔍 Starting real-time monitoring for VPS ${vpsId}`)

    const interval = setInterval(async () => {
      try {
        const metrics = await this.fetchVPSSystemMetrics(vpsId)
        this.emit('metricsUpdate', { vpsId, metrics })
        
        // Check for alerts
        const alerts = this.checkForAlerts(vpsId, metrics)
        if (alerts.length > 0) {
          alerts.forEach(alert => this.emit('alert', alert))
        }
      } catch (error) {
        console.error(`Error monitoring VPS ${vpsId}:`, error)
        this.emit('monitoringError', { vpsId, error })
      }
    }, 5000) // Check every 5 seconds

    this.monitoringIntervals.set(vpsId, interval)
  }

  /**
   * Stop monitoring a VPS instance
   */
  stopMonitoring(vpsId: number): void {
    const interval = this.monitoringIntervals.get(vpsId)
    if (interval) {
      clearInterval(interval)
      this.monitoringIntervals.delete(vpsId)
      console.log(`🛑 Stopped monitoring VPS ${vpsId}`)
    }
  }

  /**
   * Fetch system metrics for a VPS
   */
  private async fetchVPSSystemMetrics(vpsId: number): Promise<VPSSystemMetrics> {
    // This would typically make an API call to the VPS to get real metrics
    // For now, we'll generate realistic simulation data
    return {
      cpuUsage: Math.max(10, Math.min(100, Math.random() * 80 + 10)),
      memoryUsage: Math.max(20, Math.min(95, Math.random() * 60 + 20)),
      diskUsage: Math.max(5, Math.min(90, Math.random() * 70 + 10)),
      networkIn: Math.random() * 1000,
      networkOut: Math.random() * 500,
      loadAverage: [Math.random() * 2, Math.random() * 3, Math.random() * 4],
      processes: Math.floor(Math.random() * 200) + 50,
      uptime: Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000, // Random uptime up to 30 days
      timestamp: new Date()
    }
  }

  /**
   * Check metrics against thresholds and generate alerts
   */
  private checkForAlerts(vpsId: number, metrics: VPSSystemMetrics): VPSAlert[] {
    const alerts: VPSAlert[] = []

    // CPU alerts
    if (metrics.cpuUsage >= this.alertThresholds.cpu.critical) {
      alerts.push({
        id: `cpu-critical-${vpsId}-${Date.now()}`,
        vpsId,
        alertType: 'cpu',
        severity: 'critical',
        message: `Critical CPU usage: ${metrics.cpuUsage.toFixed(1)}%`,
        timestamp: new Date(),
        resolved: false
      })
    } else if (metrics.cpuUsage >= this.alertThresholds.cpu.high) {
      alerts.push({
        id: `cpu-high-${vpsId}-${Date.now()}`,
        vpsId,
        alertType: 'cpu',
        severity: 'high',
        message: `High CPU usage: ${metrics.cpuUsage.toFixed(1)}%`,
        timestamp: new Date(),
        resolved: false
      })
    }

    // Memory alerts
    if (metrics.memoryUsage >= this.alertThresholds.memory.critical) {
      alerts.push({
        id: `memory-critical-${vpsId}-${Date.now()}`,
        vpsId,
        alertType: 'memory',
        severity: 'critical',
        message: `Critical memory usage: ${metrics.memoryUsage.toFixed(1)}%`,
        timestamp: new Date(),
        resolved: false
      })
    }

    // Disk alerts
    if (metrics.diskUsage >= this.alertThresholds.disk.critical) {
      alerts.push({
        id: `disk-critical-${vpsId}-${Date.now()}`,
        vpsId,
        alertType: 'disk',
        severity: 'critical',
        message: `Critical disk usage: ${metrics.diskUsage.toFixed(1)}%`,
        timestamp: new Date(),
        resolved: false
      })
    }

    return alerts
  }

  /**
   * Get current monitoring status for all VPS
   */
  getMonitoringStatus(): { [vpsId: number]: boolean } {
    const status: { [vpsId: number]: boolean } = {}
    this.monitoringIntervals.forEach((interval, vpsId) => {
      status[vpsId] = true
    })
    return status
  }

  /**
   * Update alert thresholds
   */
  updateThresholds(thresholds: Partial<typeof this.alertThresholds>): void {
    this.alertThresholds = { ...this.alertThresholds, ...thresholds }
    console.log('📊 Alert thresholds updated:', this.alertThresholds)
  }

  /**
   * Stop all monitoring
   */
  stopAllMonitoring(): void {
    this.monitoringIntervals.forEach((interval, vpsId) => {
      clearInterval(interval)
    })
    this.monitoringIntervals.clear()
    console.log('🛑 All VPS monitoring stopped')
  }
}

// Export singleton instance
export const realTimeMonitoring = new RealTimeMonitoringService()

// Add event handlers for demo purposes
realTimeMonitoring.on('metricsUpdate', ({ vpsId, metrics }) => {
  console.log(`📊 VPS ${vpsId} metrics:`, {
    cpu: `${metrics.cpuUsage.toFixed(1)}%`,
    memory: `${metrics.memoryUsage.toFixed(1)}%`,
    disk: `${metrics.diskUsage.toFixed(1)}%`
  })
})

realTimeMonitoring.on('alert', (alert: VPSAlert) => {
  console.log(`🚨 VPS ${alert.vpsId} ALERT [${alert.severity.toUpperCase()}]:`, alert.message)
})

realTimeMonitoring.on('monitoringError', ({ vpsId, error }) => {
  console.error(`🚨 Monitoring error for VPS ${vpsId}:`, error)
})
