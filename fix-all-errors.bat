@echo off
REM 🔧 DataWagon Console Errors Fix Script for Windows

echo 🚀 DataWagon Console Errors Fix Script
echo ======================================

REM Check Node.js version
echo 🔍 Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js not found - please install Node.js first
    pause
    exit /b 1
)
echo ✅ Node.js found

REM Install missing dependencies
echo 📦 Installing required dependencies...
call npm install dotenv mysql2 knex bcrypt jsonwebtoken --save
if errorlevel 1 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)
echo ✅ Dependencies installed

REM Create .env file if it doesn't exist
if not exist ".env" (
    echo 📝 Creating .env file...
    echo # 🔐 DataWagon Admin Environment Configuration > .env
    echo # 🗄️ DATABASE CONFIGURATION >> .env
    echo DB_HOST=localhost >> .env
    echo DB_PORT=3306 >> .env
    echo DB_USER=root >> .env
    echo DB_PASSWORD= >> .env
    echo DB_NAME=datawagon >> .env
    echo. >> .env
    echo # 🔑 JWT SECURITY >> .env
    echo JWT_SECRET=MUST_CHANGE_THIS_TO_SECURE_PASSWORD_1234567890_MINIMUM_64_CHARS >> .env
    echo. >> .env
    echo # 👤 ADMIN SETUP >> .env
    echo ADMIN_LOGIN_EMAIL=admin@datawagon.com >> .env
    echo ADMIN_LOGIN_PASSWORD=MUST_CHANGE_THIS_TO_SECURE_PASSWORD_1234567890_MINIMUM_16_CHARS >> .env
    echo. >> .env
    echo # 🌐 APPLICATION >> .env
    echo NODE_ENV=development >> .env
    echo NEXT_PUBLIC_APP_URL=http://localhost:3000 >> .env
    echo ✅ .env file created
) else (
    echo ✅ .env file already exists
)

REM Test environment loading
echo 🔍 Testing environment variables...
node -e "require('dotenv').config(); console.log('DB_HOST:', process.env.DB_HOST || 'NOT SET'); console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'SET (' + process.env.JWT_SECRET.length + ' chars)' : 'NOT SET');" 2>nul
if errorlevel 1 (
    echo ⚠️  Environment loading issue - please check .env file
)

REM Test database modules
echo 🔍 Testing module imports...
node -e "try { require('mysql2'); console.log('✅ mysql2: OK'); } catch(e) { console.log('❌ mysql2:', e.message); }" 2>nul
node -e "try { require('knex'); console.log('✅ knex: OK'); } catch(e) { console.log('❌ knex:', e.message); }" 2>nul
node -e "try { require('bcrypt'); console.log('✅ bcrypt: OK'); } catch(e) { console.log('❌ bcrypt:', e.message); }" 2>nul
node -e "try { require('jsonwebtoken'); console.log('✅ jsonwebtoken: OK'); } catch(e) { console.log('❌ jsonwebtoken:', e.message); }" 2>nul

echo.
echo 🎯 SETUP INSTRUCTIONS:
echo ======================
echo 1. ✏️  Edit .env file with your database credentials
echo 2. 🗄️  Create MySQL database: mysql -u root -p -e "CREATE DATABASE datawagon;"
echo 3. 📊 Run migrations: npx knex migrate:latest  
echo 4. 👤 Create admin user: node scripts/create-admin-user.js
echo 5. 🚀 Start server: npm run dev
echo 6. 🌐 Login at: http://localhost:3000/admin
echo.
echo 📚 See CONSOLE_ERROR_FIX.md for detailed instructions
echo.

REM Offer to open .env file for editing
set /p open_env="Do you want to open .env file for editing? (y/n): "
if /i "%open_env%"=="y" (
    notepad .env
)

echo.
echo 🎉 Fix script completed!
pause
