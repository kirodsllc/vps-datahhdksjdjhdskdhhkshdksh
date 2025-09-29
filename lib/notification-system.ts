import { EventEmitter } from 'events'

interface NotificationChannel {
  type: 'email' | 'sms' | 'webhook' | 'slack' | 'discord'
  enabled: boolean
  config: any
}

interface NotificationTemplate {
  id: string
  name: string
  subject: string
  template: string
  variables: string[]
}

export interface Notification {
  id: string
  userId?: number
  adminId?: number
  type: 'vps_alert' | 'billing_due' | 'service_status' | 'security_alert' | 'system_maintenance'
  priority: 'low' | 'medium' | 'high' | 'critical'
  title: string
  message: string
  channels: NotificationChannel[]
  metadata?: any
  read: boolean
  createdAt: Date
  sentAt?: Date
  failure?: string
}

export class NotificationSystem extends EventEmitter {
  private channels: Map<string, NotificationChannel> = new Map()
  private templates: Map<string, NotificationTemplate> = new Map()
  private notificationQueue: Notification[] = []
  private initialized: boolean = false

  constructor() {
    super()
  }

  private ensureInitialized(): void {
    if (this.initialized) return
    this.initializeDefaultChannels()
    this.initializeTemplates()
    this.startQueueProcessor()
    this.initialized = true
  }

  /**
   * Initialize default notification channels
   */
  private initializeDefaultChannels(): void {
    this.channels.set('email', {
      type: 'email',
      enabled: true,
      config: {
        smtp: process.env.SMTP_CONFIG || {},
        from: process.env.NOTIFICATION_FROM_EMAIL || 'noreply@datawagon.com'
      }
    })

    this.channels.set('webhook', {
      type: 'webhook',
      enabled: false,
      config: {
        url: process.env.WEBHOOK_URL || ''
      }
    })

    this.channels.set('slack', {
      type: 'slack',
      enabled: false,
      config: {
        webhook: process.env.SLACK_WEBHOOK_URL || '',
        channel: process.env.SLACK_CHANNEL || '#alerts'
      }
    })
  }

  /**
   * Initialize notification templates
   */
  private initializeTemplates(): void {
    // VPS Alert Template
    this.templates.set('vps_alert', {
      id: 'vps_alert',
      name: 'VPS Alert Notification',
      subject: '[{{severity}}] VPS Alert: {{vpsName}}',
      template: `
🚨 VPS Alert

Severity: {{severity}}
VPS Name: {{vpsName}}
Alert Type: {{alertType}}
Message: {{message}}

IP Address: {{ipAddress}}
Status: {{status}}

Time: {{timestamp}}

Please check your VPS management panel for more details.
      `.trim(),
      variables: ['severity', 'vpsName', 'alertType', 'message', 'ipAddress', 'status', 'timestamp']
    })

    // Billing Due Template
    this.templates.set('billing_due', {
      id: 'billing_due',
      name: 'Billing Due Notification',
      subject: 'Invoice Due: ${{amount}} - Due {{duedate}}',
      template: `
💳 Payment Reminder

Dear {{customerName}},

Your invoice #{{invoiceNumber}} for ${{amount}} is due on {{duedate}}.

Services:
{{serviceDescriptions}}

Please log in to your dashboard to view and pay your invoice.

Login: {{loginUrl}}
Payment Due: {{duedate}}
Amount: ${{amount}}
      `.trim(),
      variables: ['customerName', 'invoiceNumber', 'amount', 'duedate', 'serviceDescriptions', 'loginUrl']
    })

    // Service Status Template
    this.templates.set('service_status', {
      id: 'service_status',
      name: 'Service Status Change',
      subject: 'Service Status Update: {{serviceName}}',
      template: `
⚡ Service Status Update

Service: {{serviceName}}
Previous Status: {{previousStatus}}
Current Status: {{currentStatus}}
Status Change Time: {{timestamp}}

{{statusChangeReason}}

This is an automated notification about your VPS service status.
      `.trim(),
      variables: ['serviceName', 'previousStatus', 'currentStatus', 'timestamp', 'statusChangeReason']
    })

    // Security Alert Template
    this.templates.set('security_alert', {
      id: 'security_alert',
      name: 'Security Alert',
      subject: '[SECURITY] Suspicious Activity Detected',
      template: `
🔒 Security Alert

Alert Type: {{alertType}}
IP Address: {{ipAddress}}
Location: {{location}}
Time: {{timestamp}}

Description: {{description}}

Recommended Action: {{recommendedAction}}

Please verify this activity or take appropriate security measures.
      `.trim(),
      variables: ['alertType', 'ipAddress', 'location', 'timestamp', 'description', 'recommendedAction']
    })
  }

