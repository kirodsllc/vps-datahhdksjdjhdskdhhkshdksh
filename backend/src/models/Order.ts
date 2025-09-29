import db from '@/config/database';

export interface Order {
  id: number;
  user_id: number;
  order_number: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled' | 'failed';
  total_amount: string;
  currency: string;
  payment_method?: string;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_reference?: string;
  items: any;
  billing_address?: any;
  notes?: string;
  created_at: Date;
  updated_at: Date;
  completed_at?: Date;
}

export interface CreateOrderData {
  user_id: number;
  items: OrderItem[];
  billing_address?: BillingAddress;
  payment_method?: string;
  notes?: string;
}

export interface OrderItem {
  type: 'vps' | 'dedicated' | 'shared_hosting' | 'domain' | 'ssl';
  name: string;
  plan: string;
  quantity: number;
  price: number;
  billing_cycle: 'monthly' | 'quarterly' | 'semi_annually' | 'annually';
  config?: any;
}

export interface BillingAddress {
  first_name: string;
  last_name: string;
  company?: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface UpdateOrderData {
  status?: 'pending' | 'processing' | 'completed' | 'cancelled' | 'failed';
  payment_status?: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_method?: string;
  payment_reference?: string;
  notes?: string;
}

export class OrderModel {
  /**
   * Find order by ID
   */
  static async findById(id: number): Promise<Order | null> {
    const order = await db('orders').where({ id }).first();
    return order || null;
  }

  /**
   * Find order by order number
   */
  static async findByOrderNumber(orderNumber: string): Promise<Order | null> {
    const order = await db('orders').where({ order_number: orderNumber }).first();
    return order || null;
  }

  /**
   * Find order by ID and user
   */
  static async findByIdAndUser(id: number, userId: number): Promise<Order | null> {
    const order = await db('orders').where({ id, user_id: userId }).first();
    return order || null;
  }

  /**
   * Create a new order
   */
  static async create(orderData: CreateOrderData): Promise<Order> {
    // Calculate total amount
    const totalAmount = orderData.items.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);

    // Generate order number
    const orderNumber = await this.generateOrderNumber();

    const [orderId] = await db('orders').insert({
      user_id: orderData.user_id,
      order_number: orderNumber,
      status: 'pending',
      total_amount: totalAmount.toFixed(2),
      currency: 'USD',
      payment_method: orderData.payment_method,
      payment_status: 'pending',
      items: JSON.stringify(orderData.items),
      billing_address: orderData.billing_address ? JSON.stringify(orderData.billing_address) : null,
      notes: orderData.notes,
      created_at: new Date(),
      updated_at: new Date()
    });

    const order = await this.findById(orderId);
    if (!order) {
      throw new Error('Failed to create order');
    }

    return order;
  }

  /**
   * Update order
   */
  static async update(id: number, orderData: UpdateOrderData): Promise<Order | null> {
    const updateData: any = { ...orderData };
    
    if (orderData.status === 'completed' && !updateData.completed_at) {
      updateData.completed_at = new Date();
    }

    updateData.updated_at = new Date();

    await db('orders').where({ id }).update(updateData);
    return this.findById(id);
  }

