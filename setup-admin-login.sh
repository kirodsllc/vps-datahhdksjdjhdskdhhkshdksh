#!/bin/bash

# 🚀 DataWagon Admin Login Setup Script
# This script will help you set up the environment for admin authentication

echo "🚀 DataWagon Admin Login Setup"
echo "=============================="

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file..."
    
cat > .env << 'EOF'
# 🔐 DataWagon Admin Authentication Environment Configuration

# 🗄️ DATABASE CONFIGURATION (REQUIRED)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=datawagon

# 🔑 JWT SECURITY (REQUIRED) 
# Generate: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=your-jwt-secret-key-please-change-this-to-a-secure-random-string

# 👤 ADMIN USER SETUP
ADMIN_LOGIN_EMAIL=admin@datawagon.com
ADMIN_LOGIN_PASSWORD=MUST_CHANGE_THIS_TO_SECURE_PASSWORD_1234567890_MINIMUM_16_CHARS

# 🌐 APPLICATION CONFIGURATION
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
EOF

    echo "✅ .env file created!"
    echo "⚠️  Please edit .env file with your database credentials"
else
    echo "✅ .env file already exists"
fi

# Generate JWT Secret
echo "🔑 Generating JWT secret..."
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))" 2>/dev/null)
if [ $? -eq 0 ] && [ ! -z "$JWT_SECRET" ]; then
    echo "✅ JWT secret generated: ${JWT_SECRET:0:20}..."
    echo "📝 Update JWT_SECRET in your .env file with: $JWT_SECRET"
else
    echo "⚠️  Could not generate JWT secret automatically"
    echo "🔧 Please set JWT_SECRET manually in .env file"
fi

echo ""
echo "📋 NEXT STEPS:"
echo "=============="
echo "1. ✏️  Edit .env file with your database credentials:"
echo "   - DB_USER (your MySQL username)"
echo "   - DB_PASSWORD (your MySQL password)" 
echo "   - DB_NAME (your database name)"
echo "   - JWT_SECRET (generated above)"
echo ""
echo "2. 🗄️  Ensure MySQL is running and create database:"
echo "   mysql -u root -p -e 'CREATE DATABASE datawagon;'"
echo ""
echo "3. 📊 Run database migrations:"
echo "   npx knex migrate:latest"
echo ""
echo "4. 👤 Create admin user:"
echo "   export ADMIN_LOGIN_PASSWORD=\"YourSecurePassword123!\""
echo "   node scripts/create-admin-user.js"
echo ""
echo "5. 🚀 Start development server:"
echo "   npm run dev"
echo ""
echo "6. 🌐 Login to admin panel:"
echo "   http://localhost:3000/admin"

echo ""
echo "🔧 Environment Variables Information:"
echo "====================================="
echo "📁 Current directory: $(pwd)"
if [ -f ".env" ]; then
    echo "✅ .env file: EXISTS"
    echo "📦 Environment keys found:"
    grep -E "^[A-Z_]+=.*" .env | cut -d'=' -f1 | sed 's/^/   - /'
else
    echo "❌ .env file: NOT FOUND"
fi

echo ""
echo "🛠️  TROUBLESHOOTING:"
echo "===================="
echo "❌ Database connection issues:"
echo "   - Check MySQL is running: sudo systemctl status mysql"
echo "   - Verify credentials in .env file"
echo "   - Test connection: mysql -u \$DB_USER -p\$DB_PASSWORD -h \$DB_HOST"
echo ""
echo "❌ JWT secret issues:"
echo "   - Ensure JWT_SECRET is 64+ characters"
echo "   - Regenerate: node -e \"console.log(require('crypto').randomBytes(64).toString('hex'))\""
echo ""
echo "❌ Admin user not found:"
echo "   - Check admin user exists: mysql -u \$DB_USER -p\$DB_PASSWORD -e \"SELECT email FROM users WHERE role='admin';\""
echo "   - Recreate admin: node scripts/create-admin-user.js admin@datawagon.com"

echo ""
echo "🎉 Setup script complete!"
echo "📖 See ENVIRONMENT_SETUP.md for detailed instructions"
