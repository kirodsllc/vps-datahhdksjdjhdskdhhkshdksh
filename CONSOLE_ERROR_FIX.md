# 🔧 Console Errors Fix Guide for DataWagon Admin

## 🚨 **Common Console Errors & Solutions:**

### **1. Module Import Errors**
```
Error: Cannot find module '@/config/database'
```

**Solution:** Ensure environment variables are properly loaded:
```bash
# Install missing dependencies
npm install dotenv mysql2 knex bcrypt jsonwebtoken

# Check if .env file exists
ls -la .env
```

---

### **2. Database Connection Errors**
```
Error: ER_ACCESS_DENIED_ERROR
Error: ER_BAD_DB_ERROR  
Error: ECONNREFUSED
```

**Solutions:**
```bash
# Create .env file with database credentials
cat > .env << 'EOF'
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=datawagon

JWT_SECRET=your_super_long_jwt_secret_64_characters_minimum
ADMIN_LOGIN_EMAIL=admin@datawagon.com
ADMIN_LOGIN_PASSWORD=YourSecurePassword123!

NODE_ENV=development
EOF

# Create database
mysql -u root -p -e "CREATE DATABASE datawagon;"

# Run migrations
npx knex migrate:latest
```

---

### **3. JWT Token Errors**
```
Error: jwt.sign Invalid key type
Error: jwt.verify Invalid token
```

**Solution:** Generate proper JWT secret:
```bash
# Generate secure secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Add to .env file
echo "JWT_SECRET=generated_secret_here" >> .env
```

---

### **4. Next.js Path Resolution Errors**
```
Module not found: Can't resolve '@/lib/admin-auth'
```

**Solution:** Check tsconfig.json paths:
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

---

### **5. Database Migration Errors**
```
Error: Cannot read property 'raw' of undefined
Error: Migration failed
```

**Solutions:**
```bash
# Check knex configuration
cat backend/knexfile.ts

# Verify database exists
mysql -u root -p -e "SHOW DATABASES;"

# Run migration manually
npx knex migrate:latest --knexfile backend/knexfile.ts
```

---

## 🛠️ **Complete Fix Commands:**

### **Windows PowerShell:**
```powershell
# 1. Setup environment
.\setup-admin-login.ps1

# 2. Install dependencies  
npm install

# 3. Create database
mysql -u root -p -e "CREATE DATABASE datawagon;"

# 4. Run migrations
npx knex migrate:latest

# 5. Create admin user
$env:ADMIN_LOGIN_PASSWORD="YourSecurePassword123!"
node scripts/create-admin-user.js

# 6. Start development
npm run dev
```

### **Linux/macOS:**
```bash
# 1. Setup environment
chmod +x setup-admin-login.sh
./setup-admin-login.sh

# 2. Install dependencies
npm install

# 3. Create database  
mysql -u root -p -e "CREATE DATABASE datawagon;"

# 4. Run migrations
npx knex migrate:latest

# 5. Create admin user
export ADMIN_LOGIN_PASSWORD="YourSecurePassword123!"
node scripts/create-admin-user.js

# 6. Start development
npm run dev
```

---

## ✅ **Verification Steps:**

1. **Check Environment Variables:**
   ```bash
   node -e "require('dotenv').config(); console.log('DB_HOST:', process.env.DB_HOST); console.log('JWT_SECRET length:', process.env.JWT_SECRET?.length);"
   ```

2. **Test Database Connection:**
   ```bash
   node -e "const mysql = require('mysql2'); const conn = mysql.createConnection({host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME}); conn.connect(err => {if(err) console.error('DB Error:', err.message); else console.log('DB Connected!'); conn.end();});"
   ```

3. **Verify Admin User:**
   ```sql
   mysql -u root -p -e "SELECT email, role FROM datawagon.users WHERE role='admin';"
   ```

---

## 🔍 **Debug Mode:**

Enable debug logging by adding to `.env`:
```env
DEBUG=*
NODE_ENV=development
```

---

## 🚀 **Quick One-Line Fix:**

```bash
# Complete reset and setup
rm -rf node_modules package-lock.json .env && npm install && ./setup-admin-login.sh && mysql -u root -p -e "CREATE DATABASE datawagon;" && npx knex migrate:latest && export ADMIN_LOGIN_PASSWORD="SecurePassword123!" && node scripts/create-admin-user.js && npm run dev
```

**🎉 After running this, your admin login should work at: `http://localhost:3000/admin`**