  /**
   * Get orders for a user with pagination and filters
   */
  static async getUserOrders(userId: number, options: {
    page?: number;
    limit?: number;
    status?: string;
    payment_status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}): Promise<{
    orders: Order[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }> {
    const {
      page = 1,
      limit = 20,
      status,
      payment_status,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options;

    const offset = (page - 1) * limit;

    let query = db('orders').where({ user_id: userId });

    // Apply filters
    if (status) {
      query = query.where('status', status);
    }

    if (payment_status) {
      query = query.where('payment_status', payment_status);
    }

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');
    const total = parseInt(count as string);

    // Get paginated results
    const orders = await query
      .orderBy(sortBy, sortOrder)
      .limit(limit)
      .offset(offset);

    // Parse JSON fields
    orders.forEach(order => {
      if (order.items) {
        order.items = JSON.parse(order.items);
      }
      if (order.billing_address) {
        order.billing_address = JSON.parse(order.billing_address);
      }
    });

    return {
      orders,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
  }

  /**
   * Get all orders with pagination and filters (admin)
   */
  static async getOrders(options: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    payment_status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}): Promise<{
    orders: any[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }> {
    const {
      page = 1,
      limit = 20,
      search,
      status,
      payment_status,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options;

    const offset = (page - 1) * limit;

    let query = db('orders')
      .select(
        'orders.*',
        'users.email as user_email',
        'users.first_name as user_first_name',
        'users.last_name as user_last_name'
      )
      .leftJoin('users', 'orders.user_id', 'users.id');

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('orders.order_number', 'like', `%${search}%`)
          .orWhere('users.email', 'like', `%${search}%`)
          .orWhere('users.first_name', 'like', `%${search}%`)
          .orWhere('users.last_name', 'like', `%${search}%`);
      });
    }

    if (status) {
      query = query.where('orders.status', status);
    }

    if (payment_status) {
      query = query.where('orders.payment_status', payment_status);
    }

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('orders.id as count');
    const total = parseInt(count as string);

    // Get paginated results
    const orders = await query
      .orderBy(`orders.${sortBy}`, sortOrder)
      .limit(limit)
      .offset(offset);

    // Parse JSON fields
    orders.forEach(order => {
      if (order.items) {
        order.items = JSON.parse(order.items);
      }
      if (order.billing_address) {
        order.billing_address = JSON.parse(order.billing_address);
      }
    });

    return {
      orders,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
  }

  /**
   * Process order payment
   */
  static async processPayment(id: number, paymentData: {
    payment_method: string;
    payment_reference?: string;
    success: boolean;
  }): Promise<{
    success: boolean;
    message: string;
    order?: Order;
  }> {
    const order = await this.findById(id);
    if (!order) {
      return { success: false, message: 'Order not found' };
    }

    if (order.payment_status === 'paid') {
      return { success: false, message: 'Order already paid' };
    }

    if (order.status === 'cancelled') {
      return { success: false, message: 'Cannot process payment for cancelled order' };
    }

    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 1000));

    if (paymentData.success) {
      // Payment successful
      const updatedOrder = await this.update(id, {
        status: 'processing',
        payment_status: 'paid',
        payment_method: paymentData.payment_method,
        payment_reference: paymentData.payment_reference
      });

      // Create services for the order items
      if (updatedOrder) {
        await this.createServicesFromOrder(updatedOrder);
        
        // Mark order as completed
        await this.update(id, { status: 'completed' });
      }

      return {
        success: true,
        message: 'Payment processed successfully',
        order: updatedOrder || undefined
      };
    } else {
      // Payment failed
      const updatedOrder = await this.update(id, {
        status: 'failed',
        payment_status: 'failed',
        payment_method: paymentData.payment_method,
        payment_reference: paymentData.payment_reference
      });

      return {
        success: false,
        message: 'Payment processing failed',
        order: updatedOrder || undefined
      };
    }
  }

  /**
   * Cancel order
   */
  static async cancel(id: number, reason?: string): Promise<Order | null> {
    const order = await this.findById(id);
    if (!order) {
      return null;
    }

    if (order.status === 'completed') {
      throw new Error('Cannot cancel completed order');
    }

    if (order.payment_status === 'paid') {
      throw new Error('Cannot cancel paid order without refund');
    }

    return this.update(id, {
      status: 'cancelled',
      notes: reason ? `Cancelled: ${reason}` : 'Order cancelled'
    });
  }

