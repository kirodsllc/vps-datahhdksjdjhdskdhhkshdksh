import db from '@/config/database';
import bcrypt from 'bcrypt';

interface DataWagonUser {
  id: number;
  email: string;
  firstname: string;
  lastname: string;
  companyname?: string;
  address1?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
  phonenumber?: string;
  status: string;
  datecreated: string;
  lastlogin?: string;
  credit?: string;
}

interface DataWagonService {
  id: number;
  userid: number;
  orderid: number;
  pid: number;
  regdate: string;
  name: string;
  domain: string;
  dedicatedip: string;
  serverid: number;
  servername: string;
  serverip: string;
  serverhostname: string;
  suspensionreason: string;
  firstpaymentamount: string;
  recurringamount: string;
  paymentmethod: string;
  paymentmethodname: string;
  billingcycle: string;
  nextduedate: string;
  status: string;
  lastupdate: string;
}

interface DataWagonVPS {
  vpsid: number;
  vps_name: string;
  hostname: string;
  main_ip: string;
  additional_ips?: string;
  os: string;
  cpu: number;
  ram: number;
  disk: number;
  bandwidth?: number;
  location: string;
  node?: string;
  status: string;
  vnc_details?: any;
  root_pass?: string;
  network_speed?: string;
  uptime?: number;
  created: string;
}

interface DataWagonInvoice {
  id: number;
  userid: number;
  date: string;
  duedate: string;
  datepaid?: string;
  subtotal: string;
  credit: string;
  tax: string;
  tax2: string;
  total: string;
  taxrate: string;
  taxrate2: string;
  status: string;
  paymentmethod?: string;
  notes?: string;
}

export class DataWagonSyncService {
  private apiUrl: string;
  private apiKey: string;

  constructor() {
    this.apiUrl = process.env.DATAWAGON_API_URL || 'https://beta.api.datawagon.com/api';
    this.apiKey = process.env.DATAWAGON_API_KEY || '';
  }

