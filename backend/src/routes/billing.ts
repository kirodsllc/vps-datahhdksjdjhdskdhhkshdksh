import express, { Request, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { authenticateToken, requireAdminOrReseller } from '@/middleware/auth';
import { asyncHandler, ValidationError, NotFoundError, ConflictError, AuthorizationError } from '@/middleware/errorHandler';
import { formatValidationErrors } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { InvoiceModel, CreateInvoiceData } from '@/models/Invoice';
import db from '@/config/database';

const router = express.Router();

/**
 * @swagger
 * /api/billing/invoices:
 *   get:
 *     summary: Get user invoices
 *     tags: [Billing]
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
 *           enum: [draft, sent, paid, overdue, cancelled]
 *     responses:
 *       200:
 *         description: Invoices retrieved successfully
 */
router.get('/invoices',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('status').optional().isIn(['draft', 'sent', 'paid', 'overdue', 'cancelled']).withMessage('Invalid status')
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

    let query = db('invoices')
      .where('user_id', req.user!.userId);

    if (status) {
      query = query.where('status', status);
    }

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');
    const total = parseInt(count as string);

    // Get paginated results
    const invoices = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: {
        invoices: invoices.map(invoice => ({
          ...invoice,
          subtotal: typeof invoice.subtotal === 'string' ? parseFloat(invoice.subtotal) : invoice.subtotal,
          tax_amount: typeof invoice.tax_amount === 'string' ? parseFloat(invoice.tax_amount) : invoice.tax_amount,
          total_amount: typeof invoice.total_amount === 'string' ? parseFloat(invoice.total_amount) : invoice.total_amount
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
 * /api/billing/invoices/{id}:
 *   get:
 *     summary: Get invoice details
 *     tags: [Billing]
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
 *         description: Invoice details retrieved successfully
 *       404:
 *         description: Invoice not found
 */
router.get('/invoices/:id',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const invoiceId = parseInt(req.params.id);

    if (isNaN(invoiceId)) {
      throw new ValidationError('Invalid invoice ID');
    }

    const invoice = await InvoiceModel.findById(invoiceId);

    if (!invoice) {
      throw new NotFoundError('Invoice not found');
    }

    // Check if user owns this invoice or is admin
    if (invoice.user_id !== req.user!.userId && req.user!.role !== 'admin') {
      throw new AuthorizationError('Access denied');
    }

    res.json({
      success: true,
      data: {
        ...invoice,
        subtotal: typeof invoice.subtotal === 'string' ? parseFloat(invoice.subtotal) : invoice.subtotal,
        tax_amount: typeof invoice.tax_amount === 'string' ? parseFloat(invoice.tax_amount) : invoice.tax_amount,
        total_amount: typeof invoice.total_amount === 'string' ? parseFloat(invoice.total_amount) : invoice.total_amount
      }
    });
  })
);

/**
 * @swagger
 * /api/billing/invoices/{id}/pay:
 *   post:
 *     summary: Pay invoice
 *     tags: [Billing]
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
 *               - payment_method
 *             properties:
 *               payment_method:
 *                 type: string
 *                 enum: [credit_card, paypal, bank_transfer, crypto]
 *               payment_reference:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment processed successfully
 */
router.post('/invoices/:id/pay',
  authenticateToken,
  [
    body('payment_method').isIn(['credit_card', 'paypal', 'bank_transfer', 'crypto']).withMessage('Invalid payment method'),
    body('payment_reference').optional().trim()
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const invoiceId = parseInt(req.params.id);
    const { payment_method, payment_reference } = req.body;

    if (isNaN(invoiceId)) {
      throw new ValidationError('Invalid invoice ID');
    }

    const invoice = await InvoiceModel.findById(invoiceId);

    if (!invoice) {
      throw new NotFoundError('Invoice not found');
    }

    // Check if user owns this invoice
    if (invoice.user_id !== req.user!.userId) {
      throw new AuthorizationError('Access denied');
    }

    if (invoice.status === 'paid') {
      throw new ConflictError('Invoice is already paid');
    }

    if (invoice.status === 'cancelled') {
      throw new ConflictError('Cannot pay cancelled invoice');
    }

    // Process payment (in real implementation, this would integrate with payment gateway)
    const updatedInvoice = await InvoiceModel.updateStatus(invoiceId, 'paid');

    // Note: In a real implementation, payment processing would be handled by a payment gateway
    // The user balance would only be affected if they're paying from their prepaid balance
    // For external payments (credit card, PayPal, etc.), the balance should remain unchanged

    logger.info(`Invoice ${invoice.invoice_number} paid by user ${req.user!.email} via ${payment_method}`);

    res.json({
      success: true,
      message: 'Payment processed successfully',
      data: {
        invoice: {
          ...updatedInvoice,
          subtotal: typeof updatedInvoice!.subtotal === 'string' ? parseFloat(updatedInvoice!.subtotal) : updatedInvoice!.subtotal,
          tax_amount: typeof updatedInvoice!.tax_amount === 'string' ? parseFloat(updatedInvoice!.tax_amount) : updatedInvoice!.tax_amount,
          total_amount: typeof updatedInvoice!.total_amount === 'string' ? parseFloat(updatedInvoice!.total_amount) : updatedInvoice!.total_amount
        }
      }
    });
  })
);

/**
 * @swagger
 * /api/billing/orders:
 *   get:
 *     summary: Get user orders
 *     tags: [Billing]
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
 *           enum: [pending, processing, completed, cancelled, failed]
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
 */
router.get('/orders',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('status').optional().isIn(['pending', 'processing', 'completed', 'cancelled', 'failed']).withMessage('Invalid status')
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

    let query = db('orders')
      .where('user_id', req.user!.userId);

    if (status) {
      query = query.where('status', status);
    }

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');
    const total = parseInt(count as string);

    // Get paginated results
    const orders = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: {
        orders: orders.map(order => ({
          ...order,
          subtotal: typeof order.subtotal === 'string' ? parseFloat(order.subtotal) : order.subtotal,
          tax_amount: typeof order.tax_amount === 'string' ? parseFloat(order.tax_amount) : order.tax_amount,
          total_amount: typeof order.total_amount === 'string' ? parseFloat(order.total_amount) : order.total_amount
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
 * /api/billing/orders/{id}:
 *   get:
 *     summary: Get order details
 *     tags: [Billing]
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
 *         description: Order details retrieved successfully
 *       404:
 *         description: Order not found
 */
router.get('/orders/:id',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const orderId = parseInt(req.params.id);

    if (isNaN(orderId)) {
      throw new ValidationError('Invalid order ID');
    }

    const order = await db('orders')
      .where('id', orderId)
      .where('user_id', req.user!.userId)
      .first();

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    res.json({
      success: true,
      data: {
        ...order,
        subtotal: typeof order.subtotal === 'string' ? parseFloat(order.subtotal) : order.subtotal,
        tax_amount: typeof order.tax_amount === 'string' ? parseFloat(order.tax_amount) : order.tax_amount,
        total_amount: typeof order.total_amount === 'string' ? parseFloat(order.total_amount) : order.total_amount
      }
    });
  })
);

/**
 * @swagger
 * /api/billing/balance:
 *   get:
 *     summary: Get user account balance
 *     tags: [Billing]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Account balance retrieved successfully
 */
router.get('/balance',
  authenticateToken,
  asyncHandler(async (req: Request, res: Response) => {
    const user = await db('users')
      .select('balance')
      .where('id', req.user!.userId)
      .first();

    if (!user) {
      throw new NotFoundError('User not found');
    }

    res.json({
      success: true,
      data: {
        balance: parseFloat(user.balance)
      }
    });
  })
);

/**
 * @swagger
 * /api/billing/balance/add:
 *   post:
 *     summary: Add funds to account balance
 *     tags: [Billing]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - payment_method
 *             properties:
 *               amount:
 *                 type: number
 *                 minimum: 1
 *               payment_method:
 *                 type: string
 *                 enum: [credit_card, paypal, bank_transfer, crypto]
 *     responses:
 *       200:
 *         description: Funds added successfully
 */
router.post('/balance/add',
  authenticateToken,
  [
    body('amount').isFloat({ min: 1 }).withMessage('Amount must be at least 1'),
    body('payment_method').isIn(['credit_card', 'paypal', 'bank_transfer', 'crypto']).withMessage('Invalid payment method')
  ],
  asyncHandler(async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ValidationError(formatValidationErrors(errors.array()));
    }

    const { amount, payment_method } = req.body;

    // Process payment (in real implementation, this would integrate with payment gateway)
    await db('users')
      .where('id', req.user!.userId)
      .increment('balance', amount);

    logger.info(`User ${req.user!.email} added $${amount} to balance via ${payment_method}`);

    res.json({
      success: true,
      message: 'Funds added successfully',
      data: {
        amount: parseFloat(amount),
        payment_method
      }
    });
  })
);

export default router;