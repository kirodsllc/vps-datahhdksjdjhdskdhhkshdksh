import express, { Request, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { authenticateToken, requireAdminOrReseller } from '@/middleware/auth';
import { asyncHandler, ValidationError, NotFoundError, ConflictError, AuthorizationError } from '@/middleware/errorHandler';
import { formatValidationErrors } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { generateSecurePassword } from '@/utils/auth';
import db from '@/config/database';

const router = express.Router();

/**
 * @swagger
 * /api/vps:
 *   get:
 *     summary: Get user's VPS instances
 *     tags: [VPS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [online, offline, suspended]
 *     responses:
 *       200:
 *         description: VPS instances retrieved successfully
 */
router.get('/',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('status').optional().isIn(['online', 'offline', 'suspended']).withMessage('Invalid status')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;
    const offset = (page - 1) * limit;

    let query = db('vps')
      .join('services', 'vps.service_id', 'services.id')
      .select(
        'vps.*',
        'services.name as service_name',
        'services.status as service_status',
        'services.plan',
        'services.billing_cycle'
      )
      .where('services.user_id', req.user!.userId);

    if (status) {
      query = query.where('vps.power_status', status);
    }

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');
    const total = parseInt(count as string);

    // Get paginated results
    const vpsList = await query
      .orderBy('vps.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: {
        vps: vpsList.map(vps => ({
          id: vps.id,
          serviceId: vps.service_id,
          serviceName: vps.service_name,
          hostname: vps.hostname,
          primaryIp: vps.primary_ip,
          additionalIps: vps.additional_ips ? JSON.parse(vps.additional_ips) : [],
          os: vps.os,
          cpu: vps.cpu,
          ram: vps.ram,
          disk: vps.disk,
          bandwidth: vps.bandwidth,
          datacenter: vps.datacenter,
          powerStatus: vps.power_status,
          plan: vps.plan,
          billingCycle: vps.billing_cycle,
          serviceStatus: vps.service_status,
          createdAt: vps.created_at,
          updatedAt: vps.updated_at
        })),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  })
);

/**
 * @swagger
 * /api/vps/{id}:
 *   get:
 *     summary: Get VPS details
 *     tags: [VPS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: VPS details retrieved successfully
 *       404:
 *         description: VPS not found
 */
router.get('/:id',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const vpsId = parseInt(req.params.id);

    if (isNaN(vpsId)) {
      throw new ValidationError('Invalid VPS ID');
    }

    const vps = await db('vps')
      .join('services', 'vps.service_id', 'services.id')
      .select(
        'vps.*',
        'services.name as service_name',
        'services.status as service_status',
        'services.plan',
        'services.billing_cycle',
        'services.next_due_date'
      )
      .where('vps.id', vpsId)
      .where('services.user_id', req.user!.userId)
      .first();

    if (!vps) {
      throw new NotFoundError('VPS not found');
    }

    res.json({
      success: true,
      data: {
        id: vps.id,
        serviceId: vps.service_id,
        serviceName: vps.service_name,
        hostname: vps.hostname,
        primaryIp: vps.primary_ip,
        additionalIps: vps.additional_ips ? JSON.parse(vps.additional_ips) : [],
        os: vps.os,
        cpu: vps.cpu,
        ram: vps.ram,
        disk: vps.disk,
        bandwidth: vps.bandwidth,
        datacenter: vps.datacenter,
        powerStatus: vps.power_status,
        plan: vps.plan,
        billingCycle: vps.billing_cycle,
        serviceStatus: vps.service_status,
        nextDueDate: vps.next_due_date,
        networkConfig: vps.network_config ? JSON.parse(vps.network_config) : null,
        backupConfig: vps.backup_config ? JSON.parse(vps.backup_config) : null,
        createdAt: vps.created_at,
        updatedAt: vps.updated_at
      }
    });
  })
);

/**
 * @swagger
 * /api/vps/{id}/power:
 *   post:
 *     summary: Control VPS power
 *     tags: [VPS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - action
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [start, stop, restart, force_stop]
 *     responses:
 *       200:
 *         description: Power action executed successfully
 */
