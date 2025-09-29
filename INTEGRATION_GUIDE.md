# 🔥 Enhanced VPS Management System - Integration Guide

## Overview

This guide covers the new enhanced features added to your VPS Admin Panel system. These enhancements transform your existing solid foundation into a enterprise-grade VPS management platform.

## 🚀 New System Components

### 1. **Real-Time Monitoring System** (`lib/real-time-monitoring.ts`)

**Purpose**: Advanced VPS monitoring with configurable alerts and real-time metrics.

**Key Features:**
- Real-time CPU, memory, disk, and network monitoring
- Configurable alert thresholds with severity levels
- Event-driven architecture for instant notifications
- Automatic performance tracking

**Integration:**
```typescript
import { realTimeMonitoring } from '@/lib/real-time-monitoring'

// Start monitoring a VPS
realTimeMonitoring.startMonitoring(vpsId)

// Listen for alerts
realTimeMonitoring.on('alert', (alert) => {
  console.log(`${alert.severity} alert for VPS ${alert.vpsId}: ${alert.message}`)
})

// Configure thresholds
realTimeMonitoring.updateThresholds({
  cpu: { high: 80, critical: 95 },
  memory: { high: 85, critical: 95 }
})
```

### 2. **Advanced Notification System** (`lib/notification-system.ts`)

**Purpose**: Multi-channel notification system supporting email, SMS, webhooks, Slack, and Discord.

**Key Features:**
- Multiple notification channels
- Template engine with dynamic content
- Priority-based delivery
- Delivery tracking and failure analysis

**Integration:**
```typescript
import { notificationSystem } from '@/lib/notification-system'

// Send VPS alert
notificationSystem.createVPSAlertNotification({
  vpsId: 123,
  vpsName: 'prod-server',
  alertType: 'cpu',
  severity: 'high',
  message: 'CPU usage exceeded 85%',
  userId: 456
})

// Send billing notification
notificationSystem.createBillingNotification({
  userId: 456,
  customerName: 'John Doe',
  invoiceNumber: 'INV-2024-001',
  amount: 99.99,
  dueDate: '2024-01-15',
  serviceDescriptions: ['Premium VPS', 'Extra Storage']
})
```

### 3. **Enhanced VPS Management System** (`lib/vps-management-system.ts`)

**Purpose**: Advanced VPS lifecycle management with action queuing and backup management.

**Key Features:**
- Asynchronous action processing queue
- Automated backup creation and restoration
- Bulk operations support
- Network configuration management

**Integration:**
```typescript
import { vpsManagementSystem } from '@/lib/vps-management-system'

// Queue VPS action
const actionId = await vpsManagementSystem.queueVPSAction(
  vpsId, 'restart', userId
)

// Create backup
const backupId = await vpsManagementSystem.createBackup(vpsId, {
  backupType: 'full',
  retentionDays: 30,
  description: 'Weekly backup'
}, userId)

// Bulk operations
await vpsManagementSystem.bulkAction([vpsId1, vpsId2], 'start', adminId)
```

### 4. **Security System** (`lib/security-system.ts`)

**Purpose**: Advanced security monitoring with IP blocking and threat detection.

**Key Features:**
- Failed login attempt tracking
- Automatic IP blocking
- Security event logging
- Comprehensive audit trails

**Integration:**
```typescript
import { securitySystem } from '@/lib/security-system'

// Track login attempts
securitySystem.trackLoginAttempt(ipAddress, email, success)

// Log security events
securitySystem.logSuspiciousActivity({
  type: 'brute_force',
  ipAddress: '192.168.1.100',
  message: 'Multiple failed login attempts',
  severity: 'high'
})
```

### 5. **Analytics System** (`lib/analytics-system.ts`)

**Purpose**: Comprehensive analytics for performance, usage, and business intelligence.

**Key Features:**
- Real-time performance tracking
- User behavior analytics
- Revenue analytics
- Predictive insights

**Integration:**
```typescript
import { analyticsSystem } from '@/lib/analytics-system'

// Track VPS events
analyticsSystem.trackVPSEvent(vpsId, 'created', userId)

// Generate reports
const report = await analyticsSystem.generateReport({
  type: 'performance',
  timeframe: '30d'
})
```

