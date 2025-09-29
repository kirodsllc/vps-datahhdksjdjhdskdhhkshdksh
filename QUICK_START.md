# ⚡ Quick Start: Admin Login Setup

## 🚀 Immediate Setup Commands

### **Step 1: Run Setup Script**
```bash
# Windows PowerShell
.\setup-admin-login.ps1

# Or manual setup below
```

### **Step 2: Create Environment File (if not auto-created)**
Create `.env` file with:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=datawagon

JWT_SECRET=your-super-long-random-64-character-jwt-secret-key-change-this
ADMIN_LOGIN_EMAIL=admin@datawagon.com  
ADMIN_LOGIN_PASSWORD=YourSecurePassword123!
NODE_ENV=development
```

### **Step 3: Generate JWT Secret**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### **Step 4: Setup Database**
```bash
# Create database
mysql -u root -p -e "CREATE DATABASE datawagon;"

# Run migrations
npm install
npx knex migrate:latest
```

### **Step 5: Create Admin User**
```bash
# Set admin password
$env:ADMIN_LOGIN_PASSWORD="YourSecurePassword123!"
node scripts/create-admin-user.js
```

### **Step 6: Start & Login**
```bash
npm run dev
# Visit: http://localhost:3000/admin
```

---

## 📧 Default Login Credentials After Setup

**Email:** `admin@datawagon.com`  
**Password:** `YourSecurePassword123!` (or whatever you set)

---

## 🚨 Common Issues & Solutions

### **❌ "Database connection failed"**
```bash
# Check MySQL is running
Get-Service mysql

# Test connection
mysql -u root -p -e "SELECT 1;"
```

### **❌ "JWT_SECRET not set"**
```bash
# Generate and add to .env
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### **❌ "Admin user not found"**
```bash
# Check database
mysql -u root -p -e "SELECT email FROM datawagon.users WHERE role='admin';"

# Recreate if missing
node scripts/create-admin-user.js admin@datawagon.com YourPassword123!
```

### **❌ "Environment variables not loading"**
```bash
# Restart terminal
# Or restart development server
npm run dev
```

---

## ✅ Verification Checklist

- [ ] `.env` file exists with all required variables
- [ ] MySQL database `datawagon` exists and accessible
- [ ] Database migrations completed successfully  
- [ ] Admin user created in database
- [ ] Development server starts without errors
- [ ] Admin login works at `http://localhost:3000/admin`
- [ ] JWT session cookie is created after login

---

## 🎯 One-Line Setup (PowerShell)

```powershell
.\setup-admin-login.ps1; npm install; npx knex migrate:latest; $env:ADMIN_LOGIN_PASSWORD="SecurePassword123!"; node scripts/create-admin-user.js; npm run dev
```

**🎉 Ready for admin login!**
