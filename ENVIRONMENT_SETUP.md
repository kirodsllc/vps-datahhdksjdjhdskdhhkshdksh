# 🚀 Complete Environment Setup Guide for DataWagon Admin Login

## 📋 Overview
This guide will help you set up your environment properly to connect the database and enable secure admin authentication.

---

## 🔧 Step 1: Create Environment File

Create a `.env` file in your project root directory:

```bash
# Navigate to your project directory
cd /path/to/your/datawagon-project

# Create environment file
touch .env
```

Add the following content to your `.env` file:

```env
# 🔐 DataWagon Admin Authentication Environment Configuration

# ============================================
# 🗄️ DATABASE CONFIGURATION (REQUIRED)
# ============================================
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_database_username
DB_PASSWORD=your_database_password
DB_NAME=datawagon

# ============================================
# 🔑 JWT SECURITY (REQUIRED)
# ============================================
# Generate a strong secret key (64+ characters recommended)
JWT_SECRET=your-super-long-random-jwt-secret-key-change-this-in-production-min-64-characters-required-for-security

# ============================================
# 👤 ADMIN USER SETUP (OPTIONAL)
# ============================================
# Set these before running migrations to create admin user securely
ADMIN_LOGIN_EMAIL=admin@datawagon.com
ADMIN_LOGIN_PASSWORD=your-super-secure-admin-password-change-this-immediately

# ============================================
# 🌐 APPLICATION CONFIGURATION
# ============================================
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 🔑 Step 2: Generate Secure JWT Secret

Generate a secure JWT secret key:

```bash
# Method 1: Using Node.js crypto
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Method 2: Using openssl (if available)
openssl rand -hex 64

# Method 3: Online generator (use only for development)
# Visit: https://generate-secret.vercel.app/64
```

Replace `your-super-long-random-jwt-secret-key-change-this-in-production-min-64-characters-required-for-security` in your `.env` file with the generated secret.

---

## 🗄️ Step 3: Database Setup

### Option A: Using Existing MySQL Database

If you have an existing MySQL database:

1. **Update Database Credentials:**
   ```env
   DB_HOST=your-database-host
   DB_PORT=3306
   DB_USER=your-database-username  
   DB_PASSWORD=your-secure-database-password
   DB_NAME=your-database-name
   ```

2. **Verify Database Connection:**
   ```bash
   # Test connection
   mysql -h your-host -u your-username -p your-database-name
   ```

### Option B: Using Docker MySQL (Recommended)

Create a `docker-compose.yml` file:

```yaml
version: '3.8'
services:
  mysql:
    image: mysql:8.0
    container_name: datawagon-mysql
    environment:
      MYSQL_ROOT_PASSWORD: root_password_123
      MYSQL_DATABASE: datawagon
      MYSQL_USER: datawagon_user
      MYSQL_PASSWORD: datawagon_password_123
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql
      - ./database-init:/docker-entrypoint-initdb.d
    restart: unless-stopped

volumes:
  mysql_data:
```

Start the database:

```bash
docker-compose up -d mysql
```

Update your `.env` file:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=datawagon_user
DB_PASSWORD=datawagon_password_123
DB_NAME=datawagon
```

---

## 📊 Step 4: Run Database Migrations

Install dependencies and run migrations:

```bash
# Install required packages
npm install

# Run database migrations
npx knex migrate:latest --knexfile backend/src/knexfile.js

# Or if using direct migration
npx knex migrate:latest
```

---

## 👤 Step 5: Create Admin User

### Method 1: Using Environment Variables (Recommended)

Set admin credentials in your `.env`:
```env
ADMIN_LOGIN_EMAIL=admin@datawagon.com
ADMIN_LOGIN_PASSWORD=YourSecurePassword123!
```

Run the migration:
```bash
node scripts/create-admin-user.js
```

### Method 2: Using Script with Arguments

```bash
# Create admin with custom credentials
node scripts/create-admin-user.js admin@yourcompany.com YourSuperSecurePassword123!

# Generate random password (script will show it)
node scripts/create-admin-user.js admin@datawagon.com
```

---

## 🔧 Step 6: Verify Setup

1. **Check Environment Variables:**
   ```bash
   node -e "console.log('DB_HOST:', process.env.DB_HOST); console.log('JWT_SECRET length:', process.env.JWT_SECRET?.length); console.log('ADMIN_EMAIL:', process.env.ADMIN_LOGIN_EMAIL);"
   ```

2. **Test Database Connection:**
   ```bash
   node -e "const knex = require('knex')(require('./backend/src/knexfile')); knex.raw('SELECT 1').then(() => { console.log('✅ Database connected!'); process.exit(0); }).catch(err => { console.error('❌ Database error:', err.message); process.exit(1); });"
   ```

3. **Start Development Server:**
   ```bash
   npm run dev
   ```

---

## 🎯 Step 7: Login to Admin Panel

1. **Navigate to Admin Panel:**
   ```
   http://localhost:3000/admin
   ```

2. **Use Your Admin Credentials:**
   - **Email:** `admin@datawagon.com` (or your custom email)
   - **Password:** Your secure password from setup

3. **Success Indicators:**
   - ✅ Login form accepts credentials
   - ✅ Redirects to admin dashboard
   - ✅ Session cookie is set
   - ✅ Logged in `activity_logs` table

---

## 🛠️ Troubleshooting Guide

### Common Issues:

**❌ "Database connection failed"**
```bash
# Check database is running
docker-compose ps mysql
# or
mysql -h localhost -u your-user -p your-db

# Verify environment variables
node -e "console.log(process.env.DB_HOST, process.env.DB_USER)"
```

**❌ "JWT_SECRET environment variable not set"**
```bash
# Check JWT_SECRET is set
node -e "console.log('JWT_SECRET exists:', !!process.env.JWT_SECRET)"
```

**❌ "Admin user not found"**
```bash
# Check if admin user exists in database
mysql -u your-user -p your-db -e "SELECT email, role FROM users WHERE role='admin';"

# Recreate admin user if missing
export ADMIN_LOGIN_PASSWORD="YourNewPassword123!"
node scripts/create-admin-user.js
```

**❌ "Environment variables not loading"**
```bash
# Restart development server
npm run dev

# Or restart terminal session
source .env
npm run dev
```

---

## 🔒 Security Checklist

Before going to production:

- [ ] Change default admin password
- [ ] Use environment-specific JWT secrets
- [ ] Enable HTTPS
- [ ] Use strong database passwords
- [ ] Disable development logging
- [ ] Set NODE_ENV=production
- [ ] Review database permissions
- [ ] Enable database SSL

---

## 📞 Quick Commands Reference

```bash
# Complete setup from scratch
docker-compose up -d mysql
npm install
cp .env.example .env
# Edit .env with your values
npx knex migrate:latest
export ADMIN_LOGIN_PASSWORD="YourSecurePassword123!"
node scripts/create-admin-user.js
npm run dev

# Check login
curl -X POST http://localhost:3000/api/admin/auth \
  -H "Content-Type: application/json" \
  -d '{"username":"admin@datawagon.com","password":"YourSecurePassword123!"}'
```

---

## ✅ Success Verification

When everything is working correctly, you should see:

1. ✅ **Environment loaded** - No missing environment variable errors
2. ✅ **Database connected** - Migration successful 
3. ✅ **Admin user created** - Login successful
4. ✅ **JWT tokens working** - Session maintained
5. ✅ **Admin panel accessible** - Full functionality

**🎉 Your DataWagon admin authentication is now fully configured!**
