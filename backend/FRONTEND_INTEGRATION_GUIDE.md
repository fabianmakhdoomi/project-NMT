# 🔗 Frontend Integration Guide

## Backend Preparation Complete ✅

Your NMS backend is now fully prepared for frontend integration with the following fixes and enhancements:

## 🔧 **Issues Fixed**

### 1. ✅ Swagger UI 301 Redirect Fixed
- **Issue**: `/api/docs` was returning 301 redirect
- **Fix**: Reconfigured Swagger UI middleware to serve directly
- **Result**: `http://localhost:4000/api/docs` now works immediately

### 2. ✅ CORS Configuration Enhanced  
- **Added**: `http://localhost:3000` to allowed origins
- **Enhanced**: Full CORS headers including preflight support
- **Added**: Credentials support for authentication cookies
- **Headers**: All necessary headers for frontend communication

### 3. ✅ Environment Variables Confirmed
- **PORT**: 4000 (backend runs on separate port from frontend)
- **CORS**: Configured for `http://localhost:3000`
- **Database**: Properly configured for your setup
- **JWT**: Secure token configuration

### 4. ✅ Response Format Transformation
- **Added**: Response transformer middleware
- **Converts**: Backend responses to match frontend expectations
- **Handles**: Status casing, field mapping, and structure changes

## 🌐 **API Response Transformations**

### Authentication Responses
**Backend Format**:
```json
{
  "success": true,
  "data": {
    "token": "eyJ...",
    "user": {
      "id": 1,
      "role": "ADMIN"
    }
  }
}
```

**Frontend Format** (Transformed):
```json
{
  "token": "eyJ...",
  "user": {
    "id": "1",
    "role": "admin"
  }
}
```

### Node Responses
**Backend Format**:
```json
{
  "success": true,
  "data": [{
    "id": 1,
    "status": "ONLINE",
    "snmpEnabled": true,
    "community": "public"
  }]
}
```

**Frontend Format** (Transformed):
```json
{
  "nodes": [{
    "id": 1,
    "status": "online",
    "snmpEnabled": true,
    "snmpParams": {
      "community": "public"
    }
  }]
}
```

### Log Responses
**Backend Format**:
```json
{
  "success": true,
  "data": [{
    "timestamp": "2025-01-01T10:00:00.000Z",
    "status": "ONLINE",
    "latencyMs": 25.5
  }]
}
```

**Frontend Format** (Transformed):
```json
{
  "logs": [{
    "ts": "2025-01-01T10:00:00.000Z",
    "status": "online",
    "latencyMs": 25.5
  }],
  "total": 150
}
```

## 🚀 **New Frontend-Compatible Endpoints**

### SNMP Management
```http
PUT /api/nodes/:id/snmp
GET /api/settings/snmp
PUT /api/settings/snmp
```

### Enhanced Node Management
```http
GET /api/nodes          # Returns { nodes: [...] }
POST /api/nodes         # Accepts frontend format
PUT /api/nodes/:id      # Standard updates
PUT /api/nodes/:id/snmp # SNMP-specific updates
```

### Settings Management
```http
GET /api/settings       # Key-value pairs
GET /api/settings/app   # Structured format
GET /api/settings/snmp  # SNMP-specific settings
PUT /api/settings/snmp  # Update SNMP settings
```

## 🔗 **Frontend Integration Steps**

### 1. Update Frontend Environment
Create or update `client/.env.local`:
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api
NEXT_PUBLIC_USE_MOCK=false
```

### 2. Start Both Services
```bash
# Terminal 1 - Backend
cd "D:\Project NMS\backend"
npm run dev
# Server runs on http://localhost:4000

# Terminal 2 - Frontend  
cd "D:\Project NMS\client"
npm run dev
# Frontend runs on http://localhost:3000
```

### 3. Test Connection
Visit `http://localhost:3000` and:
- ✅ Login should work with real backend
- ✅ Node management should function
- ✅ Monitoring data should appear
- ✅ No CORS errors in browser console

## 📋 **Frontend API Usage Examples**

