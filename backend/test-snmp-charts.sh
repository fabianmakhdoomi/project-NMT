#!/bin/bash

# Test script to verify SNMP charts functionality
BASE_URL="http://localhost:4000/api"
AUTH_TOKEN=""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔍 Testing SNMP Charts Integration${NC}"
echo "=================================="

# Function to test SNMP metrics endpoint
test_snmp_endpoint() {
    local nodeId=$1
    echo -e "${YELLOW}Testing SNMP metrics for node ${nodeId}${NC}"
    
    response=$(curl -s -w "HTTP_STATUS:%{http_code}" \
      -H "Authorization: Bearer $AUTH_TOKEN" \
      -H "Content-Type: application/json" \
      "$BASE_URL/metrics/${nodeId}/snmp?limit=10")
    
    http_status=$(echo "$response" | grep -o "HTTP_STATUS:[0-9]*" | cut -d: -f2)
    body=$(echo "$response" | sed 's/HTTP_STATUS:[0-9]*$//')

    if [ "$http_status" = "200" ]; then
        echo -e "${GREEN}✅ Status: $http_status (Success)${NC}"
        echo "$body" | jq -r '.data | length as $count | "Returned \($count) SNMP data points"' 2>/dev/null || echo "Response: $body"
        
        # Check if data has the expected structure
        echo "$body" | jq -r '.data[0] | "Sample point: \(.timestamp) -> CPU: \(.cpuTemp // "N/A")°C, \(.cpuUtil // "N/A")%, RAM: \(.ramUtil // "N/A")%"' 2>/dev/null
        return 0
    else
        echo -e "${RED}❌ Status: $http_status (Failed)${NC}"
        echo "Response: $body"
        return 1
    fi
}

# Test 1: Get all nodes first
echo -e "${YELLOW}Step 1: Getting all nodes${NC}"
echo "------------------------"
nodes_response=$(curl -s \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  "$BASE_URL/nodes")

if echo "$nodes_response" | jq -e '.nodes' > /dev/null 2>&1; then
    node_count=$(echo "$nodes_response" | jq -r '.nodes | length')
    snmp_node_count=$(echo "$nodes_response" | jq -r '.nodes | map(select(.snmpEnabled == true)) | length')
    echo -e "${GREEN}✅ Found $node_count total nodes, $snmp_node_count with SNMP enabled${NC}"
    
    if [ "$snmp_node_count" -gt 0 ]; then
        # Get first SNMP-enabled node ID
        first_snmp_node_id=$(echo "$nodes_response" | jq -r '.nodes | map(select(.snmpEnabled == true)) | .[0].id')
        echo "Testing with SNMP node ID: $first_snmp_node_id"
        
        # Test 2: Test SNMP endpoint
        echo ""
        echo -e "${YELLOW}Step 2: Testing SNMP metrics endpoint${NC}"
        echo "------------------------------------"
        if test_snmp_endpoint "$first_snmp_node_id"; then
            echo ""
            echo -e "${GREEN}✅ SNMP endpoint working correctly${NC}"
        else
            echo ""
            echo -e "${RED}❌ SNMP endpoint failed${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️ No SNMP-enabled nodes found - enable SNMP on some nodes first${NC}"
    fi
else
    echo -e "${RED}❌ Failed to get nodes${NC}"
fi

echo ""
echo -e "${YELLOW}Step 3: Testing SNMP global settings${NC}"
echo "------------------------------------"

settings_response=$(curl -s \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  "$BASE_URL/settings/snmp")

if echo "$settings_response" | jq -e '.enabled' > /dev/null 2>&1; then
    enabled=$(echo "$settings_response" | jq -r '.enabled')
    interval=$(echo "$settings_response" | jq -r '.pollIntervalSec')
    echo -e "${GREEN}✅ SNMP globally enabled: $enabled, polling interval: ${interval}s${NC}"
else
    echo -e "${RED}❌ Failed to get SNMP settings${NC}"
fi

echo ""
echo -e "${GREEN}🧪 Manual Testing Checklist:${NC}"
echo "-----------------------------"
echo "1. ✅ Start backend server: npm run dev (in backend/)"
echo "2. ✅ Start frontend server: npm run dev (in Client/)"
echo "3. ✅ Enable SNMP globally: Settings > Admin Settings"
echo "4. ✅ Configure SNMP on nodes: Nodes > Edit > Enable SNMP"
echo "5. ✅ Navigate to: http://localhost:3000/dashboard"
echo "6. ✅ Check SNMP charts show 'Loading...' initially"
echo "7. ✅ Wait for SNMP jobs to collect data (check polling interval)"
echo "8. ✅ Verify charts update automatically"
echo "9. ✅ Check admin dashboard: http://localhost:3000/admin/dashboard"

echo ""
echo -e "${BLUE}📊 Expected SNMP Chart Behavior:${NC}"
echo "------------------------------"
echo "• Initial state: Shows loading spinner and 'Waiting for SNMP data...'"
echo "• With data: Shows 3 charts (CPU Temp, CPU Util, RAM Util)"
echo "• Real-time: Updates based on SNMP polling interval (default: 300s)"
echo "• Multiple nodes: Can combine data from all SNMP-enabled nodes"
echo "• Empty state: Shows helpful message if no SNMP data available"
echo "• Error handling: Maintains last known data during API failures"

echo ""
echo -e "${BLUE}🔧 Troubleshooting:${NC}"
echo "----------------"
echo "• No charts shown: Check if SNMP is enabled globally and on nodes"
echo "• Charts not updating: Check browser console for API errors"
echo "• 404/400 errors: Verify SNMP jobs are running and collecting data"
echo "• Empty charts: Ensure nodes have SNMP metrics in snmp_metrics table"
echo "• Wrong data format: Check SNMP OIDs are properly configured on nodes"

echo ""
echo -e "${BLUE}🔍 Database Check:${NC}"
echo "----------------"
echo "SELECT node_id, timestamp, cpu_temp, cpu_util, ram_util"
echo "FROM snmp_metrics"
echo "ORDER BY timestamp DESC"
echo "LIMIT 10;"
