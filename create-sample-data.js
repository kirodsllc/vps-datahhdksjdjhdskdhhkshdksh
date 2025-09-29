const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function createSampleData() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'datawagon',
    password: 'datawagon123',
    database: 'datawagon_db'
  });

  try {
    console.log('Connected to database');

    // Create tables if they don't exist
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        company VARCHAR(255),
        role ENUM('admin', 'user', 'reseller') DEFAULT 'user',
        status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
        balance DECIMAL(10,2) DEFAULT 0.00,
        api_key VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        last_login_at TIMESTAMP NULL
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS vps (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        hostname VARCHAR(255),
        main_ip VARCHAR(45),
        os VARCHAR(100),
        cpu_cores INT,
        ram_mb INT,
        disk_gb INT,
        power_status VARCHAR(50) DEFAULT 'stopped',
        datacenter VARCHAR(100),
        plan_type VARCHAR(50),
        monthly_cost DECIMAL(10,2),
        root_password VARCHAR(255),
        ssh_port INT DEFAULT 22,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        activated_at TIMESTAMP NULL,
        password_changed_at TIMESTAMP NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS invoices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        invoice_number VARCHAR(100) UNIQUE,
        total_amount DECIMAL(10,2),
        status ENUM('paid', 'pending', 'overdue') DEFAULT 'pending',
        due_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);

    await connection.execute(`
      CREATE TABLE IF NOT EXISTS activity_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        admin_id INT NULL,
        action VARCHAR(100),
        details TEXT,
        target_user_id INT NULL,
        target_vps_id INT NULL,
        target_order_id INT NULL,
        ip_address VARCHAR(45),
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('Tables created successfully');

    // Clear existing data
    await connection.execute('DELETE FROM activity_logs');
    await connection.execute('DELETE FROM invoices');
    await connection.execute('DELETE FROM vps');
    await connection.execute('DELETE FROM users');

    // Reset auto increment
    await connection.execute('ALTER TABLE users AUTO_INCREMENT = 1');
    await connection.execute('ALTER TABLE vps AUTO_INCREMENT = 1');
    await connection.execute('ALTER TABLE invoices AUTO_INCREMENT = 1');
    await connection.execute('ALTER TABLE activity_logs AUTO_INCREMENT = 1');

    // Create sample users
    const hashedPassword = await bcrypt.hash('password123', 12);
    const adminPassword = await bcrypt.hash('admin123', 12);

    const users = [
      {
        email: 'admin@datawagon.com',
        password: adminPassword,
        first_name: 'Admin',
        last_name: 'User',
        role: 'admin',
        status: 'active',
        balance: 0.00
      },
      {
        email: 'john.doe@example.com',
        password: hashedPassword,
        first_name: 'John',
        last_name: 'Doe',
        company: 'Tech Corp',
        role: 'user',
        status: 'active',
        balance: 150.00
      },
      {
        email: 'jane.smith@example.com',
        password: hashedPassword,
        first_name: 'Jane',
        last_name: 'Smith',
        company: 'Design Studio',
        role: 'user',
        status: 'active',
        balance: 75.50
      },
      {
        email: 'bob.johnson@example.com',
        password: hashedPassword,
        first_name: 'Bob',
        last_name: 'Johnson',
        company: 'Startup Inc',
        role: 'user',
        status: 'suspended',
        balance: -25.00
      },
      {
        email: 'alice.wilson@example.com',
        password: hashedPassword,
        first_name: 'Alice',
        last_name: 'Wilson',
        company: 'E-commerce Ltd',
        role: 'user',
        status: 'active',
        balance: 200.00
      }
    ];

    for (const user of users) {
      await connection.execute(
        'INSERT INTO users (email, password, first_name, last_name, company, role, status, balance, api_key, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          user.email,
          user.password,
          user.first_name,
          user.last_name,
          user.company || null,
          user.role,
          user.status,
          user.balance,
          Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
          new Date(),
          user.role === 'admin' ? new Date() : new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)
        ]
      );
    }

    console.log('Sample users created');

    // Create sample VPS instances
    const vpsInstances = [
      {
        user_id: 2, // John Doe
        hostname: 'web-server-01',
        main_ip: '192.168.1.100',
        os: 'Ubuntu 22.04 LTS',
        cpu_cores: 2,
        ram_mb: 4096,
        disk_gb: 50,
        power_status: 'running',
        datacenter: 'US-East-1',
        plan_type: 'standard',
        monthly_cost: 19.99
      },
      {
        user_id: 2, // John Doe
        hostname: 'db-server-01',
        main_ip: '192.168.1.101',
        os: 'CentOS 8',
        cpu_cores: 4,
        ram_mb: 8192,
        disk_gb: 100,
        power_status: 'running',
        datacenter: 'US-East-1',
        plan_type: 'premium',
        monthly_cost: 39.99
      },
      {
        user_id: 3, // Jane Smith
        hostname: 'app-server-01',
        main_ip: '192.168.1.102',
        os: 'Ubuntu 20.04 LTS',
        cpu_cores: 2,
        ram_mb: 2048,
        disk_gb: 25,
        power_status: 'running',
        datacenter: 'EU-West-1',
        plan_type: 'basic',
        monthly_cost: 9.99
      },
      {
        user_id: 4, // Bob Johnson
        hostname: 'test-server-01',
        main_ip: '192.168.1.103',
        os: 'Debian 11',
        cpu_cores: 1,
        ram_mb: 1024,
        disk_gb: 20,
        power_status: 'stopped',
        datacenter: 'US-West-1',
        plan_type: 'basic',
        monthly_cost: 9.99
      },
      {
        user_id: 5, // Alice Wilson
        hostname: 'ecom-server-01',
        main_ip: '192.168.1.104',
        os: 'Ubuntu 22.04 LTS',
        cpu_cores: 8,
        ram_mb: 16384,
        disk_gb: 200,
        power_status: 'running',
        datacenter: 'EU-Central-1',
        plan_type: 'enterprise',
        monthly_cost: 79.99
      },
      {
        user_id: 5, // Alice Wilson
        hostname: 'backup-server-01',
        main_ip: '192.168.1.105',
        os: 'CentOS 8',
        cpu_cores: 2,
        ram_mb: 4096,
        disk_gb: 500,
        power_status: 'running',
        datacenter: 'EU-Central-1',
        plan_type: 'storage',
        monthly_cost: 29.99
      }
    ];

    for (const vps of vpsInstances) {
      await connection.execute(
        'INSERT INTO vps (user_id, hostname, main_ip, os, cpu_cores, ram_mb, disk_gb, power_status, datacenter, plan_type, monthly_cost, root_password, created_at, activated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          vps.user_id,
          vps.hostname,
          vps.main_ip,
          vps.os,
          vps.cpu_cores,
          vps.ram_mb,
          vps.disk_gb,
          vps.power_status,
          vps.datacenter,
          vps.plan_type,
          vps.monthly_cost,
          await bcrypt.hash('vps_root_' + Math.random().toString(36).substring(7), 12),
          new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
          new Date(Date.now() - Math.random() * 25 * 24 * 60 * 60 * 1000)
        ]
      );
    }

    console.log('Sample VPS instances created');

    // Create sample invoices
    const invoices = [
      {
        user_id: 2,
        invoice_number: 'INV-2024-001',
        total_amount: 59.98,
        status: 'paid',
        due_date: '2024-01-15'
      },
      {
        user_id: 2,
        invoice_number: 'INV-2024-002',
        total_amount: 59.98,
        status: 'paid',
        due_date: '2024-02-15'
      },
      {
        user_id: 3,
        invoice_number: 'INV-2024-003',
        total_amount: 9.99,
        status: 'paid',
        due_date: '2024-01-20'
      },
      {
        user_id: 3,
        invoice_number: 'INV-2024-004',
        total_amount: 9.99,
        status: 'pending',
        due_date: '2024-02-20'
      },
      {
        user_id: 4,
        invoice_number: 'INV-2024-005',
        total_amount: 9.99,
        status: 'overdue',
        due_date: '2024-01-10'
      },
      {
        user_id: 5,
        invoice_number: 'INV-2024-006',
        total_amount: 109.98,
        status: 'paid',
        due_date: '2024-01-25'
      },
      {
        user_id: 5,
        invoice_number: 'INV-2024-007',
        total_amount: 109.98,
        status: 'pending',
        due_date: '2024-02-25'
      }
    ];

    for (const invoice of invoices) {
      await connection.execute(
        'INSERT INTO invoices (user_id, invoice_number, total_amount, status, due_date, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [
          invoice.user_id,
          invoice.invoice_number,
          invoice.total_amount,
          invoice.status,
          invoice.due_date,
          new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000)
        ]
      );
    }

    console.log('Sample invoices created');

    // Create sample activity logs
    const activities = [
      { user_id: 1, action: 'login_success', details: 'Admin logged in successfully' },
      { user_id: 2, action: 'login_success', details: 'User logged in successfully' },
      { user_id: 2, action: 'vps_start', details: 'Started VPS web-server-01', target_vps_id: 1 },
      { user_id: 3, action: 'login_success', details: 'User logged in successfully' },
      { user_id: 3, action: 'password_changed', details: 'VPS password changed', target_vps_id: 3 },
      { admin_id: 1, action: 'user_created', details: 'New user created', target_user_id: 5 },
      { user_id: 5, action: 'vps_restart', details: 'Restarted VPS ecom-server-01', target_vps_id: 5 }
    ];

    for (const activity of activities) {
      await connection.execute(
        'INSERT INTO activity_logs (user_id, admin_id, action, details, target_user_id, target_vps_id, ip_address, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          activity.user_id || null,
          activity.admin_id || null,
          activity.action,
          activity.details,
          activity.target_user_id || null,
          activity.target_vps_id || null,
          '192.168.1.' + Math.floor(Math.random() * 255),
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)
        ]
      );
    }

    console.log('Sample activity logs created');
    console.log('✅ Sample data created successfully!');
    console.log('\nLogin credentials:');
    console.log('Admin: admin@datawagon.com / admin123');
    console.log('User: john.doe@example.com / password123');

  } catch (error) {
    console.error('Error creating sample data:', error);
  } finally {
    await connection.end();
  }
}

createSampleData();