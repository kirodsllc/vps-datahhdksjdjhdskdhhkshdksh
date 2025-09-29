#🚀 DataWagon Admin Login Setup Script for Windows
# This PowerShell script will help you set up the environment for admin authentication

Write-Host "🚀 DataWagon Admin Login Setup" -ForegroundColor Green
Write-Host "==============================" -ForegroundColor Green

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "📝 Creating .env file..." -ForegroundColor Yellow
    
    $envContent = @"
# 🔐 DataWagon Admin Authentication Environment Configuration

# 🗄️ DATABASE CONFIGURATION (REQUIRED)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=datawagon

# 🔑 JWT SECURITY (REQUIRED) 
# Generate: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=your-jwt-secret-key-please-change-this-to-a-secure-random-string-minimum-64-characters-for-security

# 👤 ADMIN USER SETUP
ADMIN_LOGIN_EMAIL=admin@datawagon.com
ADMIN_LOGIN_PASSWORD=MUST_CHANGE_THIS_TO_SECURE_PASSWORD_1234567890_MINIMUM_16_CHARS

# 🌐 APPLICATION CONFIGURATION
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
"@

    $envContent | Out-File -FilePath ".env" -Encoding UTF8
    Write-Host "✅ .env file created!" -ForegroundColor Green
    Write-Host "⚠️  Please edit .env file with your database credentials" -ForegroundColor Yellow
} else {
    Write-Host "✅ .env file already exists" -ForegroundColor Green
}

# Generate JWT Secret using Node.js
Write-Host "🔑 Generating JWT secret..." -ForegroundColor Yellow
try {
    $jwtSecret = node -e "console.log(require('crypto').randomBytes(64).toString('hex'))" 2>$null
    if ($jwtSecret) {
        Write-Host "✅ JWT secret generated: $($jwtSecret.Substring(0,20))..." -ForegroundColor Green
        Write-Host "📝 Update JWT_SECRET in your .env file with: $jwtSecret" -ForegroundColor Cyan
    } else {
        Write-Host "⚠️  Could not generate JWT secret automatically" -ForegroundColor Yellow
    }
} catch {
    Write-Host "⚠️  Could not generate JWT secret automatically" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "📋 NEXT STEPS:" -ForegroundColor Magenta
Write-Host "==============" -ForegroundColor Magenta
Write-Host "1. ✏️  Edit .env file with your database credentials:" -ForegroundColor White
Write-Host "   - DB_USER (your MySQL username)" -ForegroundColor Gray
Write-Host "   - DB_PASSWORD (your MySQL password)" -ForegroundColor Gray
Write-Host "   - DB_NAME (your database name)" -ForegroundColor Gray
Write-Host "   - JWT_SECRET (generated above)" -ForegroundColor Gray
Write-Host ""
Write-Host "2. 🗄️  Ensure MySQL is running and create database:" -ForegroundColor White
Write-Host "   mysql -u root -p -e `"CREATE DATABASE datawagon;`"" -ForegroundColor Gray
Write-Host ""
Write-Host "3. 📊 Install dependencies and run migrations:" -ForegroundColor White
Write-Host "   npm install" -ForegroundColor Gray
Write-Host "   npx knex migrate:latest" -ForegroundColor Gray
Write-Host ""
Write-Host "4. 👤 Create admin user:" -ForegroundColor White
Write-Host "   `$env:ADMIN_LOGIN_PASSWORD=`"YourSecurePassword123!`"" -ForegroundColor Gray
Write-Host "   node scripts/create-admin-user.js" -ForegroundColor Gray
Write-Host ""
Write-Host "5. 🚀 Start development server:" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "6. 🌐 Login to admin panel:" -ForegroundColor White
Write-Host "   http://localhost:3000/admin" -ForegroundColor Cyan

Write-Host ""
Write-Host "🔧 Environment Variables Information:" -ForegroundColor Magenta
Write-Host "=====================================" -ForegroundColor Magenta
Write-Host "📁 Current directory: $(Get-Location)" -ForegroundColor White
if (Test-Path ".env") {
    Write-Host "✅ .env file: EXISTS" -ForegroundColor Green
    Write-Host "📦 Environment keys found:" -ForegroundColor Cyan
    $envVars = Get-Content ".env" | Where-Object { $_ -match "^[A-Z_]+=.*" } | ForEach-Object { ($_ -split '=')[0] }
    $envVars | ForEach-Object { Write-Host "   - $_" -ForegroundColor Gray }
} else {
    Write-Host "❌ .env file: NOT FOUND" -ForegroundColor Red
}

Write-Host ""
Write-Host "🛠️  TROUBLESHOOTING:" -ForegroundColor Magenta
Write-Host "====================" -ForegroundColor Magenta
Write-Host "❌ Database connection issues:" -ForegroundColor Yellow
Write-Host "   - Check MySQL is running: Get-Service mysql" -ForegroundColor Gray
Write-Host "   - Verify credentials in .env file" -ForegroundColor Gray
Write-Host "   - Test connection: mysql -u \$env:DB_USER -p\$env:DB_PASSWORD -h \$env:DB_HOST" -ForegroundColor Gray
Write-Host ""
Write-Host "❌ JWT secret issues:" -ForegroundColor Yellow
Write-Host "   - Ensure JWT_SECRET is 64+ characters" -ForegroundColor Gray
Write-Host "   - Regenerate: node -e `"console.log(require('crypto').randomBytes(64).toString('hex'))`"" -ForegroundColor Gray
Write-Host ""
Write-Host "❌ Admin user not found:" -ForegroundColor Yellow
Write-Host "   - Check admin user exists in database" -ForegroundColor Gray
Write-Host "   - Recreate admin: node scripts/create-admin-user.js admin@datawagon.com" -ForegroundColor Gray

Write-Host ""
Write-Host "🎉 Setup script complete!" -ForegroundColor Green
Write-Host "📖 See ENVIRONMENT_SETUP.md for detailed instructions" -ForegroundColor Cyan

# Open .env file for editing if it exists
if (Test-Path ".env") {
    Write-Host ""
    $response = Read-Host "Do you want to open .env file for editing? (y/n)"
    if ($response -eq "y" -or $response -eq "yes") {
        notepad ".env"
    }
}
