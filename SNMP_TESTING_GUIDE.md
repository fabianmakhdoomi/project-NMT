# SNMP Charts Testing Guide

## 🚀 **Quick Start Instructions**

### **1. Start Both Servers**

**Backend Server:**
```bash
cd /d/Project\ NMS/backend
chmod +x start-backend.sh
./start-backend.sh
```

**Frontend Server (in new terminal):**
```bash
cd /d/Project\ NMS/Client
npm run dev
```

### **2. Basic Configuration**

1. **Navigate to:** `http://localhost:3000`
2. **Login** with admin credentials
3. **Enable SNMP Globally:**
   - Go to Admin Settings → SNMP Settings
   - Enable SNMP monitoring
   - Set polling interval (default: 300s)

4. **Configure SNMP on Nodes:**
   - Go to Nodes management
   - Edit a node → Enable SNMP
   - Add OIDs for CPU temp, CPU util, RAM util
   - Save configuration

### **3. Verify SNMP Charts**

**Expected Behavior:**
- **Initial State:** Charts show loading spinners
- **With Data:** 3 charts appear (CPU Temp, CPU Util, RAM Util)
- **Auto-Update:** Charts refresh every 5 minutes (or configured interval)

## 🧪 **Testing Scenarios**

### **Scenario 1: Fresh Installation**
```
✅ Step 1: Navigate to dashboard
✅ Step 2: See "Waiting for SNMP data..." message
✅ Step 3: Configure SNMP globally and on nodes
✅ Step 4: Wait for first data collection cycle
✅ Step 5: Charts populate with real data
```

### **Scenario 2: Existing Data**
```
✅ Step 1: Dashboard loads immediately with charts
✅ Step 2: Charts show historical data points
✅ Step 3: Charts update every polling interval
✅ Step 4: New data appears without refresh
```

### **Scenario 3: Error Handling**
```
✅ Step 1: Disable SNMP globally
✅ Step 2: Charts show helpful guidance message
✅ Step 3: Re-enable SNMP
✅ Step 4: Charts return to normal operation
```

## 🔍 **Browser Console Debugging**

Open browser console (F12) and look for:

**Success Messages:**
```
🔄 Fetching SNMP metrics for node 1...
✅ Transformed SNMP data: CPU Temp (15), CPU Util (15), RAM Util (15)
✅ Updated SNMP charts with 45 total data points
🔄 SNMP auto-refresh set to 300 seconds for node 1
```

**Warning Messages:**
```
⚠️ No SNMP data received or request failed
🔧 SNMP fetch skipped: global disabled or no SNMP node
```

**Error Messages:**
```
❌ Failed to fetch SNMP data: Error: HTTP 404: Not Found
❌ Failed to fetch SNMP metrics for node X: ...
```

## 🔧 **Troubleshooting Checklist**

### **Charts Show Loading Forever:**
- [ ] Backend server running on port 4000?
- [ ] SNMP enabled globally in admin settings?
- [ ] At least one node has SNMP enabled?
- [ ] SNMP jobs collecting data? (check database)
- [ ] Network connectivity between frontend and backend?

### **Charts Show "Waiting for SNMP Data":**
- [ ] SNMP polling interval configured (default: 300s)?
- [ ] Node SNMP configuration complete (OIDs set)?
- [ ] Target devices responding to SNMP queries?
- [ ] SNMP community strings correct?

### **Charts Not Updating:**
- [ ] Browser console showing API errors?
- [ ] SNMP jobs running in background?
- [ ] Database has recent SNMP metrics?
- [ ] Auto-refresh intervals working (check console logs)?

## 📊 **Database Verification**

**Check SNMP Data Exists:**
```sql
SELECT 
    n.name as node_name,
    n.snmp_enabled,
    COUNT(sm.id) as metric_count,
    MAX(sm.timestamp) as latest_data
FROM nodes n
LEFT JOIN snmp_metrics sm ON n.id = sm.node_id
GROUP BY n.id, n.name, n.snmp_enabled
ORDER BY latest_data DESC;
```

**Check Recent SNMP Metrics:**
```sql
SELECT 
    node_id,
    timestamp,
    cpu_temp,
    cpu_util,
    ram_util
FROM snmp_metrics
WHERE timestamp > DATE_SUB(NOW(), INTERVAL 1 HOUR)
ORDER BY timestamp DESC
LIMIT 20;
```

## 🎯 **Success Indicators**

**✅ SNMP Charts Working Correctly When:**
1. All 3 chart types display (Line, Area, Bar)
2. Charts show real device metrics (not mock data)
3. Data updates automatically every 5 minutes
4. Multiple nodes' data appears if multiple SNMP nodes exist
5. Charts handle missing data gracefully
6. Browser console shows successful API calls

**❌ Issues to Investigate When:**
1. Charts stuck on loading screen
2. Empty charts with configured SNMP nodes
3. Console errors about API failures
4. Charts not refreshing automatically
5. Wrong or missing data in charts

## 🔄 **End-to-End Test Flow**

1. **Start servers** → Backend (4000) + Frontend (3000)
2. **Login as admin** → Navigate to dashboard
3. **Initial state** → Should see SNMP charts loading or guidance
4. **Configure SNMP** → Global enable + Node configuration
5. **Wait for data** → 5 minutes for first collection cycle
6. **Verify charts** → 3 charts with real device metrics
7. **Test updates** → Wait for next polling cycle
8. **Check persistence** → Refresh page, data should remain

**Total Testing Time:** ~10-15 minutes (including data collection wait)