  private async makeApiCall(endpoint: string, params: Record<string, any> = {}) {
    try {
      const url = new URL(endpoint, this.apiUrl);
      const searchParams = new URLSearchParams({
        identifier: this.apiKey,
        secret: this.apiKey,
        action: endpoint.split('/').pop() || '',
        responsetype: 'json',
        ...params
      });

      const response = await fetch(`${url}?${searchParams}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'DataWagon-Admin-Panel/1.0'
        }
      });

      if (!response.ok) {
        throw new Error(`API call failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error(`DataWagon API Error for ${endpoint}:`, error);
      throw error;
    }
  }

  async syncUsers(): Promise<{ success: boolean; count: number; error?: string }> {
    try {
      console.log('Syncing users from DataWagon API...');
      
      // Fetch users from DataWagon API
      const response = await this.makeApiCall('/getclients');
      
      if (!response.result === 'success' || !response.clients) {
        throw new Error('Failed to fetch users from DataWagon API');
      }

      const users: DataWagonUser[] = response.clients.client || [];
      let syncedCount = 0;

      for (const user of users) {
        try {
          // Check if user already exists
          const existingUser = await db('users')
            .where('email', user.email)
            .first();

          const userData = {
            email: user.email,
            first_name: user.firstname || '',
            last_name: user.lastname || '',
            company: user.companyname || null,
            phone: user.phonenumber || null,
            address: user.address1 || null,
            city: user.city || null,
            state: user.state || null,
            postal_code: user.postcode || null,
            status: user.status === 'Active' ? 'active' : 'inactive',
            balance: parseFloat(user.credit || '0'),
            last_login_at: user.lastlogin ? new Date(user.lastlogin) : null,
            updated_at: new Date()
          };

          if (existingUser) {
            // Update existing user
            await db('users')
              .where('id', existingUser.id)
              .update(userData);
          } else {
            // Create new user with temporary password
            const tempPassword = Math.random().toString(36).slice(-12);
            const hashedPassword = await bcrypt.hash(tempPassword, 12);
            
            await db('users').insert({
              ...userData,
              password: hashedPassword,
              role: 'user',
              api_key: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
              created_at: new Date(user.datecreated)
            });
          }
          
          syncedCount++;
        } catch (userError) {
          console.error(`Error syncing user ${user.email}:`, userError);
        }
      }

      console.log(`Successfully synced ${syncedCount} users`);
      return { success: true, count: syncedCount };
    } catch (error) {
      console.error('Error syncing users:', error);
      return { success: false, count: 0, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async syncServices(): Promise<{ success: boolean; count: number; error?: string }> {
    try {
      console.log('Syncing services from DataWagon API...');
      
      // Fetch services from DataWagon API
      const response = await this.makeApiCall('/getclientsproducts');
      
      if (!response.result === 'success' || !response.products) {
        throw new Error('Failed to fetch services from DataWagon API');
      }

      const services: DataWagonService[] = response.products.product || [];
      let syncedCount = 0;

      for (const service of services) {
        try {
          // Find the user for this service
          const user = await db('users')
            .where('email', service.userid) // Assuming userid is email in some cases
            .first();

          if (!user) {
            console.warn(`User not found for service ${service.id}`);
            continue;
          }

          // Check if service already exists
          const existingService = await db('services')
            .where('external_id', service.id.toString())
            .first();

          const serviceData = {
            user_id: user.id,
            external_id: service.id.toString(),
            name: service.name || service.domain,
            type: 'vps' as const,
            status: service.status === 'Active' ? 'active' as const : 'suspended' as const,
            plan: this.extractPlanFromService(service),
            price: parseFloat(service.recurringamount || service.firstpaymentamount || '0'),
            billing_cycle: this.mapBillingCycle(service.billingcycle),
            next_due_date: new Date(service.nextduedate),
            activated_at: new Date(service.regdate),
            updated_at: new Date()
          };

          if (existingService) {
            // Update existing service
            await db('services')
              .where('id', existingService.id)
              .update(serviceData);
          } else {
            // Create new service
            await db('services').insert({
              ...serviceData,
              created_at: new Date(service.regdate)
            });
          }
          
          syncedCount++;
        } catch (serviceError) {
          console.error(`Error syncing service ${service.id}:`, serviceError);
        }
      }

      console.log(`Successfully synced ${syncedCount} services`);
      return { success: true, count: syncedCount };
    } catch (error) {
      console.error('Error syncing services:', error);
      return { success: false, count: 0, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async syncVPS(): Promise<{ success: boolean; count: number; error?: string }> {
    try {
      console.log('Syncing VPS from DataWagon API...');
      
      // Fetch VPS from DataWagon API
      const response = await this.makeApiCall('/listvps');
      
      if (!response.result === 'success' || !response.vps) {
        throw new Error('Failed to fetch VPS from DataWagon API');
      }

      const vpsList: DataWagonVPS[] = response.vps || [];
      let syncedCount = 0;

      for (const vps of vpsList) {
        try {
          // Find the service for this VPS
          const service = await db('services')
            .where('external_id', vps.vpsid.toString())
            .first();

          if (!service) {
            console.warn(`Service not found for VPS ${vps.vpsid}`);
            continue;
          }

          // Check if VPS already exists
          const existingVPS = await db('vps')
            .where('service_id', service.id)
            .first();

          const vpsData = {
            service_id: service.id,
            hostname: vps.hostname || vps.vps_name,
            main_ip: vps.main_ip,
            additional_ips: vps.additional_ips || null,
            os: vps.os,
            os_template: vps.os,
            cpu_cores: vps.cpu || 1,
            ram_mb: vps.ram || 1024,
            disk_gb: vps.disk || 20,
            bandwidth_gb: vps.bandwidth || null,
            datacenter: vps.location,
            node: vps.node || null,
            power_status: this.mapVPSStatus(vps.status),
            vnc_password: null,
            vnc_port: null,
            root_password: vps.root_pass ? await bcrypt.hash(vps.root_pass, 12) : null,
            network_config: vps.network_speed ? JSON.stringify({ speed: vps.network_speed }) : null,
            backup_config: null,
            last_boot_time: null,
            uptime_seconds: vps.uptime || null,
            updated_at: new Date()
          };

          if (existingVPS) {
            // Update existing VPS
            await db('vps')
              .where('id', existingVPS.id)
              .update(vpsData);
          } else {
            // Create new VPS
            await db('vps').insert({
              ...vpsData,
              created_at: new Date(vps.created)
            });
          }
          
          syncedCount++;
        } catch (vpsError) {
          console.error(`Error syncing VPS ${vps.vpsid}:`, vpsError);
        }
      }

      console.log(`Successfully synced ${syncedCount} VPS instances`);
      return { success: true, count: syncedCount };
    } catch (error) {
      console.error('Error syncing VPS:', error);
      return { success: false, count: 0, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async syncInvoices(): Promise<{ success: boolean; count: number; error?: string }> {
    try {
      console.log('Syncing invoices from DataWagon API...');
      
      // Fetch invoices from DataWagon API
      const response = await this.makeApiCall('/getinvoices');
      
      if (!response.result === 'success' || !response.invoices) {
        throw new Error('Failed to fetch invoices from DataWagon API');
      }

      const invoices: DataWagonInvoice[] = response.invoices.invoice || [];
      let syncedCount = 0;

      for (const invoice of invoices) {
        try {
          // Find the user for this invoice
          const user = await db('users')
            .where('external_id', invoice.userid.toString())
            .first();

          if (!user) {
            console.warn(`User not found for invoice ${invoice.id}`);
            continue;
          }

          // Check if invoice already exists
          const existingInvoice = await db('invoices')
            .where('invoice_number', `DW-${invoice.id}`)
            .first();

          const invoiceData = {
            user_id: user.id,
            invoice_number: `DW-${invoice.id}`,
            status: this.mapInvoiceStatus(invoice.status),
            subtotal: parseFloat(invoice.subtotal || '0'),
            tax_amount: parseFloat(invoice.tax || '0') + parseFloat(invoice.tax2 || '0'),
            total_amount: parseFloat(invoice.total || '0'),
            currency: 'USD',
            issue_date: new Date(invoice.date),
            due_date: new Date(invoice.duedate),
            paid_date: invoice.datepaid ? new Date(invoice.datepaid) : null,
            line_items: JSON.stringify([{
              name: 'DataWagon Services',
              quantity: 1,
              price: parseFloat(invoice.subtotal || '0')
            }]),
            payment_method: invoice.paymentmethod || null,
            notes: invoice.notes || null,
            updated_at: new Date()
          };

          if (existingInvoice) {
            // Update existing invoice
            await db('invoices')
              .where('id', existingInvoice.id)
              .update(invoiceData);
          } else {
            // Create new invoice
            await db('invoices').insert({
              ...invoiceData,
              created_at: new Date(invoice.date)
            });
          }
          
          syncedCount++;
        } catch (invoiceError) {
          console.error(`Error syncing invoice ${invoice.id}:`, invoiceError);
        }
      }

      console.log(`Successfully synced ${syncedCount} invoices`);
      return { success: true, count: syncedCount };
    } catch (error) {
      console.error('Error syncing invoices:', error);
      return { success: false, count: 0, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  async syncAll(): Promise<{ success: boolean; results: any; error?: string }> {
    try {
      console.log('Starting full DataWagon synchronization...');
      
      const results = {
        users: await this.syncUsers(),
        services: await this.syncServices(),
        vps: await this.syncVPS(),
        invoices: await this.syncInvoices()
      };

      const allSuccessful = Object.values(results).every(result => result.success);
      
      // Log sync activity
      await db('activity_logs').insert({
        admin_id: 1, // Assuming admin user ID is 1
        action: 'datawagon_sync',
        details: `Full sync completed. Users: ${results.users.count}, Services: ${results.services.count}, VPS: ${results.vps.count}, Invoices: ${results.invoices.count}`,
        ip_address: 'system',
        user_agent: 'DataWagon-Sync-Service',
        created_at: new Date()
      });

      console.log('Full DataWagon synchronization completed');
      return { success: allSuccessful, results };
    } catch (error) {
      console.error('Error in full sync:', error);
      return { success: false, results: {}, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  private extractPlanFromService(service: DataWagonService): string {
    // Extract plan name from service name or use a default mapping
    const name = service.name.toLowerCase();
    if (name.includes('enterprise')) return 'enterprise';
    if (name.includes('premium')) return 'premium';
    if (name.includes('standard')) return 'standard';
    if (name.includes('basic')) return 'basic';
    return 'standard';
  }

  private mapBillingCycle(cycle: string): 'monthly' | 'quarterly' | 'semi_annually' | 'annually' {
    switch (cycle.toLowerCase()) {
      case 'monthly': return 'monthly';
      case 'quarterly': return 'quarterly';
      case 'semiannually': return 'semi_annually';
      case 'annually': return 'annually';
      default: return 'monthly';
    }
  }

  private mapVPSStatus(status: string): 'online' | 'offline' | 'rebooting' {
    switch (status.toLowerCase()) {
      case 'online':
      case 'running':
      case 'active': return 'online';
      case 'rebooting':
      case 'restarting': return 'rebooting';
      default: return 'offline';
    }
  }

  private mapInvoiceStatus(status: string): 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' {
    switch (status.toLowerCase()) {
      case 'paid': return 'paid';
      case 'unpaid': return 'sent';
      case 'overdue': return 'overdue';
      case 'cancelled': return 'cancelled';
      default: return 'sent';
    }
  }
}

export const dataWagonSync = new DataWagonSyncService();