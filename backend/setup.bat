@echo off
echo 🚀 Setting up NMS Backend...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js v18 or higher.
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm.
    pause
    exit /b 1
)

echo 📦 Installing dependencies...
npm install

if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)

echo ⚙️ Setting up environment file...
if not exist .env (
    copy .env.example .env
    echo ✅ Created .env file from .env.example
    echo 📝 Please update the .env file with your configuration before proceeding
    echo.
    echo Required configurations:
    echo - DATABASE_URL: Your MySQL connection string
    echo - JWT_SECRET: A secure random string for JWT signing
    echo.
    echo After updating .env, run:
    echo   npm run prisma:migrate
    echo   npm run prisma:seed
    echo   npm run dev
    pause
    exit /b 0
) else (
    echo ✅ .env file already exists
)

echo 🔑 Generating Prisma client...
npm run prisma:generate

if %errorlevel% neq 0 (
    echo ❌ Failed to generate Prisma client
    pause
    exit /b 1
)

echo 🗄️ Running database migrations...
npm run prisma:migrate

if %errorlevel% neq 0 (
    echo ❌ Failed to run database migrations
    echo Please check your DATABASE_URL in .env file
    pause
    exit /b 1
)

echo 🌱 Seeding database with initial data...
npm run prisma:seed

if %errorlevel% neq 0 (
    echo ⚠️ Failed to seed database, but migration was successful
)

echo.
echo 🎉 Setup completed successfully!
echo.
echo Default admin credentials:
echo   Email: admin@nms.local
echo   Password: admin123
echo.
echo To start the development server:
echo   npm run dev
echo.
echo To open Prisma Studio:
echo   npm run prisma:studio
echo.
echo API will be available at: http://localhost:4000
pause
