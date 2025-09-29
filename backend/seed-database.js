const knex = require('knex');
const bcrypt = require('bcryptjs');
const path = require('path');

// Database configuration
const config = {
  client: 'mysql2',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'datawagon',
    password: process.env.DB_PASSWORD || 'datawagon123',
    database: process.env.DB_NAME || 'datawagon_db',
    charset: 'utf8mb4',
    ssl: false
  }
};

const db = knex(config);

async function hashPassword(password) {
  return await bcrypt.hash(password, 10);
}

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Create admin user
    const adminPassword = await hashPassword('admin123');
    const adminUser = await db('users').insert({
      email: 'admin@datawagon.com',
      password: adminPassword,
      first_name: 'Admin',
      last_name: 'User',
      company: 'DataWagon',
      role: 'admin',
      status: 'active',
      balance: 0.00,
      api_key: 'admin-api-key-123'
    });

    console.log('✅ Admin user created');

    // Create sample regular user
    const userPassword = await hashPassword('user123');
    const regularUser = await db('users').insert({
      email: 'user@example.com',
      password: userPassword,
      first_name: 'John',
      last_name: 'Doe',
      company: 'Example Corp',
      role: 'user',
      status: 'active',
      balance: 100.00,
      api_key: 'user-api-key-456'
    });

    console.log('✅ Regular user created');

    // Create sample service
    const service = await db('services').insert({
      user_id: regularUser[0],
      name: 'VPS-1',
      plan: 'Basic',
      status: 'active',
      billing_cycle: 'monthly',
      next_due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      price: 10.00
    });

    console.log('✅ Sample service created');

    // Create sample VPS
    const vps = await db('vps').insert({
      service_id: service[0],
      hostname: 'vps-001.example.com',
      main_ip: '192.168.1.100',
      additional_ips: JSON.stringify(['192.168.1.101']),
      os: 'Ubuntu 22.04',
      os_template: 'ubuntu-22.04',
      cpu_cores: 2,
      ram_mb: 2048,
      disk_gb: 50,
      bandwidth_gb: 1000,
      datacenter: 'US-East-1',
      node: 'node-001',
      power_status: 'online',
      vnc_password: 'vnc123',
      vnc_port: 5900,
      root_password: 'root123',
      network_config: JSON.stringify({
        gateway: '192.168.1.1',
        netmask: '255.255.255.0'
      }),
      backup_config: JSON.stringify({
        enabled: true,
        frequency: 'daily'
      })
    });

    console.log('✅ Sample VPS created');

    // Create sample invoice
    const invoice = await db('invoices').insert({
      user_id: regularUser[0],
      invoice_number: 'INV-001',
      status: 'sent',
      subtotal: 10.00,
      tax_amount: 1.00,
      total_amount: 11.00,
      currency: 'USD',
      issue_date: new Date(),
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      line_items: JSON.stringify([
        {
          description: 'VPS Basic Plan - Monthly',
          quantity: 1,
          unit_price: 10.00,
          total: 10.00
        }
      ]),
      billing_address: JSON.stringify({
        name: 'John Doe',
        company: 'Example Corp',
        address: '123 Main St',
        city: 'New York',
        state: 'NY',
        country: 'USA',
        postal_code: '10001'
      })
    });

    console.log('✅ Sample invoice created');

    // Create sample order
    const order = await db('orders').insert({
      user_id: regularUser[0],
      order_number: 'ORD-001',
      status: 'completed',
      subtotal: 10.00,
      tax_amount: 1.00,
      total_amount: 11.00,
      currency: 'USD',
      payment_status: 'paid',
      payment_method: 'credit_card',
      payment_reference: 'txn_123456',
      order_items: JSON.stringify([
        {
          type: 'vps',
          plan: 'Basic',
          price: 10.00
        }
      ]),
      billing_address: JSON.stringify({
        name: 'John Doe',
        company: 'Example Corp',
        address: '123 Main St',
        city: 'New York',
        state: 'NY',
        country: 'USA',
        postal_code: '10001'
      }),
      paid_at: new Date(),
      completed_at: new Date()
    });

    console.log('✅ Sample order created');

    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📋 Sample Data Created:');
    console.log('- Admin User: admin@datawagon.com (password: admin123)');
    console.log('- Regular User: user@example.com (password: user123)');
    console.log('- VPS Instance: vps-001.example.com');
    console.log('- Invoice: INV-001');
    console.log('- Order: ORD-001');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await db.destroy();
  }
}

seedDatabase();
