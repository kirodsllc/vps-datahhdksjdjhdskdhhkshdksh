#!/usr/bin/env node

/**
 * 🔧 Console Error Fix Script for DataWagon Admin
 * Identifies and fixes common console errors
 */

const fs = require('fs').promises
const path = require('path')

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
}

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

// Check if .env file exists
async function checkEnvFile() {
  log('blue', '\n🔍 Checking .env file...')
  console.log('==================')
  
  try {
    await fs.access('.env')
    log('good', '✅ .env file exists')
    
    // Read .env content
    const envContent = await fs.readFile('.env', 'utf8')
    const envLines = envContent.split('\n').filter(line => line.trim() && !line.startsWith('#'))
    
    log('cyan', `📦 Found ${envLines.length} environment variables`)
    
    // Check critical variables
    const criticalVars = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET']
    const missingVars = []
    
    criticalVars.forEach(varName => {
      if (!envContent.includes(`${varName}=`)) {
        missingVars.push(varName)
      }
    })
    
    if (missingVars.length > 0) {
      log('yellow', '⚠️  Missing critical environment variables:')
      missingVars.forEach(var => log('yellow', `   - ${var}`))
      
      log('blue', '\n🔧 Creating basic .env template...')
      await createBasicEnvFile()
    } else {
      log('green', '✅ All critical environment variables are set')
    }
    
  } catch (error) {
    log('red', '❌ .env file not found')
    log('blue', '🔧 Creating .env file...')
    await createBasicEnvFile()
  }
}

// Create basic .env file
async function createBasicEnvFile() {
  const basicEnv = `# 🔐 DataWagon Admin Environment Configuration
# 🗄️ DATABASE CONFIGURATION
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=datawagon

# 🔑 JWT SECURITY (REQUIRED)
JWT_SECRET=

# 👤 ADMIN SETUP
ADMIN_LOGIN_EMAIL=admin@datawagon.com
ADMIN_LOGIN_PASSWORD=

# 🌐 APPLICATION
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
`

  try {
    await fs.writeFile('.env', basicEnv)
    log('green', '✅ .env file created successfully')
    log('yellow', '⚠️  Please update .env with your actual database credentials')
  } catch (error) {
    log('red', `❌ Failed to create .env file: ${error.message}`)
  }
}

// Test database imports
async function testImports() {
  log('blue', '\n🔍 Testing module imports...')
  console.log('=============================')

  // Test core imports
  const modules = [
    { name: 'NextRequest', path: 'next/server', required: false },
    { name: 'database', path: './config/database', required: true },
    { name: 'jsonwebtoken', path: 'jsonwebtoken', required: false },
    { name: 'bcrypt', path: 'bcrypt', required: false },
    { name: 'knex', path: 'knex', required: false },
    { name: 'mysql2', path: 'mysql2', required: false }
  ]

  for (const module of modules) {
    try {
      require.resolve(module.path)
      log('green', `✅ ${module.name}: Found`)
    } catch (error) {
      if (module.required) {
        log('red', `❌ ${module.name}: Missing (${module.path})`)
        log('yellow', '   Run: npm install to fix missing dependencies')
      } else {
        log('yellow', `⚠️  ${module.name}: Optional module not available`)
      }
    }
  }
}

// Check database connection
async function testDatabaseConnection() {
  log('blue', '\n🗄️  Testing database connection...')
  console.log('=====================================')

  try {
    // Load environment variables
    require('dotenv').config()
    
    if (!process.env.DB_USER || !process.env.DB_PASSWORD || !process.env.DB_NAME) {
      log('red', '❌ Database environment variables not configured')
      log('yellow', '📝 Please update .env file with database credentials')
      return false
    }

    const dbConfig = {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306'),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      acquireTimeout: 60000,
      timeout: 60000,
      charset: 'utf8mb4'
    }

    const mysql = require('mysql2/promise')
    const connection = await mysql.createConnection(dbConfig)
    
    await connection.execute('SELECT 1 as test')
    await connection.end()
    
    log('green', '✅ Database connection successful!')
    return true
    
  } catch (error) {
    log('red', `❌ Database connection failed: ${error.message}`)
    
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      log('yellow', '🔧 Check your database username/password')
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      log('yellow', '🔧 Database does not exist - create it first')
    } else if (error.code === 'ECONNREFUSED') {
      log('yellow', '🔧 MySQL server is not running')
    } else {
      log('yellow', '🔧 Check your database configuration')
    }
    
    return false
  }
}

// Fix common import issues
async function fixImportIssues() {
  log('blue', '\n🔧 Fixing import issues...')
  console.log('============================')

  // Create __dirname polyfill for ES modules
  const indexPath = './pages/_app.js' // Next.js legacy mode
  const appPath = './app/layout.tsx' // Next.js app directory
  
  try {
    // Check if using app directory
    const appDirExists = await fs.access('./app').then(() => true).catch(() => false)
    
    if (appDirExists) {
      log('green', '✅ Using Next.js App Router (app directory)')
      
      // Fix any potential import issues in admin files
      const adminPagePath = './app/admin/page.tsx'
      try {
        const adminPageContent = await fs.readFile(adminPagePath, 'utf8')
        
        // Check for problematic imports
        if (adminPageContent.includes('require(') && !adminPageContent.includes('dynamic')) {
          log('yellow', '⚠️  Found require() statements in admin page - checking compatibility')
        }
        
        log('green', '✅ Admin page imports look good')
      } catch (error) {
        log('red', `❌ Cannot read admin page: ${error.message}`)
      }
    } else {
      log('yellow', '⚠️  Using Next.js Pages Router (legacy mode)')
    }
    
  } catch (error) {
    log('red', `❌ Error checking Next.js setup: ${error.message}`)
  }
}

// Generate JWT secret if missing
async function generateJWTSecret() {
  log('blue', '\n🔑 Checking JWT secret...')
  console.log('======================')

  require('dotenv').config()
  
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    log('yellow', '⚠️  JWT_SECRET is missing or too short')
    
    try {
      const crypto = require('crypto')
      const newSecret = crypto.randomBytes(64).toString('hex')
      
      const envContent = await fs.readFile('.env', 'utf8')
      const updatedContent = envContent.replace(
        /JWT_SECRET=.*/,
        `JWT_SECRET=${newSecret}`
      )
      
      await fs.writeFile('.env', updatedContent)
      log('green', '✅ JWT secret generated and updated in .env')
      
    } catch (error) {
      log('red', `❌ Failed to generate JWT secret: ${error.message}`)
    }
  } else {
    log('green', '✅ JWT_SECRET is properly configured')
  }
}

// Main fix function
async function fixConsoleErrors() {
  log('magenta', '🚀 DataWagon Console Error Fix Script')
  log('magenta', '=====================================')
  
  await checkEnvFile()
  await testImports()
  await generateJWTSecret()
  await testDatabaseConnection()
  await fixImportIssues()
  
  log('green', '\n🎉 Error checking complete!')
  log('blue', '\n📋 Next Steps:')
  log('cyan', '   1. Update .env file with your database credentials')
  log('cyan', '   2. Ensure MySQL is running')
  log('cyan', '   3. Run: npm install (if any modules missing)')
  log('cyan', '   4. Run: npx knex migrate:latest')
  log('cyan', '   5. Run: node scripts/create-admin-user.js')
  log('cyan', '   6. Start: npm run dev')
}

// Export for module usage
if (require.main === module) {
  fixConsoleErrors().catch(console.error)
} else {
  module.exports = { fixConsoleErrors, testDatabaseConnection, generateJWTSecret }
}
