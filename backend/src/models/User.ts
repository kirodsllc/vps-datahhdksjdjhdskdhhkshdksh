import db from '@/config/database';
import { hashPassword, comparePassword } from '@/utils/auth';

export interface User {
  id: number;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  company?: string;
  phone?: string;
  role: 'user' | 'reseller' | 'admin';
  status: 'active' | 'inactive' | 'suspended';
  balance: string;
  api_key: string;
  email_verified_at?: Date;
  last_login_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserData {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  company?: string;
  phone?: string;
  role?: 'user' | 'reseller' | 'admin';
  api_key: string;
}

export interface UpdateUserData {
  first_name?: string;
  last_name?: string;
  company?: string;
  phone?: string;
  status?: 'active' | 'inactive' | 'suspended';
  balance?: number;
}

export class UserModel {
  /**
   * Find user by ID
   */
  static async findById(id: number): Promise<User | null> {
    const user = await db('users').where({ id }).first();
    return user || null;
  }

  /**
   * Find user by email
   */
  static async findByEmail(email: string): Promise<User | null> {
    const user = await db('users').where({ email }).first();
    return user || null;
  }

  /**
   * Find user by API key
   */
  static async findByApiKey(apiKey: string): Promise<User | null> {
    const user = await db('users').where({ api_key: apiKey }).first();
    return user || null;
  }

  /**
   * Create a new user
   */
  static async create(userData: CreateUserData): Promise<User> {
    const hashedPassword = await hashPassword(userData.password);
    
    const [userId] = await db('users').insert({
      ...userData,
      password: hashedPassword,
      role: userData.role || 'user',
      status: 'active',
      balance: '0.00',
      created_at: new Date(),
      updated_at: new Date()
    });

    const user = await this.findById(userId);
    if (!user) {
      throw new Error('Failed to create user');
    }

    return user;
  }

  /**
   * Update user
   */
  static async update(id: number, userData: UpdateUserData): Promise<User | null> {
    await db('users')
      .where({ id })
      .update({
        ...userData,
        updated_at: new Date()
      });

    return this.findById(id);
  }

  /**
   * Update user password
   */
  static async updatePassword(id: number, newPassword: string): Promise<boolean> {
    const hashedPassword = await hashPassword(newPassword);
    
    const updated = await db('users')
      .where({ id })
      .update({
        password: hashedPassword,
        updated_at: new Date()
      });

    return updated > 0;
  }

  /**
   * Verify user password
   */
  static async verifyPassword(id: number, password: string): Promise<boolean> {
    const user = await db('users').select('password').where({ id }).first();
    if (!user) {
      return false;
    }

    return comparePassword(password, user.password);
  }

  /**
   * Update user balance
   */
  static async updateBalance(id: number, amount: number, operation: 'add' | 'subtract' = 'add'): Promise<User | null> {
    if (operation === 'add') {
      await db('users').where({ id }).increment('balance', amount);
    } else {
      await db('users').where({ id }).decrement('balance', amount);
    }

    await db('users').where({ id }).update({ updated_at: new Date() });
    
    return this.findById(id);
  }

  /**
   * Update last login timestamp
   */
  static async updateLastLogin(id: number): Promise<boolean> {
    const updated = await db('users')
      .where({ id })
      .update({
        last_login_at: new Date(),
        updated_at: new Date()
      });

    return updated > 0;
  }

  /**
   * Get users with pagination and filters
   */
  static async getUsers(options: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}): Promise<{
    users: User[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }> {
    const {
      page = 1,
      limit = 20,
      search,
      role,
      status,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options;

    const offset = (page - 1) * limit;

    let query = db('users').select(
      'id', 'email', 'first_name', 'last_name', 'company', 'phone',
      'role', 'status', 'balance', 'created_at', 'last_login_at'
    );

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

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');
    const total = parseInt(count as string);

    // Get paginated results
    const users = await query
      .orderBy(sortBy, sortOrder)
      .limit(limit)
      .offset(offset);

    return {
      users,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
  }

  /**
   * Delete user (soft delete by setting status to inactive)
   */
  static async delete(id: number): Promise<boolean> {
    const updated = await db('users')
      .where({ id })
      .update({
        status: 'inactive',
        updated_at: new Date()
      });

    return updated > 0;
  }

  /**
   * Get user statistics
   */
  static async getStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    suspended: number;
    byRole: Record<string, number>;
  }> {
    const stats = await db('users')
      .select('status', 'role')
      .count('* as count')
      .groupBy('status', 'role');

    const summary = {
      total: 0,
      active: 0,
      inactive: 0,
      suspended: 0,
      byRole: {} as Record<string, number>
    };

    stats.forEach(stat => {
      const count = parseInt(stat.count as string);
      summary.total += count;
      
      // Handle status counts safely
      const status = stat.status as keyof Omit<typeof summary, 'total' | 'byRole'>;
      if (status in summary && typeof summary[status] === 'number') {
        (summary[status] as number) += count;
      }
      
      if (!summary.byRole[stat.role]) {
        summary.byRole[stat.role] = 0;
      }
      summary.byRole[stat.role] += count;
    });

    return summary;
  }

  /**
   * Check if email exists
   */
  static async emailExists(email: string, excludeId?: number): Promise<boolean> {
    let query = db('users').where({ email });
    
    if (excludeId) {
      query = query.whereNot({ id: excludeId });
    }

    const user = await query.first();
    return !!user;
  }

  /**
   * Regenerate API key
   */
  static async regenerateApiKey(id: number, newApiKey: string): Promise<boolean> {
    const updated = await db('users')
      .where({ id })
      .update({
        api_key: newApiKey,
        updated_at: new Date()
      });

    return updated > 0;
  }
}