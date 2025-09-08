#!/bin/bash

# Enhanced test script with authentication support
BASE_URL="http://localhost:4000/api"
AUTH_TOKEN=""
ADMIN_EMAIL="admin@example.com"  # Update this with your admin email
ADMIN_PASSWORD=""                 # Will prompt for password

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔍 Enhanced SNMP Charts Testing${NC}"
echo "=================================="

# Function to check if backend is running
check_backend() {
    echo -e "${YELLOW}Checking backend server...${NC}"
    if curl -s --max-time 5 "$BASE_URL/health" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend server is running${NC}"
        return 0
    else
        echo -e "${RED}❌ Backend server is not responding${NC}"
        echo -e "${CYAN}💡 Please start backend server first:${NC}"
        echo "   cd /d/Project\\ NMS/backend"
        echo "   npm run dev"
        return 1
    fi
}

# Function to login and get auth token
get_auth_token() {
    echo -e "${YELLOW}Getting authentication token...${NC}"
    
    if [ -z "$ADMIN_PASSWORD" ]; then
        echo -n "Enter admin password: "
        read -s ADMIN_PASSWORD
        echo ""
    fi
    
    login_response=$(curl -s -X POST "$BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")
    
    if echo "$login_response" | jq -e '.token' > /dev/null 2>&1; then
        AUTH_TOKEN=$(echo "$login_response" | jq -r '.token')
        echo -e "${GREEN}✅ Authentication successful${NC}"
        return 0
    else
        echo -e "${RED}❌ Authentication failed${NC}"
        echo "Response: $login_response"
        echo -e "${CYAN}💡 Please check your admin credentials${NC}"
        return 1
    fi
}

# Function to test API endpoint with auth
test_endpoint() {
    local endpoint=$1
    local description=$2
    
    echo -e "${YELLOW}Testing: $description${NC}"
    
    response=$(curl -s -w "HTTP_STATUS:%{http_code}" \
        -H "Authorization: Bearer $AUTH_TOKEN" \
        -H "Content-Type: application/json" \
        "$BASE_URL$endpoint")
    
    http_status=$(echo "$response" | grep -o "HTTP_STATUS:[0-9]*" | cut -d: -f2)
    body=$(echo "$response" | sed 's/HTTP_STATUS:[0-9]*$//')

    if [ "$http_status" = "200" ]; then
        echo -e "${GREEN}✅ Status: $http_status (Success)${NC}"
        return 0
    else
        echo -e "${RED}❌ Status: $http_status (Failed)${NC}"
        echo "Response: $body"
        return 1
    fi
}

# Function to test SNMP metrics for a specific node
test_snmp_metrics() {
    local nodeId=$1
    echo -e "${YELLOW}Testing SNMP metrics for node $nodeId${NC}"
    
    response=$(curl -s -w "HTTP_STATUS:%{http_code}" \
        -H "Authorization: Bearer $AUTH_TOKEN" \
        -H "Content-Type: application/json" \
        "$BASE_URL/metrics/$nodeId/snmp?limit=5")
    
    http_status=$(echo "$response" | grep -o "HTTP_STATUS:[0-9]*" | cut -d: -f2)
    body=$(echo "$response" | sed 's/HTTP_STATUS:[0-9]*$//')

    if [ "$http_status" = "200" ]; then
        echo -e "${GREEN}✅ SNMP endpoint working${NC}"
        
        # Parse and display sample data
        if echo "$body" | jq -e '.data' > /dev/null 2>&1; then
            data_count=$(echo "$body" | jq -r '.data | length')
            echo "   📊 Returned $data_count SNMP data points"
            
            if [ "$data_count" -gt 0 ]; then
                echo "$body" | jq -r '.data[0] | "   📈 Sample: \(.timestamp) -> CPU: \(.cpuTemp // "N/A")°C, \(.cpuUtil // "N/A")%, RAM: \(.ramUtil // "N/A")%"'
            fi
        fi
        return 0
    else
        echo -e "${RED}❌ SNMP endpoint failed (Status: $http_status)${NC}"
        echo "$body"
        return 1
    fi
}

# Main testing flow
main() {
    # Step 1: Check backend
    if ! check_backend; then
        exit 1
    fi
    
    echo ""
    # Step 2: Get authentication
    if ! get_auth_token; then
        exit 1
    fi
    
    echo ""
    # Step 3: Test basic endpoints
    echo -e "${YELLOW}Step 1: Testing basic API endpoints${NC}"
    echo "-----------------------------------"
    
    if test_endpoint "/nodes" "Get all nodes"; then
        # Get node information
        nodes_response=$(curl -s -H "Authorization: Bearer $AUTH_TOKEN" "$BASE_URL/nodes")
        if echo "$nodes_response" | jq -e '.nodes' > /dev/null 2>&1; then
            node_count=$(echo "$nodes_response" | jq -r '.nodes | length')
            snmp_node_count=$(echo "$nodes_response" | jq -r '.nodes | map(select(.snmpEnabled == true)) | length')
            echo "   📊 Found $node_count total nodes, $snmp_node_count with SNMP enabled"
            
            if [ "$snmp_node_count" -gt 0 ]; then
                first_snmp_node_id=$(echo "$nodes_response" | jq -r '.nodes | map(select(.snmpEnabled == true)) | .[0].id')
                echo "   🎯 Testing with SNMP node ID: $first_snmp_node_id"
                
                echo ""
                echo -e "${YELLOW}Step 2: Testing SNMP metrics endpoint${NC}"
                echo "------------------------------------"
                test_snmp_metrics "$first_snmp_node_id"
            else
                echo -e "${YELLOW}   ⚠️  No SNMP-enabled nodes found${NC}"
                echo "   💡 Enable SNMP on nodes in the admin interface"
            fi
        fi
    fi
    
    echo ""
    # Step 4: Test SNMP settings
    echo -e "${YELLOW}Step 3: Testing SNMP global settings${NC}"
    echo "------------------------------------"
    
    if test_endpoint "/settings/snmp" "SNMP global settings"; then
        settings_response=$(curl -s -H "Authorization: Bearer $AUTH_TOKEN" "$BASE_URL/settings/snmp")
        if echo "$settings_response" | jq -e '.enabled' > /dev/null 2>&1; then
            enabled=$(echo "$settings_response" | jq -r '.enabled')
            interval=$(echo "$settings_response" | jq -r '.pollIntervalSec')
            echo "   📊 SNMP globally enabled: $enabled, polling interval: ${interval}s"
        fi
    fi
    
    echo ""
    echo -e "${GREEN}🎯 Testing Complete!${NC}"
    echo "=================="
    
    # Manual testing guidance
    echo ""
    echo -e "${CYAN}📝 Next Steps for Manual Testing:${NC}"
    echo "1. 🌐 Navigate to: http://localhost:3000"
    echo "2. 🔑 Login with admin credentials"
    echo "3. ⚙️  Enable SNMP globally: Admin Settings > SNMP Settings"
    echo "4. 🖥️  Configure nodes: Nodes > Edit > Enable SNMP + Add OIDs"
    echo "5. 📊 Check dashboard: http://localhost:3000/dashboard"
    echo "6. ⏱️  Wait for SNMP data collection (default: 5 minutes)"
    
    echo ""
    echo -e "${BLUE}🔍 Database Verification:${NC}"
    echo "SELECT node_id, timestamp, cpu_temp, cpu_util, ram_util"
    echo "FROM snmp_metrics ORDER BY timestamp DESC LIMIT 5;"
}

# Run main function
main