  /**
   * Get order statistics
   */
  static async getStats(): Promise<{
    total: number;
    pending: number;
    processing: number;
    completed: number;
    cancelled: number;
    failed: number;
    revenue: {
      total: number;
      thisMonth: number;
      lastMonth: number;
    };
    averageOrderValue: number;
  }> {
    const stats = await db('orders')
      .select('status', 'payment_status', 'total_amount', 'created_at')
      .count('* as count')
      .groupBy('status');

    const summary = {
      total: 0,
      pending: 0,
      processing: 0,
      completed: 0,
      cancelled: 0,
      failed: 0,
      revenue: {
        total: 0,
        thisMonth: 0,
        lastMonth: 0
      },
      averageOrderValue: 0
    };

    // Calculate revenue
    const revenueStats = await db('orders')
      .select('total_amount', 'created_at')
      .where('payment_status', 'paid');

    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    let totalRevenue = 0;
    let thisMonthRevenue = 0;
    let lastMonthRevenue = 0;

    revenueStats.forEach(order => {
      const amount = parseFloat(order.total_amount);
      const orderDate = new Date(order.created_at);
      
      totalRevenue += amount;
      
      if (orderDate >= thisMonthStart) {
        thisMonthRevenue += amount;
      } else if (orderDate >= lastMonthStart && orderDate <= lastMonthEnd) {
        lastMonthRevenue += amount;
      }
    });

    summary.revenue.total = totalRevenue;
    summary.revenue.thisMonth = thisMonthRevenue;
    summary.revenue.lastMonth = lastMonthRevenue;

    // Calculate order counts
    stats.forEach(stat => {
      const count = parseInt(stat.count as string);
      summary.total += count;
      
      // Handle status counts safely
      const status = stat.status as keyof Omit<typeof summary, 'total' | 'revenue' | 'averageOrderValue'>;
      if (status in summary && typeof summary[status] === 'number') {
        (summary[status] as number) += count;
      }
    });

    // Calculate average order value
    if (summary.total > 0) {
      summary.averageOrderValue = totalRevenue / revenueStats.length;
    }

    return summary;
  }

  /**
   * Generate unique order number
   */
  private static async generateOrderNumber(): Promise<string> {
    const prefix = 'DW';
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    
    let orderNumber = `${prefix}${timestamp}${random}`;
    
    // Ensure uniqueness
    let exists = await this.findByOrderNumber(orderNumber);
    let counter = 1;
    
    while (exists) {
      orderNumber = `${prefix}${timestamp}${random}${counter}`;
      exists = await this.findByOrderNumber(orderNumber);
      counter++;
    }
    
    return orderNumber;
  }

  /**
   * Create services from order items
   */
  private static async createServicesFromOrder(order: Order): Promise<void> {
    const { ServiceModel } = await import('./Service');
    const { VPSModel } = await import('./VPS');
    const { generateApiKey, generateSecurePassword } = await import('@/utils/auth');
    
    const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
    
    for (const item of items) {
      // Create service
      const service = await ServiceModel.create({
        user_id: order.user_id,
        name: item.name,
        type: item.type,
        plan: item.plan,
        price: item.price,
        billing_cycle: item.billing_cycle,
        config: item.config
      });

      // If it's a VPS, create VPS instance
      if (item.type === 'vps' && service) {
        const config = item.config || {};
        
        await VPSModel.create({
          service_id: service.id,
          hostname: config.hostname || `vps-${service.id}`,
          primary_ip: config.primary_ip || this.generateIP(),
          os: config.os || 'Ubuntu 22.04',
          cpu_cores: config.cpu_cores || 1,
          ram_mb: config.ram_mb || 1024,
          disk_gb: config.disk_gb || 25,
          bandwidth_gb: config.bandwidth_gb || 1000,
          datacenter: config.datacenter || 'US-East',
          vnc_password: generateSecurePassword(8),
        root_password: generateSecurePassword(12)
        });
      }
    }
  }

  /**
   * Generate random IP address (for demo purposes)
   */
  private static generateIP(): string {
    return `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
  }

  /**
   * Delete order (hard delete)
   */
  static async delete(id: number): Promise<boolean> {
    const deleted = await db('orders').where({ id }).del();
    return deleted > 0;
  }

  /**
   * Get recent orders
   */
  static async getRecentOrders(limit: number = 10): Promise<any[]> {
    return db('orders')
      .select(
        'orders.*',
        'users.email as user_email',
        'users.first_name as user_first_name',
        'users.last_name as user_last_name'
      )
      .leftJoin('users', 'orders.user_id', 'users.id')
      .orderBy('orders.created_at', 'desc')
      .limit(limit);
  }
}