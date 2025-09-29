const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function populateSampleData() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'datawagon',
    password: 'datawagon123',
    database: 'datawagon_db'
  });

  try {
    console.log('Connected to database');

    // Clear existing data (except migrations)
    await connection.execute('DELETE FROM vps');
    await connection.execute('DELETE FROM services');
    await connection.execute('DELETE FROM invoices');
    await connection.execute('DELETE FROM users WHERE role != "admin"');

    console.log('Cleared existing data');

    // Create admin user if not exists
    const [adminExists] = await connection.execute('SELECT id FROM users WHERE email = ?', ['admin@datawagon.com']);
    
    if (adminExists.length === 0) {
      const adminPassword = await bcrypt.hash('admin123', 12);
      await connection.execute(
        'INSERT INTO users (email, password, first_name, last_name, role, status, balance, api_key, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          'admin@datawagon.com',
          adminPassword,
          'Admin',
          'User',
          'admin',
          'active',
          0.00,
          Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
          new Date(),
          new Date()
        ]
      );
      console.log('Admin user created');
    }

    // Create sample users
    const hashedPassword = await bcrypt.hash('password123', 12);
    const users = [
      {
        email: 'john.doe@example.com',
        first_name: 'John',
        last_name: 'Doe',
        company: 'Tech Corp',
        balance: 150.00
      },
      {
        email: 'jane.smith@example.com',
        first_name: 'Jane',
        last_name: 'Smith',
        company: 'Design Studio',
        balance: 75.50
      },
      {
        email: 'bob.johnson@example.com',
        first_name: 'Bob',
        last_name: 'Johnson',
        company: 'Startup Inc',
        balance: -25.00
      },
      {
        email: 'alice.wilson@example.com',
        first_name: 'Alice',
        last_name: 'Wilson',
        company: 'E-commerce Ltd',
        balance: 200.00
      }
    ];

    const userIds = [];
    for (const user of users) {
      const [result] = await connection.execute(
        'INSERT INTO users (email, password, first_name, last_name, company, role, status, balance, api_key, created_at, updated_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          user.email,
          hashedPassword,
          user.first_name,
          user.last_name,
          user.company,
          'user',
          'active',
          user.balance,
          Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
          new Date(),
          new Date(),
          new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)
        ]
      );
      userIds.push(result.insertId);
    }

    console.log('Sample users created');

    // Create sample services
    const services = [
      {
        user_id: userIds[0], // John Doe
        name: 'VPS Standard Plan',
        type: 'vps',
        plan: 'standard',
        price: 19.99,
        billing_cycle: 'monthly',
        status: 'active'
      },
      {
        user_id: userIds[0], // John Doe
        name: 'VPS Premium Plan',
        type: 'vps',
        plan: 'premium',
        price: 39.99,
        billing_cycle: 'monthly',
        status: 'active'
      },
      {
        user_id: userIds[1], // Jane Smith
        name: 'VPS Basic Plan',
        type: 'vps',
        plan: 'basic',
        price: 9.99,
        billing_cycle: 'monthly',
        status: 'active'
      },
      {
        user_id: userIds[2], // Bob Johnson
        name: 'VPS Basic Plan',
        type: 'vps',
        plan: 'basic',
        price: 9.99,
        billing_cycle: 'monthly',
        status: 'suspended'
      },
      {
        user_id: userIds[3], // Alice Wilson
        name: 'VPS Enterprise Plan',
        type: 'vps',
        plan: 'enterprise',
        price: 79.99,
        billing_cycle: 'monthly',
        status: 'active'
      },
      {
        user_id: userIds[3], // Alice Wilson
        name: 'VPS Storage Plan',
        type: 'vps',
        plan: 'storage',
        price: 29.99,
        billing_cycle: 'monthly',
        status: 'active'
      }
    ];

    const serviceIds = [];
    for (const service of services) {
      const nextDueDate = new Date();
      nextDueDate.setMonth(nextDueDate.getMonth() + 1);
      
      const [result] = await connection.execute(
        'INSERT INTO services (user_id, name, type, plan, price, billing_cycle, status, next_due_date, activated_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          service.user_id,
          service.name,
          service.type,
          service.plan,
          service.price,
          service.billing_cycle,
          service.status,
          nextDueDate,
          new Date(Date.now() - Math.random() * 25 * 24 * 60 * 60 * 1000),
          new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
          new Date()
        ]
      );
      serviceIds.push(result.insertId);
    }

    console.log('Sample services created');

    // Create sample VPS instances
    const vpsInstances = [
      {
        service_id: serviceIds[0],
        hostname: 'web-server-01',
        main_ip: '192.168.1.100',
        os: 'Ubuntu 22.04 LTS',
        cpu_cores: 2,
        ram_mb: 4096,
        disk_gb: 50,
        power_status: 'online',
        datacenter: 'US-East-1'
      },
      {
        service_id: serviceIds[1],
        hostname: 'db-server-01',
        main_ip: '192.168.1.101',
        os: 'CentOS 8',
        cpu_cores: 4,
        ram_mb: 8192,
        disk_gb: 100,
        power_status: 'online',
        datacenter: 'US-East-1'
      },
      {
        service_id: serviceIds[2],
        hostname: 'app-server-01',
        main_ip: '192.168.1.102',
        os: 'Ubuntu 20.04 LTS',
        cpu_cores: 2,
        ram_mb: 2048,
        disk_gb: 25,
        power_status: 'online',
        datacenter: 'EU-West-1'
      },
      {
        service_id: serviceIds[3],
        hostname: 'test-server-01',
        main_ip: '192.168.1.103',
        os: 'Debian 11',
        cpu_cores: 1,
        ram_mb: 1024,
        disk_gb: 20,
        power_status: 'offline',
        datacenter: 'US-West-1'
      },
      {
        service_id: serviceIds[4],
        hostname: 'ecom-server-01',
        main_ip: '192.168.1.104',
        os: 'Ubuntu 22.04 LTS',
        cpu_cores: 8,
        ram_mb: 16384,
        disk_gb: 200,
        power_status: 'online',
        datacenter: 'EU-Central-1'
      },
      {
        service_id: serviceIds[5],
        hostname: 'backup-server-01',
        main_ip: '192.168.1.105',
        os: 'CentOS 8',
        cpu_cores: 2,
        ram_mb: 4096,
        disk_gb: 500,
        power_status: 'online',
        datacenter: 'EU-Central-1'
      }
    ];

    for (const vps of vpsInstances) {
      await connection.execute(
        'INSERT INTO vps (service_id, hostname, main_ip, os, cpu_cores, ram_mb, disk_gb, power_status, datacenter, root_password, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          vps.service_id,
          vps.hostname,
          vps.main_ip,
          vps.os,
          vps.cpu_cores,
          vps.ram_mb,
          vps.disk_gb,
          vps.power_status,
          vps.datacenter,
          await bcrypt.hash('vps_root_' + Math.random().toString(36).substring(7), 12),
          new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
          new Date()
        ]
      );
    }

    console.log('Sample VPS instances created');

    // Create sample invoices
    const invoices = [
      {
        user_id: userIds[0],
        invoice_number: 'INV-2024-001',
        subtotal: 59.98,
        total_amount: 59.98,
        status: 'paid',
        issue_date: '2024-01-01',
        due_date: '2024-01-15',
        paid_date: '2024-01-14',
        line_items: JSON.stringify([{name: 'VPS Services', quantity: 1, price: 59.98}])
      },
      {
        user_id: userIds[0],
        invoice_number: 'INV-2024-002',
        subtotal: 59.98,
        total_amount: 59.98,
        status: 'paid',
        issue_date: '2024-02-01',
        due_date: '2024-02-15',
        paid_date: '2024-02-14',
        line_items: JSON.stringify([{name: 'VPS Services', quantity: 1, price: 59.98}])
      },
      {
        user_id: userIds[1],
        invoice_number: 'INV-2024-003',
        subtotal: 9.99,
        total_amount: 9.99,
        status: 'paid',
        issue_date: '2024-01-05',
        due_date: '2024-01-20',
        paid_date: '2024-01-19',
        line_items: JSON.stringify([{name: 'VPS Basic Plan', quantity: 1, price: 9.99}])
      },
      {
        user_id: userIds[1],
        invoice_number: 'INV-2024-004',
        subtotal: 9.99,
        total_amount: 9.99,
        status: 'sent',
        issue_date: '2024-02-05',
        due_date: '2024-02-20',
        line_items: JSON.stringify([{name: 'VPS Basic Plan', quantity: 1, price: 9.99}])
      },
      {
        user_id: userIds[2],
        invoice_number: 'INV-2024-005',
        subtotal: 9.99,
        total_amount: 9.99,
        status: 'overdue',
        issue_date: '2023-12-25',
        due_date: '2024-01-10',
        line_items: JSON.stringify([{name: 'VPS Basic Plan', quantity: 1, price: 9.99}])
      },
      {
        user_id: userIds[3],
        invoice_number: 'INV-2024-006',
        subtotal: 109.98,
        total_amount: 109.98,
        status: 'paid',
        issue_date: '2024-01-10',
        due_date: '2024-01-25',
        paid_date: '2024-01-24',
        line_items: JSON.stringify([{name: 'VPS Enterprise + Storage', quantity: 1, price: 109.98}])
      },
      {
        user_id: userIds[3],
        invoice_number: 'INV-2024-007',
        subtotal: 109.98,
        total_amount: 109.98,
        status: 'sent',
        issue_date: '2024-02-10',
        due_date: '2024-02-25',
        line_items: JSON.stringify([{name: 'VPS Enterprise + Storage', quantity: 1, price: 109.98}])
      }
    ];

    for (const invoice of invoices) {
      await connection.execute(
        'INSERT INTO invoices (user_id, invoice_number, subtotal, total_amount, status, issue_date, due_date, paid_date, line_items, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          invoice.user_id,
          invoice.invoice_number,
          invoice.subtotal,
          invoice.total_amount,
          invoice.status,
          invoice.issue_date,
          invoice.due_date,
          invoice.paid_date || null,
          invoice.line_items,
          new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000),
          new Date()
        ]
      );
    }

    console.log('Sample invoices created');

    console.log('✅ Sample data populated successfully!');
    console.log('\nLogin credentials:');
    console.log('Admin: admin@datawagon.com / admin123');
    console.log('User: john.doe@example.com / password123');

  } catch (error) {
    console.error('Error populating sample data:', error);
  } finally {
    await connection.end();
  }
}

populateSampleData();