#!/bin/bash

echo "🚀 Setting up NMS Backend..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js v18 or higher."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm."
    exit 1
fi

echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "⚙️ Setting up environment file..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ Created .env file from .env.example"
    echo "📝 Please update the .env file with your configuration before proceeding"
    echo ""
    echo "Required configurations:"
    echo "- DATABASE_URL: Your MySQL connection string"
    echo "- JWT_SECRET: A secure random string for JWT signing"
    echo ""
    echo "After updating .env, run:"
    echo "  npm run prisma:migrate"
    echo "  npm run prisma:seed"
    echo "  npm run dev"
    exit 0
else
    echo "✅ .env file already exists"
fi

echo "🔑 Generating Prisma client..."
npm run prisma:generate

if [ $? -ne 0 ]; then
    echo "❌ Failed to generate Prisma client"
    exit 1
fi

echo "🗄️ Running database migrations..."
npm run prisma:migrate

if [ $? -ne 0 ]; then
    echo "❌ Failed to run database migrations"
    echo "Please check your DATABASE_URL in .env file"
    exit 1
fi

echo "🌱 Seeding database with initial data..."
npm run prisma:seed

if [ $? -ne 0 ]; then
    echo "⚠️ Failed to seed database, but migration was successful"
fi

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "Default admin credentials:"
echo "  Email: admin@nms.local"
echo "  Password: admin123"
echo ""
echo "To start the development server:"
echo "  npm run dev"
echo ""
echo "To open Prisma Studio:"
echo "  npm run prisma:studio"
echo ""
echo "API will be available at: http://localhost:4000"