## 🔗 API Endpoints

### Enhanced Monitoring API (`/api/admin/enhanced-monitoring`)

**Available Actions:**
- `start_monitoring` - Start monitoring a VPS
- `stop_monitoring` - Stop monitoring a VPS
- `update_thresholds` - Update alert thresholds
- `test_notification` - Send test notification
- `send_alert` - Send VPS alert
- `send_billing_notification` - Send billing reminder

**Example Usage:**
```javascript
// Start monitoring
await fetch('/api/admin/enhanced-monitoring', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'start_monitoring',
    vpsId: 123
  })
})

// Send alert
await fetch('/api/admin/enhanced-monitoring', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'send_alert',
    data: {
      vpsId: 123,
      vpsName: 'prod-server',
      alertType: 'cpu',
      severity: 'high',
      message: 'CPU usage exceeded limits',
      userId: 456
    }
  })
})
```

### Enhanced VPS Management API (`/api/admin/enhanced-vps-management`)

**Available Actions:**
- `queue_action` - Queue VPS action
- `bulk_action` - Bulk VPS operations
- `create_backup` - Create VPS backup
- `create_snapshot` - Create VPS snapshot
- `restore_snapshot` - Restore from snapshot

**Example Usage:**
```javascript
// Queue VPS action
await fetch('/api/admin/enhanced-vps-management', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'queue_action',
    data: {
      vpsId: 123,
      action: 'restart',
      userId: 456
    }
  })
})

// Create backup
await fetch('/api/admin/enhanced-vps-management', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'create_backup',
    data: {
      vpsId: 123,
      backupType: 'full',
      retentionDays: 30,
      description: 'Weekly backup'
    }
  })
})
```

## 🎨 Frontend Components

### Enhanced Dashboard Component (`components/admin/enhanced-dashboard.tsx`)

A comprehensive dashboard component featuring:
- Real-time system metrics charts
- VPS status overview
- Active alerts management
- Quick action controls
- Monitoring toggle

**Usage:**
```tsx
import { EnhancedDashboard } from '@/components/admin/enhanced-dashboard'

function AdminPanel() {
  return ...
      <EnhancedDashboard />
      ...
}
```

## 🔧 Configuration

### Environment Variables

Add these environment variables to your `.env` file:

```env
# Notification Configuration
SMTP_CONFIG='{"host":"smtp.gmail.com","port":587,"secure":false,"auth":{"user":"your-email@gmail.com","pass":"your-app-password"}}'
NOTIFICATION_FROM_EMAIL=noreply@yourdomain.com

# Slack Integration
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK
SLACK_CHANNEL=#alerts

# Discord Integration  
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/YOUR/DISCORD/WEBHOOK

# Frontend URL for notifications
FRONTEND_URL=https://yourdomain.com
```

### Database Tables

Ensure your database has the required tables from the migrations in `backend/src/migrations/`:

- `users` - User management
- `services` - VPS services tracking
- `vps` - VPS instances
- `orders` - Order management
- `invoices` - Billing management
- `api_logs` - API call tracking

### Initialization

Initialize the enhanced systems in your application:

```typescript
// In your main application file
import { realTimeMonitoring } from '@/lib/real-time-monitoring'
import { notificationSystem } from '@/lib/notification-system'
import { vpsManagementSystem } from '@/lib/vps-management-system'
import { securitySystem } from '@/lib/security-system'
import { analyticsSystem } from '@/lib/analytics-system'

// Initialize event handlers
realTimeMonitoring.on('alert', (alert) => {
  // Handle alerts
})

notificationSystem.on('notificationSent', (notification) => {
  // Handle notification delivery
})

vpsManagementSystem.on('actionCompleted', (action) => {
  // Handle VPS action completion
})

securitySystem.on('securityAlert', (event) => {
  // Handle security alerts
})

analyticsSystem.on('metricTracked', ({ metricName, value }) => {
  // Handle metric tracking
})
```

## 📊 Usage Examples

### 1. Monitoring Setup

