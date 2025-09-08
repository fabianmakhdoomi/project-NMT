#!/bin/bash

# Quick startup script for NMS backend
echo "🚀 Starting NMS Backend Server..."
echo "================================="

# Check if we're in the backend directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Not in backend directory!"
    echo "Please run: cd /d/Project\\ NMS/backend"
    exit 1
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "⚠️  Warning: .env file not found!"
    echo "Please ensure database connection is configured"
fi

# Start the development server
echo "🔄 Starting development server..."
echo "Backend will be available at: http://localhost:4000"
echo "Press Ctrl+C to stop"
echo ""

npm run dev