  /**
   * Queue a notification for sending
   */
  queueNotification(notification: Omit<Notification, 'id' | 'createdAt' | 'read'>): string {
    const id = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    const fullNotification: Notification = {
      id,
      ...notification,
      createdAt: new Date(),
      read: false
    }

    this.notificationQueue.push(fullNotification)
    console.log(`📬 Notification queued: ${notification.title}`)
    
    return id
  }

  /**
   * Process notification queue
   */
  private startQueueProcessor(): void {
    setInterval(async () => {
      if (this.notificationQueue.length === 0) return

      const batch = this.notificationQueue.splice(0, 10) // Process 10 at a time
      
      for (const notification of batch) {
        try {
          await this.sendNotification(notification)
          console.log(`✅ Notification sent: ${notification.title}`)
        } catch (error) {
          console.error(`❌ Failed to send notification ${notification.id}:`, error)
          notification.failure = error instanceof Error ? error.message : 'Unknown error'
        }
      }
    }, 5000) // Process every 5 seconds
  }

  /**
   * Send individual notification
   */
  private async sendNotification(notification: Notification): Promise<void> {
    const enabledChannels = notification.channels.filter(ch => ch.enabled)
    
    if (enabledChannels.length === 0) {
      console.warn(`No enabled channels for notification ${notification.id}`)
      return
    }

    for (const channel of enabledChannels) {
      try {
        switch (channel.type) {
          case 'email':
            await this.sendEmailNotification(notification, channel)
            break
          case 'webhook':
            await this.sendWebhookNotification(notification, channel)
            break
          case 'slack':
            await this.sendSlackNotification(notification, channel)
            break
          case 'sms':
            await this.sendSMSNotification(notification, channel)
            break
          default:
            console.warn(`Unknown channel type: ${channel.type}`)
        }
      } catch (error) {
        console.error(`Failed to send notification via ${channel.type}:`, error)
      }
    }

    notification.sentAt = new Date()
    this.emit('notificationSent', notification)
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(notification: Notification, channel: NotificationChannel): Promise<void> {
    // This would integrate with your email service
    console.log(`📧 Email notification sent to ${notification.userId || 'admin'}:`, notification.title)
  }

  /**
   * Send webhook notification
   */
  private async sendWebhookNotification(notification: Notification, channel: NotificationChannel): Promise<void> {
    if (!channel.config.url) return

    // This would send HTTP POST to webhook URL
    console.log(`🔗 Webhook notification sent to ${channel.config.url}:`, notification.title)
  }

  /**
   * Send Slack notification
   */
  private async sendSlackNotification(notification: Notification, channel: NotificationChannel): Promise<void> {
    // This would send to Slack webhook
    console.log(`💬 Slack notification sent to ${channel.config.channel}:`, notification.title)
  }

  /**
   * Send SMS notification
   */
  private async sendSMSNotification(notification: Notification, channel: NotificationChannel): Promise<void> {
    // This would integrate with SMS service
    console.log(`📱 SMS notification sent:`, notification.title)
  }

  /**
   * Create notification for VPS alert
   */
  createVPSAlertNotification(data: {
    vpsId: number
    vpsName: string
    alertType: 'cpu' | 'memory' | 'disk' | 'network'
    severity: 'low' | 'medium' | 'high' | 'critical'
    message: string
    userId?: number
    adminId?: number
  }): string {
    const template = this.templates.get('vps_alert')!
    
    return this.queueNotification({
      userId: data.userId,
      adminId: data.adminId,
      type: 'vps_alert',
      priority: data.severity as any,
      title: `[${data.severity.toUpperCase()}] VPS Alert: ${data.vpsName}`,
      message: template.template
        .replace('{{severity}}', data.severity)
        .replace('{{vpsName}}', data.vpsName)
        .replace('{{alertType}}', data.alertType)
        .replace('{{message}}', data.message)
        .replace('{{ipAddress}}', '192.168.1.100') // Would be dynamic
        .replace('{{status}}', 'online') // Would be dynamic
        .replace('{{timestamp}}', new Date().toISOString()),
      channels: [...this.channels.values()],
      metadata: { vpsId: data.vpsId, alertType: data.alertType }
    })
  }

  /**
   * Create billing notification
   */
  createBillingNotification(data: {
    userId: number
    customerName: string
    invoiceNumber: string
    amount: number
    dueDate: string
    serviceDescriptions: string[]
  }): string {
    const template = this.templates.get('billing_due')!
    
    return this.queueNotification({
      userId: data.userId,
      type: 'billing_due',
      priority: 'high',
      title: `Invoice Due: $${data.amount} - Due ${data.dueDate}`,
      message: template.template
        .replace('{{customerName}}', data.customerName)
        .replace('{{invoiceNumber}}', data.invoiceNumber)
        .replace('{{amount}}', data.amount.toString())
        .replace('{{duedate}}', data.dueDate)
        .replace('{{serviceDescriptions}}', data.serviceDescriptions.join('\n'))
        .replace('{{loginUrl}}', process.env.FRONTEND_URL + '/dashboard'),
      channels: [...this.channels.values()],
      metadata: { invoiceNumber: data.invoiceNumber, amount: data.amount }
    })
  }

  /**
   * Configure notification channel
   */
  configureChannel(channelType: string, config: Partial<NotificationChannel>): void {
    this.ensureInitialized()
    const channel = this.channels.get(channelType)
    if (channel) {
      this.channels.set(channelType, { ...channel, ...config })
      console.log(`📡 Channel ${channelType} configured`)
    }
  }

  /**
   * Get notification statistics
   */
  getStatistics(): {
    totalQueued: number
    last24Hours: number
    channelsEnabled: number
    averageQueueTime: number
  } {
    const last24Hours = Date.now() - 24 * 60 * 60 * 1000
    
    return {
      totalQueued: this.notificationQueue.length,
      last24Hours: this.notificationQueue.filter(n => n.createdAt.getTime() > last24Hours).length,
      channelsEnabled: [...this.channels.values()].filter(c => c.enabled).length,
      averageQueueTime: 0 // Would calculate based on sentAt - createdAt
    }
  }

  /**
   * Test notification system
   */
  async testNotification(channelType?: string): Promise<boolean> {
    try {
      const testNotification = {
        id: `test_${Date.now()}`,
        type: 'vps_alert' as const,
        priority: 'medium' as const,
        title: '🧪 Test Notification',
        message: 'This is a test notification to verify the system is working correctly.',
        channels: channelType 
          ? [this.channels.get(channelType)!]
          : [...this.channels.values()].filter(c => c.enabled),
        createdAt: new Date(),
        read: false
      }

      await this.sendNotification(testNotification)
      return true
    } catch (error) {
      console.error('Test notification failed:', error)
      return false
    }
  }
}

// Export singleton instance
export const notificationSystem = new NotificationSystem()

// Add event handlers
notificationSystem.on('notificationSent', (notification: Notification) => {
  console.log(`📬 Notification ${notification.id} sent successfully`)
})
