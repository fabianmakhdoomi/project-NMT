# 🔧 Quick Fix for Development Setup

## Issue: 'ts-node-dev' is not recognized

This happens because the npm dependencies haven't been installed yet.

## Solution:

### 1. Install Dependencies First
```bash
cd "D:\Project NMS\backend"
npm install
```

### 2. Set up Environment
```bash
# Copy the environment template
copy .env.example .env

# Edit .env file and update with your MySQL credentials:
# DATABASE_URL="mysql://username:password@localhost:3306/nms_db"
# JWT_SECRET="your-super-secure-jwt-secret-key"
```

### 3. Set up Database
```bash
# Generate Prisma client
npm run prisma:generate

# Run database migrations (make sure MySQL is running)
npm run prisma:migrate

# Seed the database with initial data
npm run prisma:seed
```

### 4. Start Development Server
```bash
npm run dev
```

## Alternative: Use the Setup Script

Instead of running commands individually, you can use the setup script:

**Windows:**
```bash
setup.bat
```

**Linux/Mac:**
```bash
chmod +x setup.sh
./setup.sh
```

## Verify Installation

After running `npm install`, you should be able to run:
```bash
npm run dev
```

And see output like:
```
✅ Database connected successfully
🚀 Server running on port 4000
📝 Environment: development
🔗 API URL: http://localhost:4000/api
❤️  Health check: http://localhost:4000/api/health
```

## If You Still Get Errors

1. **Check Node.js version**: `node --version` (should be v18+)
2. **Check npm version**: `npm --version`
3. **Clear npm cache**: `npm cache clean --force`
4. **Delete node_modules and reinstall**:
   ```bash
   rmdir /s node_modules  # Windows
   rm -rf node_modules    # Linux/Mac
   npm install
   ```

## MySQL Database Setup

Make sure you have:
1. **MySQL server running**
2. **Database created**: `CREATE DATABASE nms_db;`
3. **User with permissions**: 
   ```sql
   CREATE USER 'nms_user'@'localhost' IDENTIFIED BY 'your_password';
   GRANT ALL PRIVILEGES ON nms_db.* TO 'nms_user'@'localhost';
   FLUSH PRIVILEGES;
   ```
4. **Update .env** with correct connection string

## Quick Test After Setup

```bash
# Test health endpoint
curl http://localhost:4000/api/health

# Should return:
# {
#   "success": true,
#   "message": "Server is healthy",
#   "timestamp": "2024-01-01T00:00:00.000Z",
#   "uptime": 1.234
# }
```
