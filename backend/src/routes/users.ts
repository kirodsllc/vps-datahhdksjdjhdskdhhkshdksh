import express, { Request, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { authenticateToken, requireAdmin, requireAdminOrReseller } from '@/middleware/auth';
import { asyncHandler, ValidationError, NotFoundError, ConflictError, AuthorizationError } from '@/middleware/errorHandler';
import { formatValidationErrors } from '@/middleware/errorHandler';
import { hashPassword, generateApiKey, validatePasswordStrength } from '@/utils/auth';
import { logger } from '@/utils/logger';
import db from '@/config/database';

const router = express.Router();

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/profile', 
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const user = await db('users')
      .select('id', 'email', 'first_name', 'last_name', 'company', 'phone', 'role', 'balance', 'status', 'created_at', 'last_login_at')
      .where({ id: req.user!.userId })
      .first();

    if (!user) {
      throw new NotFoundError('User not found');
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        company: user.company,
        phone: user.phone,
        role: user.role,
        balance: parseFloat(user.balance),
        status: user.status,
        createdAt: user.created_at,
        lastLoginAt: user.last_login_at
      }
    });
  })
);

/**
 * @swagger
 * /api/users/profile:
 *   put:
 *     summary: Update user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               company:
 *                 type: string
 *               phone:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
router.put('/profile',
  authenticateToken,
  [
    body('firstName').optional().trim().isLength({ min: 1 }).withMessage('First name cannot be empty'),
    body('lastName').optional().trim().isLength({ min: 1 }).withMessage('Last name cannot be empty'),
    body('company').optional().trim(),
    body('phone').optional().trim()
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const { firstName, lastName, company, phone } = req.body;
    const updateData: any = {};

    if (firstName !== undefined) updateData.first_name = firstName;
    if (lastName !== undefined) updateData.last_name = lastName;
    if (company !== undefined) updateData.company = company;
    if (phone !== undefined) updateData.phone = phone;

    if (Object.keys(updateData).length === 0) {
      throw new ValidationError('No valid fields to update');
    }

    updateData.updated_at = new Date();

    await db('users')
      .where({ id: req.user!.userId })
      .update(updateData);

    logger.info(`User profile updated: ${req.user!.email}`);

    res.json({
      success: true,
      message: 'Profile updated successfully'
    });
  })
);

/**
 * @swagger
 * /api/users/change-password:
 *   put:
 *     summary: Change user password
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *     responses:
 *       200:
 *         description: Password changed successfully
 */
router.put('/change-password',
  authenticateToken,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const { currentPassword, newPassword } = req.body;

    // Validate new password strength
    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      throw new ValidationError(passwordValidation.errors.join(', '));
    }

    // Get current user with password
    const user = await db('users')
      .select('id', 'password')
      .where({ id: req.user!.userId })
      .first();

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Verify current password
    const { comparePassword } = await import('@/utils/auth');
    const isValidPassword = await comparePassword(currentPassword, user.password);
    if (!isValidPassword) {
      throw new ValidationError('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password
    await db('users')
      .where({ id: user.id })
      .update({
        password: hashedPassword,
        updated_at: new Date()
      });

    logger.info(`Password changed for user: ${req.user!.email}`);

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  })
);

/**
 * @swagger
 * /api/users/api-key:
 *   get:
 *     summary: Get user API key
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: API key retrieved successfully
 */
router.get('/api-key',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const user = await db('users')
      .select('api_key')
      .where({ id: req.user!.userId })
      .first();

    if (!user) {
      throw new NotFoundError('User not found');
    }

    res.json({
      success: true,
      data: {
        apiKey: user.api_key
      }
    });
  })
);

/**
 * @swagger
 * /api/users/api-key/regenerate:
 *   post:
 *     summary: Regenerate user API key
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: API key regenerated successfully
 */
