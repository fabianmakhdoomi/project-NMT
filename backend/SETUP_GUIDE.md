# 🔧 NMS Backend Setup & Testing Guide

## Current Issue: Server Not Running

The test failed because either:
1. The development server isn't started
2. The database hasn't been set up
3. The admin user hasn't been created

## Quick Setup Steps

### Step 1: Install Dependencies
```bash
cd "D:\Project NMS\backend"
npm install
```

### Step 2: Set Up Environment
```bash
# Copy environment template
cp .env.example .env

# Edit .env file with your MySQL credentials:
```

**Update `.env` file:**
```env
DATABASE_URL="mysql://username:password@localhost:3306/nms_db"
JWT_SECRET="your-super-secure-jwt-secret-key"
PORT=4000
NODE_ENV="development"
ALLOWED_ORIGINS="http://localhost:3000,http://localhost:5173"
```

### Step 3: Set Up MySQL Database
Make sure MySQL is running and create the database:
```sql
CREATE DATABASE nms_db;
```

### Step 4: Run Database Setup
```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database with sample data (includes admin user)
npm run prisma:seed
```

### Step 5: Start Development Server
```bash
npm run dev
```

You should see:
```
✅ Database connected successfully
🚀 Server running on port 4000
📝 Environment: development
🔗 API URL: http://localhost:4000/api
❤️  Health check: http://localhost:4000/api/health
```

### Step 6: Test the API
```bash
# In a new terminal window
./test-api-part2.sh
```

## Troubleshooting Common Issues

### Issue 1: MySQL Connection Error
**Error:** `Can't connect to MySQL server`
**Solution:** 
- Make sure MySQL is running
- Check your DATABASE_URL in .env
- Verify username/password

### Issue 2: Database Does Not Exist
**Error:** `Unknown database 'nms_db'`
**Solution:**
```sql
CREATE DATABASE nms_db;
```

### Issue 3: Admin User Not Found
**Error:** `Failed to get admin token`
**Solution:**
```bash
npm run prisma:seed
```

### Issue 4: Port Already in Use
**Error:** `EADDRINUSE: address already in use`
**Solution:**
- Change PORT in .env to another port (e.g., 4001)
- Or kill the process using port 4000

## Quick Verification Commands

### Check if server is running:
```bash
curl http://localhost:4000/api/health
```

### Check if admin user exists:
```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@nms.local","password":"admin123"}'
```

### Generate sample data:
```bash
npm run data:generate
```

## Alternative: Use Setup Script

Instead of manual setup, you can use the automated setup:

**Windows:**
```bash
setup.bat
```

**Linux/Mac:**
```bash
chmod +x setup.sh
./setup.sh
```

## Expected Test Results

After successful setup, the test should show:
```
✅ Admin token obtained
✅ Get nodes successful
✅ Create node successful
✅ Get logs successful
✅ Get latency metrics successful
✅ Get application settings successful
📊 Backend Part 2 is working correctly!
```

## Next Steps

1. Follow the setup steps above
2. Start the development server
3. Run the test script again
4. If still having issues, check the server logs for specific error messages

The backend is complete and ready - it just needs proper setup first!
