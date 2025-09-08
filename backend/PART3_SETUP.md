# 🔧 NMS Backend Part 3 Setup Guide

## New Features Added in Part 3

✅ **Background Jobs System** - Real-time monitoring
✅ **Professional Logging** - Winston logging system  
✅ **API Documentation** - OpenAPI/Swagger integration
✅ **Enhanced Settings** - Job control and configuration
✅ **System Utilities** - Production-ready tooling

## Quick Setup for Part 3

### 1. Install New Dependencies
```bash
cd "D:\Project NMS\backend"
npm install
```

This will install the new Part 3 dependencies:
- `winston` - Professional logging system
- `ping` - Network ping functionality
- `net-snmp` - SNMP monitoring capabilities
- `swagger-jsdoc` - OpenAPI documentation generation
- `swagger-ui-express` - Interactive API documentation
- `node-cron` - Job scheduling utilities

### 2. Update Database (if needed)
```bash
# Generate Prisma client with new features
npm run prisma:generate

# Update settings (run seed again to add new settings)
npm run prisma:seed
```

### 3. Start the Enhanced Server
```bash
npm run dev
```

You should now see additional startup messages:
```
info: Database connected successfully
info: Server running on port 4000
info: API Docs: http://localhost:4000/api/docs  # NEW!
info: Background jobs started successfully      # NEW!
```

### 4. Test Part 3 Features
```bash
# Test all Part 3 functionality
chmod +x test-api-part3.sh
./test-api-part3.sh

# Or test everything
npm run test:all
```

## New Endpoints Available

### **Background Jobs Control** 
- `GET /api/jobs` - View all job statuses
- `POST /api/jobs/ping/trigger` - Manual ping test
- `POST /api/jobs/snmp/trigger` - Manual SNMP collection

### **API Documentation**
- `GET /api/docs` - Interactive Swagger UI
- `GET /api/docs.json` - OpenAPI specification

### **Enhanced Settings**
- Ping intervals, SNMP polling, data retention
- Job concurrency limits and timeouts

## Verification Checklist

✅ **Background Jobs Running**
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/api/jobs
# Should show 3 jobs (ping, snmp, cleanup) with isRunning: true
```

✅ **API Documentation Available**
```bash
open http://localhost:4000/api/docs
# Should open interactive Swagger UI
```

✅ **Logging System Active**
- Check `logs/` directory for log files
- Console should show structured logging output

✅ **Real-time Monitoring Working**
```bash
# Trigger manual ping to test
curl -X POST -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/api/jobs/ping/trigger
# Should return ping results for all nodes
```

## Troubleshooting

### Issue: Jobs not starting
**Check:** Background jobs enabled in settings
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:4000/api/settings/enable_background_jobs
```

### Issue: SNMP not working
**Common causes:**
- No SNMP-enabled nodes configured
- Incorrect community strings
- Network firewall blocking SNMP (port 161)

### Issue: Ping failures
**Common causes:**
- Nodes with unreachable IP addresses
- Network connectivity issues
- Ping command not available (Windows)

### Issue: Documentation not loading
**Check:** Swagger dependencies installed
```bash
npm list swagger-ui-express swagger-jsdoc
```

## Configuration Options

Edit these settings via API or directly in database:

```json
{
  "ping_interval": "60",           // Ping every 60 seconds
  "snmp_interval": "300",          // SNMP every 5 minutes  
  "max_concurrent_pings": "10",    // Max 10 simultaneous pings
  "max_concurrent_snmp": "5",      // Max 5 SNMP requests
  "log_retention_days": "30",      // Keep logs 30 days
  "metric_retention_days": "30"    // Keep metrics 30 days
}
```

## Production Deployment

For production deployment, ensure:

1. **Environment Variables**
   ```env
   NODE_ENV=production
   LOG_LEVEL=warn
   PING_INTERVAL_SEC=60
   SNMP_INTERVAL_SEC=300
   ```

2. **Log Management**
   - Logs are written to `logs/` directory
   - Set up log rotation and archiving
   - Monitor disk space usage

3. **Job Monitoring**
   - Monitor job health via `/api/jobs`
   - Set up alerts for job failures
   - Configure appropriate intervals for your network size

## Success Indicators

When Part 3 is working correctly:

✅ Server starts with "Background jobs started successfully"
✅ API documentation accessible at `/api/docs`  
✅ Jobs show as running in `/api/jobs`
✅ Manual job triggers return actual data
✅ Log files created in `logs/` directory
✅ Settings include all monitoring configurations

## What's Next?

Your NMS backend is now **production-complete** with:
- **Real-time network monitoring**
- **Professional logging and documentation** 
- **Background job management**
- **Comprehensive API coverage**

Perfect for:
- **Enterprise network monitoring**
- **Frontend dashboard integration**
- **Mobile app backends**
- **Third-party system integration**

🎉 **Your NMS Backend is now ENTERPRISE-READY!** 🚀