### Authentication
```typescript
// Frontend api.ts will work with real backend
const loginResult = await api.login(email, password);
// Returns: { token: "...", user: { id: "1", role: "admin" } }
```

### Node Management
```typescript
// Get nodes
const nodesResult = await api.getNodes();
// Returns: { nodes: [...] }

// Create node
const newNode = await api.createNode({
  name: "Router-01",
  ip: "192.168.1.1", 
  description: "Main router",
  snmpEnabled: true,
  snmpParams: {
    community: "public",
    version: "2c"
  }
});
// Returns: { node: {...} }
```

### SNMP Management
```typescript
// Update SNMP settings for a node
const snmpResult = await api.updateNodeSnmp(nodeId, {
  snmpEnabled: true,
  snmpParams: {
    community: "private",
    version: "2c",
    cpuTempOid: "1.3.6.1.4.1.9.2.1.56.0"
  }
});

// Get SNMP metrics
const metricsResult = await api.getSnmpMetrics(nodeId);
// Returns: { nodeId: 1, cpuTempSeries: [...], cpuUtilSeries: [...] }
```

## 🧪 **Testing Integration**

Run the integration test:
```bash
cd "D:\Project NMS\backend"
chmod +x test-frontend-integration.sh
./test-frontend-integration.sh
```

Expected results:
- ✅ CORS preflight working
- ✅ Swagger UI accessible
- ✅ Authentication response format correct
- ✅ Node responses transformed
- ✅ SNMP endpoints working
- ✅ Log responses compatible

## ⚠️ **Common Integration Issues & Solutions**

### Issue: CORS Errors in Browser
**Solution**: Ensure backend is running and CORS is configured
```bash
# Check if backend is running
curl http://localhost:4000/api/health

# Check CORS headers
curl -I -X OPTIONS http://localhost:4000/api/nodes \
  -H "Origin: http://localhost:3000"
```

### Issue: Authentication Not Working
**Solution**: Check token format and response structure
```bash
# Test login response format
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@nms.local","password":"admin123"}'
```

### Issue: Node Data Not Loading
**Solution**: Verify response transformation
```bash
# Check nodes response format
curl http://localhost:4000/api/nodes \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Issue: SNMP Features Not Working
**Solution**: Check SNMP endpoints availability
```bash
# Test SNMP settings endpoint
curl http://localhost:4000/api/settings/snmp \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 🎯 **Frontend Development Tips**

### 1. Disable Mock Data
In `client/lib/api.ts`, set:
```typescript
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true" || false
```

### 2. Handle Real API Responses
The frontend API client now expects:
- Authentication: `{ token, user }`
- Nodes: `{ nodes: [...] }`
- Logs: `{ logs: [...], total: number }`
- SNMP: `{ nodeId, cpuTempSeries, cpuUtilSeries, ramUtilSeries }`

### 3. Error Handling
Backend returns consistent error format:
```json
{
  "success": false,
  "message": "Error description",
  "errors": [...]  // For validation errors
}
```

### 4. Authentication Flow
1. Call `api.login(email, password)`
2. Store `token` in frontend state/localStorage
3. Include `Authorization: Bearer ${token}` in all requests
4. Handle 401/403 responses by redirecting to login

## 🎉 **Integration Complete!**

Your backend is now fully prepared for frontend integration:

✅ **CORS configured** for `http://localhost:3000`
✅ **Response formats** match frontend expectations  
✅ **API endpoints** compatible with existing frontend code
✅ **Authentication flow** works seamlessly
✅ **SNMP management** fully functional
✅ **Error handling** consistent and clear

## 📞 **Next Steps**

1. **Start both services** (backend on :4000, frontend on :3000)
2. **Update frontend environment** variables
3. **Disable mock data** in frontend
4. **Test core functionality**: login, nodes, monitoring
5. **Deploy when ready** for production use

Your NMS system is now ready for real-world network monitoring! 🚀

---

## **🌟 Backend Integration: COMPLETE!**
**Frontend can now connect and use all backend features seamlessly!** ✨
