import { Knex } from 'knex';
import { hashPassword, generateApiKey, generateSecurePassword } from '../utils/auth';

export async function seed(knex: Knex): Promise<void> {
  // Check if sample data already exists
  const existingUser = await knex('users').where({ email: 'user@example.com' }).first();
  
  if (existingUser) {
    console.log('Sample data already exists, skipping seed...');
    return;
  }

  // Create sample users
  const users = [
    {
      email: 'user@example.com',
      password: await hashPassword('User123!'),
      first_name: 'John',
      last_name: 'Doe',
      company: 'Example Corp',
      phone: '+1-555-0101',
      role: 'user',
      status: 'active',
      balance: '50.00',
      api_key: generateApiKey(),
      email_verified_at: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      email: 'reseller@example.com',
      password: await hashPassword('Reseller123!'),
      first_name: 'Jane',
      last_name: 'Smith',
      company: 'Reseller Solutions',
      phone: '+1-555-0102',
      role: 'reseller',
      status: 'active',
      balance: '200.00',
      api_key: generateApiKey(),
      email_verified_at: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      email: 'customer@example.com',
      password: await hashPassword('Customer123!'),
      first_name: 'Bob',
      last_name: 'Johnson',
      company: 'Tech Startup',
      phone: '+1-555-0103',
      role: 'user',
      status: 'active',
      balance: '25.75',
      api_key: generateApiKey(),
      email_verified_at: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    }
  ];

  const userIds = await knex('users').insert(users);

  // Create sample services
  const services = [
    {
      user_id: userIds[0],
      name: 'My Web Server',
      type: 'vps',
      status: 'active',
      plan: 'VPS-1GB',
      price: '9.99',
      billing_cycle: 'monthly',
      next_due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      created_at: new Date(),
      configuration: JSON.stringify({
        os: 'Ubuntu 22.04',
        cpu_cores: 1,
        ram_mb: 1024,
        disk_gb: 25,
        datacenter: 'US-East'
      })
    },
    {
      user_id: userIds[0],
      name: 'Development Server',
      type: 'vps',
      status: 'active',
      plan: 'VPS-2GB',
      price: '19.99',
      billing_cycle: 'monthly',
      next_due_date: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000), // 25 days from now
      created_at: new Date(),
      configuration: JSON.stringify({
        os: 'CentOS 8',
        cpu_cores: 2,
        ram_mb: 2048,
        disk_gb: 50,
        datacenter: 'US-West'
      })
    },
    {
      user_id: userIds[1],
      name: 'Client VPS #1',
      type: 'vps',
      status: 'active',
      plan: 'VPS-4GB',
      price: '39.99',
      billing_cycle: 'monthly',
      next_due_date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days from now
      created_at: new Date(),
      configuration: JSON.stringify({
        os: 'Ubuntu 20.04',
        cpu_cores: 4,
        ram_mb: 4096,
        disk_gb: 100,
        datacenter: 'EU-West'
      })
    },
    {
      user_id: userIds[2],
      name: 'Production Server',
      type: 'vps',
      status: 'suspended',
      plan: 'VPS-1GB',
      price: '9.99',
      billing_cycle: 'monthly',
      next_due_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days overdue
      created_at: new Date(),
      suspended_at: new Date(),
      notes: 'Suspended due to non-payment',
      configuration: JSON.stringify({
        os: 'Debian 11',
        cpu_cores: 1,
        ram_mb: 1024,
        disk_gb: 25,
        datacenter: 'US-East'
      })
    }
  ];

  const serviceIds = await knex('services').insert(services);

  // Create sample VPS instances
  const vpsInstances = [
    {
      service_id: serviceIds[0],
      hostname: 'web-server-1.datawagon.com',
      primary_ip: '192.168.1.100',
      os: 'Ubuntu 22.04',
      cpu_cores: 1,
      ram_mb: 1024,
      disk_gb: 25,
      bandwidth_gb: 1000,
      datacenter: 'US-East',
      power_status: 'running',
      vnc_password: generateSecurePassword(8),
      root_password: generateSecurePassword(12),
      backup_enabled: true,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      service_id: serviceIds[1],
      hostname: 'dev-server-1.datawagon.com',
      primary_ip: '192.168.1.101',
      os: 'CentOS 8',
      cpu_cores: 2,
      ram_mb: 2048,
      disk_gb: 50,
      bandwidth_gb: 2000,
      datacenter: 'US-West',
      power_status: 'running',
      vnc_password: generateSecurePassword(8),
      root_password: generateSecurePassword(12),
      backup_enabled: false,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      service_id: serviceIds[2],
      hostname: 'client-vps-1.datawagon.com',
      primary_ip: '192.168.1.102',
      os: 'Ubuntu 20.04',
      cpu_cores: 4,
      ram_mb: 4096,
      disk_gb: 100,
      bandwidth_gb: 3000,
      datacenter: 'EU-West',
      power_status: 'running',
      vnc_password: generateSecurePassword(8),
      root_password: generateSecurePassword(12),
      backup_enabled: true,
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      service_id: serviceIds[3],
      hostname: 'prod-server-1.datawagon.com',
      primary_ip: '192.168.1.103',
      os: 'Debian 11',
      cpu_cores: 1,
      ram_mb: 1024,
      disk_gb: 25,
      bandwidth_gb: 1000,
      datacenter: 'US-East',
      power_status: 'suspended',
      vnc_password: generateSecurePassword(8),
      root_password: generateSecurePassword(12),
      backup_enabled: false,
      created_at: new Date(),
      updated_at: new Date()
    }
  ];

  await knex('vps').insert(vpsInstances);

  // Create sample orders
  const orders = [
    {
      user_id: userIds[0],
      order_number: 'DW' + Date.now().toString().slice(-8) + '001',
      status: 'completed',
      total_amount: '9.99',
      currency: 'USD',
      payment_method: 'credit_card',
      payment_status: 'paid',
      payment_reference: 'ch_' + generateSecurePassword(16),
      items: JSON.stringify([
        {
          type: 'vps',
          name: 'VPS Basic Plan',
          plan: 'VPS-1GB',
          quantity: 1,
          price: 9.99,
          billing_cycle: 'monthly'
        }
      ]),
      billing_address: JSON.stringify({
        first_name: 'John',
        last_name: 'Doe',
        company: 'Example Corp',
        address_line_1: '123 Main St',
        city: 'New York',
        state: 'NY',
        postal_code: '10001',
        country: 'US'
      }),
      created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
      updated_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      completed_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    },
    {
      user_id: userIds[1],
      order_number: 'DW' + Date.now().toString().slice(-8) + '002',
      status: 'completed',
      total_amount: '39.99',
      currency: 'USD',
      payment_method: 'paypal',
      payment_status: 'paid',
      payment_reference: 'pp_' + generateSecurePassword(16),
      items: JSON.stringify([
        {
          type: 'vps',
          name: 'VPS Pro Plan',
          plan: 'VPS-4GB',
          quantity: 1,
          price: 39.99,
          billing_cycle: 'monthly'
        }
      ]),
      billing_address: JSON.stringify({
        first_name: 'Jane',
        last_name: 'Smith',
        company: 'Reseller Solutions',
        address_line_1: '456 Business Ave',
        city: 'Los Angeles',
        state: 'CA',
        postal_code: '90210',
        country: 'US'
      }),
      created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      updated_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      completed_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
    },
    {
      user_id: userIds[2],
      order_number: 'DW' + Date.now().toString().slice(-8) + '003',
      status: 'pending',
      total_amount: '19.99',
      currency: 'USD',
      payment_method: 'credit_card',
      payment_status: 'pending',
      items: JSON.stringify([
        {
          type: 'vps',
          name: 'VPS Standard Plan',
          plan: 'VPS-2GB',
          quantity: 1,
          price: 19.99,
          billing_cycle: 'monthly'
        }
      ]),
      billing_address: JSON.stringify({
        first_name: 'Bob',
        last_name: 'Johnson',
        company: 'Tech Startup',
        address_line_1: '789 Startup Blvd',
        city: 'San Francisco',
        state: 'CA',
        postal_code: '94105',
        country: 'US'
      }),
      created_at: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
      updated_at: new Date(Date.now() - 1 * 60 * 60 * 1000)
    }
  ];

  await knex('orders').insert(orders);

  console.log('Sample data created successfully!');
  console.log('\nSample Users:');
  console.log('- user@example.com (Password: User123!)');
  console.log('- reseller@example.com (Password: Reseller123!)');
  console.log('- customer@example.com (Password: Customer123!)');
  console.log('\nSample services and VPS instances have been created.');
  console.log('Sample orders have been created with various statuses.');
}