router.post('/api-key/regenerate',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const newApiKey = generateApiKey();

    await db('users')
      .where({ id: req.user!.userId })
      .update({
        api_key: newApiKey,
        updated_at: new Date()
      });

    logger.info(`API key regenerated for user: ${req.user!.email}`);

    res.json({
      success: true,
      message: 'API key regenerated successfully',
      data: {
        apiKey: newApiKey
      }
    });
  })
);

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Get all users (Admin only)
 *     tags: [Users]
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
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [user, reseller, admin]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, suspended]
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 */
router.get('/',
  authenticateToken,
  requireAdminOrReseller,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('search').optional().trim(),
    query('role').optional().isIn(['user', 'reseller', 'admin']).withMessage('Invalid role'),
    query('status').optional().isIn(['active', 'inactive', 'suspended']).withMessage('Invalid status')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = req.query.search as string;
    const role = req.query.role as string;
    const status = req.query.status as string;
    const offset = (page - 1) * limit;

    let query = db('users')
      .select('id', 'email', 'first_name', 'last_name', 'company', 'role', 'status', 'balance', 'created_at', 'last_login_at');

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('email', 'like', `%${search}%`)
          .orWhere('first_name', 'like', `%${search}%`)
          .orWhere('last_name', 'like', `%${search}%`)
          .orWhere('company', 'like', `%${search}%`);
      });
    }

    if (role) {
      query = query.where('role', role);
    }

    if (status) {
      query = query.where('status', status);
    }

    // If user is reseller, only show their own customers
    if (req.user!.role === 'reseller') {
      query = query.where('role', 'user');
    }

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');
    const total = parseInt(count as string);

    // Get paginated results
    const users = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: {
        users: users.map(user => ({
          ...user,
          balance: parseFloat(user.balance)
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
 * /api/users/{id}:
 *   get:
 *     summary: Get user by ID (Admin only)
 *     tags: [Users]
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
 *         description: User retrieved successfully
 *       404:
 *         description: User not found
 */
router.get('/:id',
  authenticateToken,
  requireAdminOrReseller,
  asyncHandler(async (req: Request, res: Response) => {
    const userId = parseInt(req.params.id);

    if (isNaN(userId)) {
      throw new ValidationError('Invalid user ID');
    }

    let query = db('users')
      .select('id', 'email', 'first_name', 'last_name', 'company', 'phone', 'role', 'status', 'balance', 'created_at', 'last_login_at')
      .where({ id: userId });

    // If user is reseller, only allow access to their customers
    if (req.user!.role === 'reseller') {
      query = query.where('role', 'user');
    }

    const user = await query.first();

    if (!user) {
      throw new NotFoundError('User not found');
    }

    res.json({
      success: true,
      data: {
        ...user,
        balance: parseFloat(user.balance)
      }
    });
  })
);

/**
 * @swagger
 * /api/users/{id}/status:
 *   put:
 *     summary: Update user status (Admin only)
 *     tags: [Users]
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
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [active, inactive, suspended]
 *     responses:
 *       200:
 *         description: User status updated successfully
 */
router.put('/:id/status',
  authenticateToken,
  requireAdmin,
  [
    body('status').isIn(['active', 'inactive', 'suspended']).withMessage('Invalid status')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const userId = parseInt(req.params.id);
    const { status } = req.body;

    if (isNaN(userId)) {
      throw new ValidationError('Invalid user ID');
    }

    // Prevent admin from changing their own status
    if (userId === req.user!.userId) {
      throw new AuthorizationError('Cannot change your own status');
    }

    const user = await db('users').where({ id: userId }).first();
    if (!user) {
      throw new NotFoundError('User not found');
    }

    await db('users')
      .where({ id: userId })
      .update({
        status,
        updated_at: new Date()
      });

    logger.info(`User status updated: ${user.email} -> ${status} by ${req.user!.email}`);

    res.json({
      success: true,
      message: 'User status updated successfully'
    });
  })
);

export default router;