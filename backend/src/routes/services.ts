import express, { Request, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { authenticateToken, requireAdminOrReseller } from '@/middleware/auth';
import { asyncHandler, ValidationError, NotFoundError, ConflictError } from '@/middleware/errorHandler';
import { formatValidationErrors } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';
import db from '@/config/database';

const router = express.Router();

/**
 * @swagger
 * /api/services:
 *   get:
 *     summary: Get user's services
 *     tags: [Services]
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
 *         name: type
 *         schema:
 *           type: string
 *           enum: [vps, dedicated, shared_hosting, domain, ssl]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, suspended, cancelled, pending]
 *     responses:
 *       200:
 *         description: Services retrieved successfully
 */
router.get('/',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('type').optional().isIn(['vps', 'dedicated', 'shared_hosting', 'domain', 'ssl']).withMessage('Invalid service type'),
    query('status').optional().isIn(['active', 'suspended', 'cancelled', 'pending']).withMessage('Invalid status')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const type = req.query.type as string;
    const status = req.query.status as string;
    const offset = (page - 1) * limit;

    let query = db('services')
      .select('*')
      .where('user_id', req.user!.userId);

    if (type) {
      query = query.where('type', type);
    }

    if (status) {
      query = query.where('status', status);
    }

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');
    const total = parseInt(count as string);

    // Get paginated results
    const services = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: {
        services: services.map(service => ({
          ...service,
          price: parseFloat(service.price),
          setupFee: parseFloat(service.setup_fee),
          configuration: service.configuration ? JSON.parse(service.configuration) : null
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
 * /api/services/{id}:
 *   get:
 *     summary: Get service details
 *     tags: [Services]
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
 *         description: Service details retrieved successfully
 *       404:
 *         description: Service not found
 */
router.get('/:id',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const serviceId = parseInt(req.params.id);

    if (isNaN(serviceId)) {
      throw new ValidationError('Invalid service ID');
    }

    const service = await db('services')
      .where({ id: serviceId, user_id: req.user!.userId })
      .first();

    if (!service) {
      throw new NotFoundError('Service not found');
    }

    // Get related VPS data if it's a VPS service
    let vpsData = null;
    if (service.type === 'vps') {
      vpsData = await db('vps')
        .where({ service_id: serviceId })
        .first();
    }

    res.json({
      success: true,
      data: {
        ...service,
        price: parseFloat(service.price),
        setupFee: parseFloat(service.setup_fee),
        configuration: service.configuration ? JSON.parse(service.configuration) : null,
        vps: vpsData ? {
          ...vpsData,
          additionalIps: vpsData.additional_ips ? JSON.parse(vpsData.additional_ips) : [],
          networkConfig: vpsData.network_config ? JSON.parse(vpsData.network_config) : null,
          backupConfig: vpsData.backup_config ? JSON.parse(vpsData.backup_config) : null
        } : null
      }
    });
  })
);

/**
 * @swagger
 * /api/services/{id}/cancel:
 *   post:
 *     summary: Request service cancellation
 *     tags: [Services]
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
 *               - reason
 *               - cancellationType
 *             properties:
 *               reason:
 *                 type: string
 *               cancellationType:
 *                 type: string
 *                 enum: [immediate, end_of_billing_period]
 *               feedback:
 *                 type: string
 *     responses:
 *       200:
 *         description: Cancellation request submitted successfully
 */
router.post('/:id/cancel',
  authenticateToken,
  [
    body('reason').notEmpty().withMessage('Cancellation reason is required'),
    body('cancellationType').isIn(['immediate', 'end_of_billing_period']).withMessage('Invalid cancellation type'),
    body('feedback').optional().trim()
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const serviceId = parseInt(req.params.id);
    const { reason, cancellationType, feedback } = req.body;

    if (isNaN(serviceId)) {
      throw new ValidationError('Invalid service ID');
    }

    const service = await db('services')
      .where({ id: serviceId, user_id: req.user!.userId })
      .first();

    if (!service) {
      throw new NotFoundError('Service not found');
    }

    if (service.status === 'cancelled') {
      throw new ValidationError('Service is already cancelled');
    }

    // Create cancellation record
    const cancellationData = {
      service_id: serviceId,
      user_id: req.user!.userId,
      reason,
      cancellation_type: cancellationType,
      feedback: feedback || null,
      requested_at: new Date(),
      status: 'pending'
    };

    // In a real implementation, you'd have a cancellations table
    // For now, we'll update the service with cancellation info
    const updateData: any = {
      notes: JSON.stringify({
        cancellation: cancellationData,
        previous_notes: service.notes ? JSON.parse(service.notes) : null
      }),
      updated_at: new Date()
    };

    if (cancellationType === 'immediate') {
      updateData.status = 'cancelled';
      updateData.cancelled_at = new Date();
    }

    await db('services')
      .where({ id: serviceId })
      .update(updateData);

    logger.info(`Service cancellation requested: ${serviceId} by user ${req.user!.email} - ${reason}`);

    res.json({
      success: true,
      message: cancellationType === 'immediate' 
        ? 'Service cancelled immediately' 
        : 'Cancellation request submitted. Service will be cancelled at the end of billing period',
      data: {
        cancellationType,
        effectiveDate: cancellationType === 'immediate' 
          ? new Date().toISOString() 
          : service.next_due_date
      }
    });
  })
);

/**
 * @swagger
 * /api/services/{id}/suspend:
 *   post:
 *     summary: Suspend service (Admin only)
 *     tags: [Services]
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
 *               - reason
 *             properties:
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Service suspended successfully
 */
router.post('/:id/suspend',
  authenticateToken,
  requireAdminOrReseller,
  [
    body('reason').notEmpty().withMessage('Suspension reason is required')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const serviceId = parseInt(req.params.id);
    const { reason } = req.body;

    if (isNaN(serviceId)) {
      throw new ValidationError('Invalid service ID');
    }

    let query = db('services').where({ id: serviceId });

    // If user is reseller, only allow access to their customers' services
    if (req.user!.role === 'reseller') {
      const userIds = await db('users')
        .select('id')
        .where('role', 'user');
      
      query = query.whereIn('user_id', userIds.map(u => u.id));
    }

    const service = await query.first();

    if (!service) {
      throw new NotFoundError('Service not found');
    }

    if (service.status === 'suspended') {
      throw new ValidationError('Service is already suspended');
    }

    // Update service status
    const suspensionData = {
      suspended_by: req.user!.userId,
      suspended_at: new Date(),
      suspension_reason: reason
    };

    await db('services')
      .where({ id: serviceId })
      .update({
        status: 'suspended',
        notes: JSON.stringify({
          suspension: suspensionData,
          previous_notes: service.notes ? JSON.parse(service.notes) : null
        }),
        updated_at: new Date()
      });

    // If it's a VPS service, update VPS power status
    if (service.type === 'vps') {
      await db('vps')
        .where({ service_id: serviceId })
        .update({
          power_status: 'suspended',
          updated_at: new Date()
        });
    }

    logger.info(`Service suspended: ${serviceId} by ${req.user!.email} - ${reason}`);

    res.json({
      success: true,
      message: 'Service suspended successfully'
    });
  })
);

/**
 * @swagger
 * /api/services/{id}/unsuspend:
 *   post:
 *     summary: Unsuspend service (Admin only)
 *     tags: [Services]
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
 *         description: Service unsuspended successfully
 */
router.post('/:id/unsuspend',
  authenticateToken,
  requireAdminOrReseller,
  asyncHandler(async (req: Request, res: Response) => {
    const serviceId = parseInt(req.params.id);

    if (isNaN(serviceId)) {
      throw new ValidationError('Invalid service ID');
    }

    let query = db('services').where({ id: serviceId });

    // If user is reseller, only allow access to their customers' services
    if (req.user!.role === 'reseller') {
      const userIds = await db('users')
        .select('id')
        .where('role', 'user');
      
      query = query.whereIn('user_id', userIds.map(u => u.id));
    }

    const service = await query.first();

    if (!service) {
      throw new NotFoundError('Service not found');
    }

    if (service.status !== 'suspended') {
      throw new ValidationError('Service is not suspended');
    }

    // Update service status
    const unsuspensionData = {
      unsuspended_by: req.user!.userId,
      unsuspended_at: new Date()
    };

    await db('services')
      .where({ id: serviceId })
      .update({
        status: 'active',
        notes: JSON.stringify({
          unsuspension: unsuspensionData,
          previous_notes: service.notes ? JSON.parse(service.notes) : null
        }),
        updated_at: new Date()
      });

    // If it's a VPS service, restore VPS power status
    if (service.type === 'vps') {
      await db('vps')
        .where({ service_id: serviceId })
        .update({
          power_status: 'online',
          updated_at: new Date()
        });
    }

    logger.info(`Service unsuspended: ${serviceId} by ${req.user!.email}`);

    res.json({
      success: true,
      message: 'Service unsuspended successfully'
    });
  })
);

/**
 * @swagger
 * /api/services/{id}/upgrade:
 *   post:
 *     summary: Request service upgrade
 *     tags: [Services]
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
 *               - newPlan
 *             properties:
 *               newPlan:
 *                 type: string
 *               upgradeType:
 *                 type: string
 *                 enum: [immediate, next_billing_cycle]
 *                 default: immediate
 *     responses:
 *       200:
 *         description: Upgrade request submitted successfully
 */
router.post('/:id/upgrade',
  authenticateToken,
  [
    body('newPlan').notEmpty().withMessage('New plan is required'),
    body('upgradeType').optional().isIn(['immediate', 'next_billing_cycle']).withMessage('Invalid upgrade type')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const serviceId = parseInt(req.params.id);
    const { newPlan, upgradeType = 'immediate' } = req.body;

    if (isNaN(serviceId)) {
      throw new ValidationError('Invalid service ID');
    }

    const service = await db('services')
      .where({ id: serviceId, user_id: req.user!.userId })
      .first();

    if (!service) {
      throw new NotFoundError('Service not found');
    }

    if (service.status !== 'active') {
      throw new ValidationError('Can only upgrade active services');
    }

    if (service.plan === newPlan) {
      throw new ValidationError('Service is already on the requested plan');
    }

    // Create upgrade request
    const upgradeData = {
      service_id: serviceId,
      current_plan: service.plan,
      new_plan: newPlan,
      upgrade_type: upgradeType,
      requested_by: req.user!.userId,
      requested_at: new Date(),
      status: 'pending'
    };

    // Update service notes with upgrade request
    await db('services')
      .where({ id: serviceId })
      .update({
        notes: JSON.stringify({
          upgrade_request: upgradeData,
          previous_notes: service.notes ? JSON.parse(service.notes) : null
        }),
        updated_at: new Date()
      });

    logger.info(`Service upgrade requested: ${serviceId} from ${service.plan} to ${newPlan} by user ${req.user!.email}`);

    res.json({
      success: true,
      message: 'Upgrade request submitted successfully',
      data: {
        currentPlan: service.plan,
        newPlan,
        upgradeType,
        estimatedProcessingTime: '1-2 business days'
      }
    });
  })
);

/**
 * @swagger
 * /api/services/stats:
 *   get:
 *     summary: Get services statistics
 *     tags: [Services]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Services statistics retrieved successfully
 */
router.get('/stats',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const stats = await db('services')
      .select('status', 'type')
      .count('* as count')
      .where('user_id', req.user!.userId)
      .groupBy('status', 'type');

    const summary = {
      total: 0,
      active: 0,
      suspended: 0,
      cancelled: 0,
      pending: 0,
      byType: {} as Record<string, number>
    };

    stats.forEach(stat => {
      const count = parseInt(stat.count as string);
      summary.total += count;
      
      // Handle status counts safely
      const status = stat.status as keyof Omit<typeof summary, 'total' | 'byType'>;
      if (status in summary && typeof summary[status] === 'number') {
        (summary[status] as number) += count;
      }
      
      if (!summary.byType[stat.type]) {
        summary.byType[stat.type] = 0;
      }
      summary.byType[stat.type] += count;
    });

    res.json({
      success: true,
      data: summary
    });
  })
);

export default router;