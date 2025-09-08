#!/bin/bash

# Test script to verify latency chart functionality
BASE_URL="http://localhost:4000/api"
AUTH_TOKEN=""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔍 Testing Network Latency Chart Integration${NC}"
echo "================================================="

# Function to test latency metrics endpoint
test_latency_endpoint() {
    local nodeId=$1
    echo -e "${YELLOW}Testing latency metrics for node ${nodeId}${NC}"
    
    response=$(curl -s -w "HTTP_STATUS:%{http_code}" \
      -H "Authorization: Bearer $AUTH_TOKEN" \
      -H "Content-Type: application/json" \
      "$BASE_URL/metrics/${nodeId}/latency?limit=10")
    
    http_status=$(echo "$response" | grep -o "HTTP_STATUS:[0-9]*" | cut -d: -f2)
    body=$(echo "$response" | sed 's/HTTP_STATUS:[0-9]*$//')

    if [ "$http_status" = "200" ]; then
        echo -e "${GREEN}✅ Status: $http_status (Success)${NC}"
        echo "$body" | jq -r '.data | length as $count | "Returned \($count) latency data points"' 2>/dev/null || echo "Response: $body"
        
        # Check if data has the expected structure
        echo "$body" | jq -r '.data[0] | "Sample point: \(.timestamp) -> \(.latencyMs)ms"' 2>/dev/null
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
    echo -e "${GREEN}✅ Found $node_count nodes${NC}"
    
    if [ "$node_count" -gt 0 ]; then
        # Get first node ID
        first_node_id=$(echo "$nodes_response" | jq -r '.nodes[0].id')
        echo "Testing with node ID: $first_node_id"
        
        # Test 2: Test latency endpoint
        echo ""
        echo -e "${YELLOW}Step 2: Testing latency metrics endpoint${NC}"
        echo "--------------------------------------"
        if test_latency_endpoint "$first_node_id"; then
            echo ""
            echo -e "${GREEN}✅ Latency endpoint working correctly${NC}"
        else
            echo ""
            echo -e "${RED}❌ Latency endpoint failed${NC}"
        fi
    else
        echo -e "${YELLOW}⚠️ No nodes found - create some nodes first${NC}"
    fi
else
    echo -e "${RED}❌ Failed to get nodes${NC}"
fi

echo ""
echo -e "${YELLOW}Step 3: Testing combined latency metrics${NC}"
echo "----------------------------------------"

# Test combined endpoint logic (simulated)
echo "This would test the getCombinedLatencyMetrics function..."
echo "Frontend will combine data from all nodes automatically."

echo ""
echo -e "${GREEN}🧪 Manual Testing Checklist:${NC}"
echo "-----------------------------"
echo "1. ✅ Start backend server: npm run dev (in backend/)"
echo "2. ✅ Start frontend server: npm run dev (in Client/)"
echo "3. ✅ Navigate to: http://localhost:3000/dashboard"
echo "4. ✅ Check latency chart shows 'Loading...' initially"
echo "5. ✅ Wait 30-60 seconds for data to appear"
echo "6. ✅ Verify chart updates automatically"
echo "7. ✅ Check admin dashboard: http://localhost:3000/admin/dashboard"
echo "8. ✅ Verify admin chart updates every 30 seconds"

echo ""
echo -e "${BLUE}📊 Expected Behavior:${NC}"
echo "-------------------"
echo "• Initial state: Shows loading spinner and 'Waiting for latency data...'"
echo "• With data: Shows line chart with actual ping latency values"
echo "• Real-time: Updates every 60s (user) or 30s (admin)"
echo "• Multiple nodes: Combines data from all monitored nodes"
echo "• Empty state: Shows helpful message if no ping data available"

echo ""
echo -e "${BLUE}🔧 Troubleshooting:${NC}"
echo "----------------"
echo "• No data shown: Check if ping jobs are running in backend"
echo "• Chart not updating: Check browser console for API errors"
echo "• 404 errors: Verify backend metrics routes are properly configured"
echo "• Empty chart: Ensure nodes have latency data in logs table"
