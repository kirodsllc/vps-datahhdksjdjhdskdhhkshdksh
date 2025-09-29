import db from '@/config/database';

export interface VPS {
  id: number;
  service_id: number;
  hostname: string;
  primary_ip: string;
  secondary_ip?: string;
  os: string;
  cpu_cores: number;
  ram_mb: number;
  disk_gb: number;
  bandwidth_gb: number;
  datacenter: string;
  power_status: 'running' | 'stopped' | 'suspended' | 'maintenance';
  vnc_password: string;
  root_password: string;
  network_config?: any;
  backup_enabled: boolean;
  backup_config?: any;
  created_at: Date;
  updated_at: Date;
}

export interface CreateVPSData {
  service_id: number;
  hostname: string;
  primary_ip: string;
  secondary_ip?: string;
  os: string;
  cpu_cores: number;
  ram_mb: number;
  disk_gb: number;
  bandwidth_gb: number;
  datacenter: string;
  vnc_password: string;
  root_password: string;
  network_config?: any;
  backup_enabled?: boolean;
  backup_config?: any;
}

export interface UpdateVPSData {
  hostname?: string;
  primary_ip?: string;
  secondary_ip?: string;
  os?: string;
  power_status?: 'running' | 'stopped' | 'suspended' | 'maintenance';
  vnc_password?: string;
  root_password?: string;
  network_config?: any;
  backup_enabled?: boolean;
  backup_config?: any;
}

export interface VPSStats {
  cpu_usage: number;
  ram_usage: number;
  disk_usage: number;
  network_in: number;
  network_out: number;
  uptime: number;
  timestamp: Date;
}

export class VPSModel {
  /**
   * Find VPS by ID
   */
  static async findById(id: number): Promise<VPS | null> {
    const vps = await db('vps').where({ id }).first();
    return vps || null;
  }

  /**
   * Find VPS by service ID
   */
  static async findByServiceId(serviceId: number): Promise<VPS | null> {
    const vps = await db('vps').where({ service_id: serviceId }).first();
    return vps || null;
  }

  /**
   * Find VPS by hostname
   */
  static async findByHostname(hostname: string): Promise<VPS | null> {
    const vps = await db('vps').where({ hostname }).first();
    return vps || null;
  }

  /**
   * Find VPS by IP address
   */
  static async findByIP(ip: string): Promise<VPS | null> {
    const vps = await db('vps')
      .where({ primary_ip: ip })
      .orWhere({ secondary_ip: ip })
      .first();
    return vps || null;
  }

  /**
   * Create a new VPS
   */
  static async create(vpsData: CreateVPSData): Promise<VPS> {
    const [vpsId] = await db('vps').insert({
      ...vpsData,
      power_status: 'stopped',
      backup_enabled: vpsData.backup_enabled || false,
      created_at: new Date(),
      updated_at: new Date()
    });

    const vps = await this.findById(vpsId);
    if (!vps) {
      throw new Error('Failed to create VPS');
    }

    return vps;
  }

  /**
   * Update VPS
   */
  static async update(id: number, vpsData: UpdateVPSData): Promise<VPS | null> {
    await db('vps')
      .where({ id })
      .update({
        ...vpsData,
        updated_at: new Date()
      });

    return this.findById(id);
  }

  /**
   * Get VPS instances for a user
   */
  static async getUserVPS(userId: number, options: {
    page?: number;
    limit?: number;
    status?: string;
    datacenter?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}): Promise<{
    vps: any[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }> {
    const {
      page = 1,
      limit = 20,
      status,
      datacenter,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options;

    const offset = (page - 1) * limit;

    let query = db('vps')
      .select(
        'vps.*',
        'services.name as service_name',
        'services.status as service_status',
        'services.plan'
      )
      .join('services', 'vps.service_id', 'services.id')
      .where('services.user_id', userId);

    // Apply filters
    if (status) {
      query = query.where('vps.power_status', status);
    }

    if (datacenter) {
      query = query.where('vps.datacenter', datacenter);
    }

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('vps.id as count');
    const total = parseInt(count as string);

    // Get paginated results
    const vps = await query
      .orderBy(`vps.${sortBy}`, sortOrder)
      .limit(limit)
      .offset(offset);

    return {
      vps,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
  }

  /**
   * Get all VPS instances (admin)
   */
  static async getAllVPS(options: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    datacenter?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}): Promise<{
    vps: any[];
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
      datacenter,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = options;

    const offset = (page - 1) * limit;

    let query = db('vps')
      .select(
        'vps.*',
        'services.name as service_name',
        'services.status as service_status',
        'services.plan',
        'users.email as user_email',
        'users.first_name as user_first_name',
        'users.last_name as user_last_name'
      )
      .join('services', 'vps.service_id', 'services.id')
      .join('users', 'services.user_id', 'users.id');

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('vps.hostname', 'like', `%${search}%`)
          .orWhere('vps.primary_ip', 'like', `%${search}%`)
          .orWhere('users.email', 'like', `%${search}%`)
          .orWhere('services.name', 'like', `%${search}%`);
      });
    }

