import db from '@/config/database';

export interface Service {
  id: number;
  user_id: number;
  name: string;
  type: 'vps' | 'dedicated' | 'shared_hosting' | 'domain' | 'ssl';
  status: 'active' | 'suspended' | 'cancelled' | 'pending';
  plan: string;
  price: string;
  billing_cycle: 'monthly' | 'quarterly' | 'semi_annually' | 'annually';
  next_due_date: Date;
  created_at: Date;
  suspended_at?: Date;
  cancelled_at?: Date;
  notes?: string;
  config?: any;
}

export interface CreateServiceData {
  user_id: number;
  name: string;
  type: 'vps' | 'dedicated' | 'shared_hosting' | 'domain' | 'ssl';
  plan: string;
  price: number;
  billing_cycle: 'monthly' | 'quarterly' | 'semi_annually' | 'annually';
  config?: any;
  notes?: string;
}

export interface UpdateServiceData {
  name?: string;
  status?: 'active' | 'suspended' | 'cancelled' | 'pending';
  plan?: string;
  price?: number;
  billing_cycle?: 'monthly' | 'quarterly' | 'semi_annually' | 'annually';
  next_due_date?: Date;
  notes?: string;
  config?: any;
  suspended_at?: Date;
  cancelled_at?: Date;
}

export class ServiceModel {
  /**
   * Find service by ID
   */
  static async findById(id: number): Promise<Service | null> {
    const service = await db('services').where({ id }).first();
    return service || null;
  }

  /**
   * Find service by ID with user check
   */
  static async findByIdAndUser(id: number, userId: number): Promise<Service | null> {
    const service = await db('services').where({ id, user_id: userId }).first();
    return service || null;
  }

  /**
   * Create a new service
   */
  static async create(serviceData: CreateServiceData): Promise<Service> {
    // Calculate next due date based on billing cycle
    const nextDueDate = this.calculateNextDueDate(serviceData.billing_cycle);

    const [serviceId] = await db('services').insert({
      ...serviceData,
      price: serviceData.price.toString(),
      status: 'pending',
      next_due_date: nextDueDate,
      created_at: new Date()
    });

    const service = await this.findById(serviceId);
    if (!service) {
      throw new Error('Failed to create service');
    }

    return service;
  }

  /**
   * Update service
   */
  static async update(id: number, serviceData: UpdateServiceData): Promise<Service | null> {
    const updateData: any = { ...serviceData };
    
    if (serviceData.price !== undefined) {
      updateData.price = serviceData.price.toString();
    }

    if (serviceData.status === 'suspended' && !serviceData.suspended_at) {
      updateData.suspended_at = new Date();
    } else if (serviceData.status === 'cancelled' && !serviceData.cancelled_at) {
      updateData.cancelled_at = new Date();
    } else if (serviceData.status === 'active') {
      updateData.suspended_at = null;
      updateData.cancelled_at = null;
    }

    await db('services').where({ id }).update(updateData);
    return this.findById(id);
  }