router.post('/:id/power',
  authenticateToken,
  [
    body('action').isIn(['start', 'stop', 'restart', 'force_stop']).withMessage('Invalid power action')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const vpsId = parseInt(req.params.id);
    const { action } = req.body;

    if (isNaN(vpsId)) {
      throw new ValidationError('Invalid VPS ID');
    }

    // Verify VPS ownership
    const vps = await db('vps')
      .join('services', 'vps.service_id', 'services.id')
      .select('vps.id', 'vps.hostname', 'vps.power_status', 'services.status as service_status')
      .where('vps.id', vpsId)
      .where('services.user_id', req.user!.userId)
      .first();

    if (!vps) {
      throw new NotFoundError('VPS not found');
    }

    if (vps.service_status === 'suspended') {
      throw new AuthorizationError('Cannot control power of suspended VPS');
    }

    // Simulate power action (in real implementation, this would call the hypervisor API)
    let newPowerStatus = vps.power_status;
    
    switch (action) {
      case 'start':
        if (vps.power_status === 'offline') {
          newPowerStatus = 'online';
        }
        break;
      case 'stop':
      case 'force_stop':
        if (vps.power_status === 'online') {
          newPowerStatus = 'offline';
        }
        break;
      case 'restart':
        // For restart, we'll keep it as online but log the action
        newPowerStatus = 'online';
        break;
    }

    // Update power status
    await db('vps')
      .where({ id: vpsId })
      .update({
        power_status: newPowerStatus,
        updated_at: new Date()
      });

    logger.info(`VPS power action: ${action} on ${vps.hostname} by user ${req.user!.email}`);

    res.json({
      success: true,
      message: `Power ${action} executed successfully`,
      data: {
        powerStatus: newPowerStatus
      }
    });
  })
);

/**
 * @swagger
 * /api/vps/{id}/rebuild:
 *   post:
 *     summary: Rebuild VPS
 *     tags: [VPS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - os
 *             properties:
 *               os:
 *                 type: string
 *               hostname:
 *                 type: string
 *     responses:
 *       200:
 *         description: VPS rebuild initiated successfully
 */
router.post('/:id/rebuild',
  authenticateToken,
  [
    body('os').notEmpty().withMessage('Operating system is required'),
    body('hostname').optional().trim().isLength({ min: 1 }).withMessage('Hostname cannot be empty')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const vpsId = parseInt(req.params.id);
    const { os, hostname } = req.body;

    if (isNaN(vpsId)) {
      throw new ValidationError('Invalid VPS ID');
    }

    // Verify VPS ownership
    const vps = await db('vps')
      .join('services', 'vps.service_id', 'services.id')
      .select('vps.id', 'vps.hostname', 'services.status as service_status')
      .where('vps.id', vpsId)
      .where('services.user_id', req.user!.userId)
      .first();

    if (!vps) {
      throw new NotFoundError('VPS not found');
    }

    if (vps.service_status === 'suspended') {
      throw new AuthorizationError('Cannot rebuild suspended VPS');
    }

    // Generate new root password
    const newRootPassword = generateSecurePassword(16);

    // Update VPS with new OS and password
    const updateData: any = {
      os,
      root_password: newRootPassword,
      power_status: 'offline', // VPS will be offline during rebuild
      updated_at: new Date()
    };

    if (hostname) {
      updateData.hostname = hostname;
    }

    await db('vps')
      .where({ id: vpsId })
      .update(updateData);

    logger.info(`VPS rebuild initiated: ${vps.hostname} -> ${os} by user ${req.user!.email}`);

    res.json({
      success: true,
      message: 'VPS rebuild initiated successfully',
      data: {
        newRootPassword,
        estimatedTime: '10-15 minutes'
      }
    });
  })
);

/**
 * @swagger
 * /api/vps/{id}/stats:
 *   get:
 *     summary: Get VPS resource statistics
 *     tags: [VPS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d, 30d]
 *           default: 24h
 *     responses:
 *       200:
 *         description: VPS statistics retrieved successfully
 */
