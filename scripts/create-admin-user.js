#!/usr/bin/env node

/**
 * Script to create an admin user in the database
 * 
 * Required dependencies: mysql2, knex, bcrypt
 * These should be installed via: npm install mysql2 knex bcrypt
 * 
 * Usage: 
 *   node scripts/create-admin-user.js [email] [password]
 *   node scripts/create-admin-user.js admin@example.com  # Generates random password
 */

const bcrypt = require('bcrypt')
const knex = require('knex')

// Database configuration - require environment variables for security
const requiredEnvVars = ['DB_USER', 'DB_PASSWORD', 'DB_NAME']
const missingVars = requiredEnvVars.filter(key => !process.env[key])

if (missingVars.length > 0) {
  console.error('❌ ERROR: Missing required environment variables:')
  console.error('   Missing:', missingVars.join(', '))
  console.error('🔧 Required variables:')
  console.error('   DB_USER: Database username')
  console.error('   DB_PASSWORD: Database password (CRITICAL SECURITY)')
  console.error('   DB_NAME: Database name')
  console.error('   DB_HOST: Database host (optional, defaults to localhost)')
  console.error('   DB_PORT: Database port (optional, defaults to 3306)')
  console.error('')
  console.error('📝 Example .env setup:')
  console.error('   DB_USER=your_db_user')
  console.error('   DB_PASSWORD=your_secure_password')
  console.error('   DB_NAME=datawagon')
  console.error('   DB_HOST=localhost')
  console.error('   DB_PORT=3306')
  process.exit(1)
}

const dbConfig = {
  client: 'mysql2',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    charset: 'utf8mb4',
    timezone: 'UTC'
  },
  pool: {
    min: 2,
    max: 10
  },
  migrations: {
    tableName: 'knex_migrations',
    directory: './backend/src/migrations'
  },
  seeds: {
    directory: './backend/src/seeds'
  }
}

async function createAdminUser(email = 'admin@datawagon.com', password = null, firstName = 'Admin', lastName = 'User') {
  const db = knex(dbConfig)
  
  try {
    console.log('🔐 Creating admin user...')
    
    // Check if user already exists
    const existingUser = await db('users')
      .where('email', email)
      .first()
    
    if (existingUser) {
      console.log(`ℹ️  User with email ${email} already exists`)
      console.log('🔧 Updating existing user to admin role...')
      
      await db('users')
        .where('email', email)
        .update({
          role: 'admin',
          status: 'active',
          updated_at: new Date()
        })
      
      console.log(`✅ User ${email} updated to admin role`)
    } else {
      console.log(`📧 Creating new admin user: ${email}`)
      
      let finalPassword = password
      
      if (!finalPassword) {
        // Generate a secure random password if none provided
        const crypto = require('crypto')
        finalPassword = crypto.randomBytes(24).toString('base64').slice(0, 16)
        
        console.log('🚨 SECURITY WARNING:')
        console.log('===============================================')
        console.log('⚠️  No password provided - generated secure password')
        console.log('🔒 Generated secure password for admin user.')
        console.log('🔐 Save this password IMMEDIATELY: ' + finalPassword)
        console.log('📧 Admin Email: ' + email)
        console.log('===============================================')
        console.log('🚨 CHANGE THIS PASSWORD IMMEDIATELY AFTER LOGIN!')
        console.log('💾 Store this password securely - it will not be shown again.')
      } else {
        console.log('🔐 Using provided password from arguments')
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(finalPassword, 12)
      
      // Create admin user
      await db('users').insert({
        email: email,
        password: hashedPassword,
        first_name: firstName,
        last_name: lastName,
        company: 'DataWagon',
        role: 'admin',
        status: 'active',
        email_verified_at: new Date(),
        balance: 0.00,
        api_key: `admin_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`,
        created_at: new Date(),
        updated_at: new Date()
      })
      
      console.log(`✅ Admin user created successfully!`)
      console.log(`📧 Email: ${email}`)
      
      // Hide provided password completely for security
      console.log(`🔑 Password: [SECURED]`)
      console.log(`✅ Login credentials stored securely in database`)
      
      // Only show generated password with security warning
      if (!password) {
        console.log(`⚠️  NEW GENERATED PASSWORD AVAILABLE:`)
        console.log(`🔐 Email: ${email}`)
        console.log(`🔑 Password: ${finalPassword}`)
        console.log(`🚨 SECURITY PROCEDURE:`)
        console.log(`   📝 1. Copy this password NOW - clear text won't be shown again`)
        console.log(`   🔐 2. Use it to login immediately`)
        console.log(`   ⚙️  3. CHANGE password after first login`)
        console.log(`   🧹 4. Clear terminal history: history -c`)
        console.log(`   📁 5. Keep password in secure password manager ONLY`)
      }
    }
    
    console.log('🎉 Admin user setup complete!')
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message)
    process.exit(1)
  } finally {
    await db.destroy()
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2)
  const email = args[0] || 'admin@datawagon.com'
  const password = args[1] || null  // No default password for security
  const firstName = args[2] || 'Admin'
  const lastName = args[3] || 'User'
  
  console.log('🚀 DataWagon Admin User Creation Script')
  console.log('=====================================')
  
  if (!password) {
    console.log('🔒 Creating admin user without predefined password')
    console.log('✨ A secure random password will be generated automatically')
    console.log('🔐 You can provide a password as the first argument if needed')
    console.log('👉 Example: node scripts/create-admin-user.js admin@example.com mySecurePassword123')
    console.log('=====================================')
  }
  
  await createAdminUser(email, password, firstName, lastName)
}

main().catch(console.error)