    if (status) {
      query = query.where('vps.power_status', status);
    }

    if (datacenter) {
      query = query.where('vps.datacenter', datacenter);
    }

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('vps.id as count');
    const total = parseInt(count as string);

    // Get paginated results
    const vps = await query
      .orderBy(`vps.${sortBy}`, sortOrder)
      .limit(limit)
      .offset(offset);

    return {
      vps,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
  }

  /**
   * Power control operations
   */
  static async powerControl(id: number, action: 'start' | 'stop' | 'restart' | 'force_stop'): Promise<{
    success: boolean;
    message: string;
    status?: string;
  }> {
    const vps = await this.findById(id);
    if (!vps) {
      return { success: false, message: 'VPS not found' };
    }

    let newStatus: string;
    let message: string;

    switch (action) {
      case 'start':
        if (vps.power_status === 'running') {
          return { success: false, message: 'VPS is already running' };
        }
        newStatus = 'running';
        message = 'VPS started successfully';
        break;

      case 'stop':
        if (vps.power_status === 'stopped') {
          return { success: false, message: 'VPS is already stopped' };
        }
        newStatus = 'stopped';
        message = 'VPS stopped successfully';
        break;

      case 'restart':
        if (vps.power_status === 'stopped') {
          return { success: false, message: 'Cannot restart a stopped VPS' };
        }
        newStatus = 'running';
        message = 'VPS restarted successfully';
        break;

      case 'force_stop':
        newStatus = 'stopped';
        message = 'VPS force stopped successfully';
        break;

      default:
        return { success: false, message: 'Invalid action' };
    }

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    await this.update(id, { power_status: newStatus as any });

    return {
      success: true,
      message,
      status: newStatus
    };
  }

  /**
   * Rebuild VPS
   */
  static async rebuild(id: number, os: string, rootPassword?: string): Promise<{
    success: boolean;
    message: string;
    rootPassword?: string;
  }> {
    const vps = await this.findById(id);
    if (!vps) {
      return { success: false, message: 'VPS not found' };
    }

    // Generate new root password if not provided
    const newRootPassword = rootPassword || this.generatePassword();

    // Simulate rebuild process
    await new Promise(resolve => setTimeout(resolve, 2000));

    await this.update(id, {
      os,
      root_password: newRootPassword,
      power_status: 'stopped'
    });

    return {
      success: true,
      message: 'VPS rebuild initiated successfully',
      rootPassword: newRootPassword
    };
  }

  /**
   * Get VPS statistics (mock data)
   */
  static async getStats(id: number, period: '1h' | '24h' | '7d' | '30d' = '24h'): Promise<VPSStats[]> {
    const vps = await this.findById(id);
    if (!vps) {
      throw new Error('VPS not found');
    }

    // Generate mock statistics data
    const now = new Date();
    const stats: VPSStats[] = [];
    let dataPoints: number;
    let intervalMinutes: number;

    switch (period) {
      case '1h':
        dataPoints = 12; // 5-minute intervals
        intervalMinutes = 5;
        break;
      case '24h':
        dataPoints = 24; // 1-hour intervals
        intervalMinutes = 60;
        break;
      case '7d':
        dataPoints = 168; // 1-hour intervals
        intervalMinutes = 60;
        break;
      case '30d':
        dataPoints = 30; // 1-day intervals
        intervalMinutes = 1440;
        break;
    }

    for (let i = dataPoints - 1; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - (i * intervalMinutes * 60 * 1000));
      
      stats.push({
        cpu_usage: Math.random() * 100,
        ram_usage: (Math.random() * 0.8 + 0.1) * 100, // 10-90%
        disk_usage: (Math.random() * 0.6 + 0.2) * 100, // 20-80%
        network_in: Math.random() * 1000000, // bytes
        network_out: Math.random() * 1000000, // bytes
        uptime: vps.power_status === 'running' ? 99.9 : 0,
        timestamp
      });
    }