```typescript
// Start monitoring all active VPS
const activeVPS = await getActiveVPS() // Your existing function
activeVPS.forEach(vps => {
  realTimeMonitoring.startMonitoring(vps.id)
})

// Configure alert thresholds
realTimeMonitoring.updateThresholds({
  cpu: { 
    medium: 70, 
    high: 85, 
    critical: 95 
  },
  memory: { 
    medium: 80, 
    high: 90, 
    critical: 95 
  },
  disk: {
    medium: 85,
    high: 95,
    critical: 98
  }
})
```

### 2. Notification Setup

```typescript
// Configure email notifications
notificationSystem.configureChannel('email', {
  enabled: true,
  config: {
    smtp: smtpConfig,
    from: 'admin@yourdomain.com'
  }
})

// Configure Slack notifications
notificationSystem.configureChannel('slack', {
  enabled: true,
  config: {
    webhook: process.env.SLACK_WEBHOOK_URL,
    channel: '#vps-alerts'
  }
})

// Test notification system
await notificationSystem.testNotification()
```

### 3. Security Configuration

```typescript
// Update security configuration
securitySystem.updateConfig({
  maxFailedAttempts: 5,
  blockDuration: 15 * 60 * 1000, // 15 minutes
  permanentBlockThreshold: 10
})

// Track login attempts in your auth middleware
middleware.auth = (req, res, next) => {
  const ipAddress = req.ip || 'unknown'
  const email = req.body.email
  
  // Track attempt
  securitySystem.trackLoginAttempt(ipAddress, email, false)
  
  // Check if IP is blocked
  const blockStatus = securitySystem.isIPBlocked(ipAddress)
  if (blockStatus) {
    return res.status(403).json({ error: 'IP blocked due to suspicious activity' })
  }
  
  next()
}
```

### 4. Analytics Integration

```typescript
// Track VPS creation
analyticsSystem.trackVPSEvent(vpsId, 'created', userId, {
  plan: 'premium',
  location: 'us-east-1'
})

// Track user actions
analyticsSystem.trackUserAction(userId, 'vps_started', {
  vpsId: vpsId,
  hostname: vps.hostname
})

// Generate monthly report
const report = await analyticsSystem.generateReport({
  type: 'revenue',
  timeframe: '30d',
  includeRecommendations: true
})

console.log('Revenue Report:', report)
```

## 🚨 System Events

The enhanced systems emit various events that you can listen to:

### Monitoring Events
- `metricsUpdate` - Real-time metrics data
- `alert` - VPS alerts triggered
- `monitoringError` - Monitoring system errors

### Notification Events
- `notificationSent` - Notification successfully sent
- `notificationQueued` - Notification added to queue

### VPS Management Events
- `actionQueued` - VPS action queued
- `actionStarted` - VPS action started
- `actionCompleted` - VPS action completed
- `actionFailed` - VPS action failed
- `backupCreated` - Backup created
- `snapshotCreated` - Snapshot created

### Security Events
- `securityAlert` - Critical security event
- `ipBlocked` - IP address blocked
- `securityEvent` - Security event logged

### Analytics Events
- `metricTracked` - Metric value tracked
- `vpsEvent` - VPS event tracked
- `reportGenerated` - Analytics report generated

## 🔗 Integration with Existing Code

Your existing codebase remains fully compatible. The enhanced systems:

1. **Extend existing functionality** without breaking changes
2. **Integrate seamlessly** with your current DataWagon API
3. **Enhance security** with built-in protection mechanisms
4. **Provide analytics** for better decision making
5. **Enable automation** for common tasks

## 📈 Performance Benefits

- **Real-time monitoring** reduces response time to issues
- **Automated alerts** prevent outages
- **Bulk operations** improve admin efficiency
- **Analytics insights** drive business growth
- **Security features** protect against threats

## 🎯 Next Steps

1. **Deploy the enhanced systems** alongside your existing application
2. **Configure notifications** according to your needs
3. **Set up monitoring** for critical VPS instances
4. **Train your team** on the new features
5. **Monitor analytics** for continuous improvement

## 🆘 Support

The enhanced systems are designed to be self-explanatory with comprehensive logging and error handling. Check the console logs for detailed information about system operations.

For integration issues, refer to the event logs and ensure all required dependencies are properly installed.

---

**🎉 Congratulations! You now have an enterprise-grade VPS management platform with advanced monitoring, security, and analytics capabilities!**
