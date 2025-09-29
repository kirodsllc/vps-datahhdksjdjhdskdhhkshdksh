#!/usr/bin/env node

/**
 * 🚀 DataWagon Admin Login Setup Verification Script
 * Checks if your environment is properly configured for admin authentication
 */

const knex = require('knex')
const bcrypt = require('bcrypt')
require('dotenv').config()

// Check environment variables
function checkEnvironmentVariables() {
  console.log('🔍 Checking Environment Variables...')
  console.log('=====================================')
  
  const requiredVars = {
    'DB_HOST': process.env.DB_HOST,
    'DB_PORT': process.env.DB_PORT, 
    'DB_USER': process.env.DB_USER,
    'DB_PASSWORD': process.env.DB_PASSWORD,
    'DB_NAME': process.env.DB_NAME,
    'JWT_SECRET': process.env.JWT_SECRET,
    'ADMIN_LOGIN_EMAIL': process.env.ADMIN_LOGIN_EMAIL,
    'ADMIN_LOGIN_PASSWORD': process.env.ADMIN_LOGIN_PASSWORD
  }
  
  let allGood = true
  
  Object.entries(requiredVars).forEach(([key, value]) => {
    if (value) {
      if (key === 'DB_PASSWORD' || key === 'JWT_SECRET') {
        console.log(`✅ ${key}: [SET] ${value.length} characters`)
      } else if (key === 'ADMIN_LOGIN_PASSWORD') {
        console.log(`✅ ${key}: [SET] ${value.length} characters`)
      } else {
        console.log(`✅ ${key}: ${value}`)
      }
    } else {
      console.log(`❌ ${key}: NOT SET`)
      allGood = false
    }
  })
  
  if (allGood) {
    console.log('✅ All environment variables are set!')
  } else {
    console.log('❌ Missing environment variables - check your .env file')
  }
  
  return allGood
}

// Test database connection
async function testDatabaseConnection() {
  console.log('\n🗄️  Testing Database Connection...')
  console.log('=====================================')
  
  const dbConfig = {
    client: 'mysql2',
    connection: {
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '3306'),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      charset: 'utf8mb4'
    },
    pool: { min: 2, max: 10 }
  }
  
  try {
    const db = knex(dbConfig)
    
    // Test basic connection
    await db.raw('SELECT 1 as test')
    console.log('✅ Database connection successful!')
    
    // Check if tables exist
    const tables = await db('information_schema.tables')
      .select('table_name')
      .where('table_schema', process.env.DB_NAME)
      
    const tableNames = tables.map(t => t.table_name)
    console.log(`✅ Found ${tableNames.length} tables:`, tableNames.join(', '))
    
    // Check if users table exists and has data
    if (tableNames.includes('users')) {
      const userCount = await db('users').count('* as count').first()
      console.log(`📊 Users table has ${userCount.count} records`)
      
      // Check for admin users
      const adminCount = await db('users').where('role', 'admin').count('* as count').first()
      console.log(`👤 Found ${adminCount.count} admin users`)
      
      if (adminCount.count === 0) {
        console.log('⚠️  No admin users found - you may need to create one')
      }
    } else {
      console.log('⚠️  Users table not found - run migrations!')
    }
    
    await db.destroy()
    return { success: true, tables: tableNames }
    
  } catch (error) {
    console.log('❌ Database connection failed:', error.message)
    console.log('\n🔧 Troubleshooting:')
    console.log('   - Check MySQL is running')
    console.log('   - Verify database credentials in .env')
    console.log('   - Ensure database exists')
    console.log('   - Test with: mysql -u your_user -p your_database')
    return { success: false, error: error.message }
  }
}

// Check JWT secret strength
function checkJWTSecret() {
  console.log('\n🔑 Checking JWT Secret...')
  console.log('==========================')
  
  const jwtSecret = process.env.JWT_SECRET
  
  if (!jwtSecret) {
    console.log('❌ JWT_SECRET not set!')
    return false
  }
  
  console.log(`✅ JWT_SECRET is set (${jwtSecret.length} characters)`)
  
  if (jwtSecret.length < 32) {
    console.log('⚠️  JWT_SECRET should be at least 32 characters (recommended: 64+)')
    console.log('🔧 Generate a secure one: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"')
  } else if (jwtSecret.length >= 64) {
    console.log('🛡️  JWT_SECRET is very secure!')
  }
  
  // Check if it's the default value
  const defaultKeys = [
    'your-super-long-random-jwt-secret-key-change-this',
    'your-super-long-random',
    'jwt-secret-key',
    'change-this'
  ]
  
  if (defaultKeys.some(key => jwtSecret.includes(key))) {
    console.log('🚨 SECURITY WARNING: Using default JWT_SECRET!')
    console.log('🔧 Change this immediately for production!')
    return false
  }
  
  return true
}

// Main verification function
async function verifySetup() {
  console.log('🚀 DataWagon Admin Authentication Setup Verification')
  console.log('='.repeat(60))
  
  const envCheck = checkEnvironmentVariables()
  const dbCheck = await testDatabaseConnection()
  const jwtCheck = checkJWTSecret()
  
  console.log('\n🎯 Setup Summary')
  console.log('================')
  
  if (envCheck && dbCheck.success && jwtCheck) {
    console.log('🎉 SUCCESS! Your setup is complete and ready!')
    console.log('\n📋 Next steps:')
    console.log('   1. Start development server: npm run dev')
    console.log('   2. Visit admin panel: http://localhost:3000/admin')
    
    if (dbCheck.tables) {
      const hasUsers = dbCheck.tables.includes('users')
      if (!hasUsers) {
        console.log('   3. Run database migrations: npx knex migrate:latest')
      }
    }
  } else {
    console.log('❌ Setup incomplete - please fix the issues above')
    console.log('\n🔧 Common fixes:')
    console.log('   - Create .env file with required variables')
    console.log('   - Set up MySQL database')
    console.log('   - Run: npm install')
    console.log('   - Run: npx knex migrate:latest')
    console.log('   - Run: node scripts/create-admin-user.js')
  }
  
  console.log('\n📚 For detailed setup instructions, see: ENVIRONMENT_SETUP.md')
}

// Export for module usage
if (require.main === module) {
  verifySetup().catch(console.error)
} else {
  module.exports = { verifySetup, checkEnvironmentVariables, testDatabaseConnection, checkJWTSecret }
}