router.get('/:id/stats',
  authenticateToken,
  [
    query('period').optional().isIn(['1h', '6h', '24h', '7d', '30d']).withMessage('Invalid period')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const vpsId = parseInt(req.params.id);
    const period = req.query.period as string || '24h';

    if (isNaN(vpsId)) {
      throw new ValidationError('Invalid VPS ID');
    }

    // Verify VPS ownership
    const vps = await db('vps')
      .join('services', 'vps.service_id', 'services.id')
      .select('vps.id', 'vps.hostname', 'vps.cpu', 'vps.ram', 'vps.disk', 'vps.bandwidth')
      .where('vps.id', vpsId)
      .where('services.user_id', req.user!.userId)
      .first();

    if (!vps) {
      throw new NotFoundError('VPS not found');
    }

    // Generate mock statistics (in real implementation, this would fetch from monitoring system)
    const generateMockStats = (period: string) => {
      const now = new Date();
      const dataPoints = period === '1h' ? 12 : period === '6h' ? 36 : period === '24h' ? 24 : period === '7d' ? 168 : 720;
      const interval = period === '1h' ? 5 : period === '6h' ? 10 : period === '24h' ? 60 : period === '7d' ? 60 : 60;

      const stats = [];
      for (let i = dataPoints - 1; i >= 0; i--) {
        const timestamp = new Date(now.getTime() - (i * interval * 60 * 1000));
        stats.push({
          timestamp: timestamp.toISOString(),
          cpu: Math.random() * 100,
          memory: Math.random() * 100,
          disk: Math.random() * 100,
          network: {
            in: Math.random() * 1000000,
            out: Math.random() * 1000000
          }
        });
      }
      return stats;
    };

    const stats = generateMockStats(period);

    res.json({
      success: true,
      data: {
        vpsId,
        hostname: vps.hostname,
        period,
        resources: {
          cpu: vps.cpu,
          ram: vps.ram,
          disk: vps.disk,
          bandwidth: vps.bandwidth
        },
        statistics: stats
      }
    });
  })
);

/**
 * @swagger
 * /api/vps/{id}/vnc:
 *   get:
 *     summary: Get VNC access information
 *     tags: [VPS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: VNC access information retrieved successfully
 */
router.get('/:id/vnc',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const vpsId = parseInt(req.params.id);

    if (isNaN(vpsId)) {
      throw new ValidationError('Invalid VPS ID');
    }

    // Verify VPS ownership
    const vps = await db('vps')
      .join('services', 'vps.service_id', 'services.id')
      .select('vps.id', 'vps.hostname', 'vps.primary_ip', 'vps.vnc_password', 'vps.power_status')
      .where('vps.id', vpsId)
      .where('services.user_id', req.user!.userId)
      .first();

    if (!vps) {
      throw new NotFoundError('VPS not found');
    }

    // Generate VNC access URL (in real implementation, this would be a secure token-based URL)
    const vncUrl = `https://vnc.datawagon.com/vnc.html?host=${vps.primary_ip}&port=5900&password=${vps.vnc_password}`;

    res.json({
      success: true,
      data: {
        vpsId,
        hostname: vps.hostname,
        powerStatus: vps.power_status,
        vnc: {
          url: vncUrl,
          host: vps.primary_ip,
          port: 5900,
          password: vps.vnc_password,
          available: vps.power_status === 'online'
        }
      }
    });
  })
);

/**
 * @swagger
 * /api/vps/{id}/console:
 *   get:
 *     summary: Get console access information
 *     tags: [VPS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Console access information retrieved successfully
 */
router.get('/:id/console',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const vpsId = parseInt(req.params.id);

    if (isNaN(vpsId)) {
      throw new ValidationError('Invalid VPS ID');
    }

    // Verify VPS ownership
    const vps = await db('vps')
      .join('services', 'vps.service_id', 'services.id')
      .select('vps.id', 'vps.hostname', 'vps.primary_ip', 'vps.root_password', 'vps.power_status')
      .where('vps.id', vpsId)
      .where('services.user_id', req.user!.userId)
      .first();

    if (!vps) {
      throw new NotFoundError('VPS not found');
    }

    res.json({
      success: true,
      data: {
        vpsId,
        hostname: vps.hostname,
        powerStatus: vps.power_status,
        console: {
          ip: vps.primary_ip,
          username: 'root',
          password: vps.root_password,
          available: vps.power_status === 'online'
        }
      }
    });
  })
);

export default router;