  /**
   * Get services for a user with pagination and filters
   */
  static async getUserServices(userId: number, options: {
    page?: number;
    limit?: number;
    type?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}): Promise<{
    services: Service[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }> {
    const {
      page = 1,
      limit = 20,
      type,
      status,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options;

    const offset = (page - 1) * limit;

    let query = db('services').where({ user_id: userId });

    // Apply filters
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
      .orderBy(sortBy, sortOrder)
      .limit(limit)
      .offset(offset);

    return {
      services,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
  }

  /**
   * Get all services with pagination and filters (admin)
   */
  static async getServices(options: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}): Promise<{
    services: any[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }> {
    const {
      page = 1,
      limit = 20,
      search,
      type,
      status,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options;

    const offset = (page - 1) * limit;

    let query = db('services')
      .select(
        'services.*',
        'users.email as user_email',
        'users.first_name as user_first_name',
        'users.last_name as user_last_name'
      )
      .leftJoin('users', 'services.user_id', 'users.id');

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('services.name', 'like', `%${search}%`)
          .orWhere('users.email', 'like', `%${search}%`)
          .orWhere('users.first_name', 'like', `%${search}%`)
          .orWhere('users.last_name', 'like', `%${search}%`);
      });
    }

    if (type) {
      query = query.where('services.type', type);
    }

    if (status) {
      query = query.where('services.status', status);
    }

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('services.id as count');
    const total = parseInt(count as string);

    // Get paginated results
    const services = await query
      .orderBy(`services.${sortBy}`, sortOrder)
      .limit(limit)
      .offset(offset);

    return {
      services,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
  }

  /**
   * Suspend service
   */
  static async suspend(id: number, reason?: string): Promise<Service | null> {
    return this.update(id, {
      status: 'suspended',
      notes: reason ? `Suspended: ${reason}` : undefined
    });
  }

  /**
   * Unsuspend service
   */
  static async unsuspend(id: number): Promise<Service | null> {
    return this.update(id, {
      status: 'active'
    });
  }

  /**
   * Cancel service
   */
  static async cancel(id: number, immediate: boolean = false): Promise<Service | null> {
    if (immediate) {
      return this.update(id, {
        status: 'cancelled'
      });
    } else {
      // Schedule cancellation at end of billing period
      return this.update(id, {
        notes: 'Scheduled for cancellation at end of billing period'
      });
    }
  }

  /**
   * Get services due for renewal
   */
  static async getDueServices(days: number = 7): Promise<Service[]> {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + days);

    return db('services')
      .where('status', 'active')
      .where('next_due_date', '<=', dueDate)
      .orderBy('next_due_date', 'asc');
  }

  /**
   * Renew service
   */
  static async renew(id: number): Promise<Service | null> {
    const service = await this.findById(id);
    if (!service) {
      return null;
    }

    const nextDueDate = this.calculateNextDueDate(service.billing_cycle, service.next_due_date);

    return this.update(id, {
      next_due_date: nextDueDate,
      status: 'active'
    });
  }

  /**
   * Get service statistics
   */
  static async getStats(): Promise<{
    total: number;
    active: number;
    suspended: number;
    cancelled: number;
    pending: number;
    byType: Record<string, number>;
    revenue: {
      monthly: number;
      total: number;
    };
  }> {
    const stats = await db('services')
      .select('status', 'type', 'price', 'billing_cycle')
      .count('* as count')
      .groupBy('status', 'type');

    const summary = {
      total: 0,
      active: 0,
      suspended: 0,
      cancelled: 0,
      pending: 0,
      byType: {} as Record<string, number>,
      revenue: {
        monthly: 0,
        total: 0
      }
    };

    // Get all active services for revenue calculation
    const activeServices = await db('services')
      .select('price', 'billing_cycle')
      .where('status', 'active');

    activeServices.forEach(service => {
      const price = parseFloat(service.price);
      summary.revenue.total += price;

      // Convert to monthly revenue
      switch (service.billing_cycle) {
        case 'monthly':
          summary.revenue.monthly += price;
          break;
        case 'quarterly':
          summary.revenue.monthly += price / 3;
          break;
        case 'semi_annually':
          summary.revenue.monthly += price / 6;
          break;
        case 'annually':
          summary.revenue.monthly += price / 12;
          break;
      }
    });

    stats.forEach(stat => {
      const count = parseInt(stat.count as string);
      summary.total += count;
      
      // Handle status counts safely
      const status = stat.status as keyof Omit<typeof summary, 'total' | 'byType' | 'revenue'>;
      if (status in summary && typeof summary[status] === 'number') {
        (summary[status] as number) += count;
      }
      
      if (!summary.byType[stat.type]) {
        summary.byType[stat.type] = 0;
      }
      summary.byType[stat.type] += count;
    });

    return summary;
  }

  /**
   * Calculate next due date based on billing cycle
   */
  private static calculateNextDueDate(billingCycle: string, fromDate?: Date): Date {
    const baseDate = fromDate || new Date();
    const nextDue = new Date(baseDate);

    switch (billingCycle) {
      case 'monthly':
        nextDue.setMonth(nextDue.getMonth() + 1);
        break;
      case 'quarterly':
        nextDue.setMonth(nextDue.getMonth() + 3);
        break;
      case 'semi_annually':
        nextDue.setMonth(nextDue.getMonth() + 6);
        break;
      case 'annually':
        nextDue.setFullYear(nextDue.getFullYear() + 1);
        break;
      default:
        nextDue.setMonth(nextDue.getMonth() + 1);
    }

    return nextDue;
  }

  /**
   * Get service with VPS details
   */
  static async getServiceWithVPS(id: number, userId?: number): Promise<any> {
    let query = db('services')
      .select(
        'services.*',
        'vps.hostname',
        'vps.primary_ip',
        'vps.os',
        'vps.cpu_cores',
        'vps.ram_mb',
        'vps.disk_gb',
        'vps.bandwidth_gb',
        'vps.datacenter',
        'vps.power_status'
      )
      .leftJoin('vps', 'services.id', 'vps.service_id')
      .where('services.id', id);

    if (userId) {
      query = query.where('services.user_id', userId);
    }

    return query.first();
  }

  /**
   * Delete service (hard delete)
   */
  static async delete(id: number): Promise<boolean> {
    const deleted = await db('services').where({ id }).del();
    return deleted > 0;
  }
}