    return stats;
  }

  /**
   * Get VNC access information
   */
  static async getVNCAccess(id: number): Promise<{
    success: boolean;
    vnc_url?: string;
    vnc_password?: string;
    message?: string;
  }> {
    const vps = await this.findById(id);
    if (!vps) {
      return { success: false, message: 'VPS not found' };
    }

    if (vps.power_status !== 'running') {
      return { success: false, message: 'VPS must be running to access VNC' };
    }

    return {
      success: true,
      vnc_url: `vnc://${vps.primary_ip}:5900`,
      vnc_password: vps.vnc_password
    };
  }

  /**
   * Get console access information
   */
  static async getConsoleAccess(id: number): Promise<{
    success: boolean;
    console_url?: string;
    username?: string;
    password?: string;
    message?: string;
  }> {
    const vps = await this.findById(id);
    if (!vps) {
      return { success: false, message: 'VPS not found' };
    }

    return {
      success: true,
      console_url: `https://console.datawagon.com/vps/${id}`,
      username: 'root',
      password: vps.root_password
    };
  }

  /**
   * Get VPS statistics summary
   */
  static async getStatsSummary(): Promise<{
    total: number;
    running: number;
    stopped: number;
    suspended: number;
    maintenance: number;
    byDatacenter: Record<string, number>;
    resources: {
      totalCPU: number;
      totalRAM: number;
      totalDisk: number;
      totalBandwidth: number;
    };
  }> {
    const stats = await db('vps')
      .select('power_status', 'datacenter', 'cpu_cores', 'ram_mb', 'disk_gb', 'bandwidth_gb')
      .count('* as count')
      .sum('cpu_cores as total_cpu')
      .sum('ram_mb as total_ram')
      .sum('disk_gb as total_disk')
      .sum('bandwidth_gb as total_bandwidth')
      .groupBy('power_status', 'datacenter');

    const summary = {
      total: 0,
      running: 0,
      stopped: 0,
      suspended: 0,
      maintenance: 0,
      byDatacenter: {} as Record<string, number>,
      resources: {
        totalCPU: 0,
        totalRAM: 0,
        totalDisk: 0,
        totalBandwidth: 0
      }
    };

    stats.forEach(stat => {
      const count = parseInt(stat.count as string);
      summary.total += count;
      
      // Handle power status counts safely
      const powerStatus = stat.power_status as keyof Omit<typeof summary, 'total' | 'byDatacenter' | 'resources'>;
      if (powerStatus in summary && typeof summary[powerStatus] === 'number') {
        (summary[powerStatus] as number) += count;
      }
      
      if (!summary.byDatacenter[stat.datacenter]) {
        summary.byDatacenter[stat.datacenter] = 0;
      }
      summary.byDatacenter[stat.datacenter] += count;

      summary.resources.totalCPU += parseInt(stat.total_cpu as string) || 0;
      summary.resources.totalRAM += parseInt(stat.total_ram as string) || 0;
      summary.resources.totalDisk += parseInt(stat.total_disk as string) || 0;
      summary.resources.totalBandwidth += parseInt(stat.total_bandwidth as string) || 0;
    });

    return summary;
  }

  /**
   * Generate random password
   */
  private static generatePassword(length: number = 12): string {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
  }

  /**
   * Delete VPS (hard delete)
   */
  static async delete(id: number): Promise<boolean> {
    const deleted = await db('vps').where({ id }).del();
    return deleted > 0;
  }

  /**
   * Check if hostname is available
   */
  static async isHostnameAvailable(hostname: string, excludeId?: number): Promise<boolean> {
    let query = db('vps').where({ hostname });
    
    if (excludeId) {
      query = query.whereNot({ id: excludeId });
    }

    const vps = await query.first();
    return !vps;
  }

  /**
   * Check if IP is available
   */
  static async isIPAvailable(ip: string, excludeId?: number): Promise<boolean> {
    let query = db('vps')
      .where({ primary_ip: ip })
      .orWhere({ secondary_ip: ip });
    
    if (excludeId) {
      query = query.whereNot({ id: excludeId });
    }

    const vps = await query.first();
    return !vps;
  }
}