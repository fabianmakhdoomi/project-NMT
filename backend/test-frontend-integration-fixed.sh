#!/bin/bash

BASE_URL="http://localhost:4000"
API_URL="${BASE_URL}/api"

echo "🚀 Testing Frontend Integration Fixes..."
echo "Base URL: $BASE_URL"
echo "API URL: $API_URL"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper function for colored output
log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Test 1: Server Health Check
echo "1️⃣ Testing server health..."
health_response=$(curl -s "$API_URL/health" 2>/dev/null)
health_code=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/health" 2>/dev/null)

if [ "$health_code" = "200" ] && echo "$health_response" | grep -q '"success":true'; then
    log_success "Server is running and healthy"
else
    log_error "Server health check failed (HTTP $health_code)"
    echo "$health_response"
    exit 1
fi
echo ""

# Test 2: CORS Configuration
echo "2️⃣ Testing CORS configuration..."
cors_response=$(curl -s -I -X OPTIONS "$API_URL/nodes" \
    -H "Origin: http://localhost:3000" \
    -H "Access-Control-Request-Method: GET" \
    -H "Access-Control-Request-Headers: Authorization, Content-Type" 2>/dev/null)

if echo "$cors_response" | grep -q "Access-Control-Allow-Origin"; then
    log_success "CORS configured correctly for frontend"
    if echo "$cors_response" | grep -q "Access-Control-Allow-Headers.*Authorization"; then
        log_info "Authorization header allowed"
    else
        log_warning "Authorization header might not be properly configured"
    fi
else
    log_error "CORS not configured properly"
    echo "$cors_response"
fi
echo ""

# Test 3: Authentication Test (Login)
echo "3️⃣ Testing authentication..."
login_response=$(curl -s -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -H "Origin: http://localhost:3000" \
    -d '{
        "email": "admin@nms.local",
        "password": "admin123"
    }' 2>/dev/null)

# Check if login was successful
if echo "$login_response" | grep -q '"token"'; then
    log_success "Login successful"
    TOKEN=$(echo "$login_response" | grep -o '"token":"[^"]*"' | sed 's/"token":"//g' | sed 's/"//g')
    log_info "Token extracted: ${TOKEN:0:20}..."
    
    # Verify token format
    if echo "$login_response" | grep -q '"user"'; then
        log_success "User object present in login response"
        
        if echo "$login_response" | grep -q '"role":"admin"'; then
            log_success "Role correctly formatted (lowercase)"
        else
            log_warning "Role format might need checking"
        fi
    else
        log_warning "User object missing from login response"
    fi
else
    log_error "Login failed"
    echo "Response: $login_response"
    exit 1
fi
echo ""

# Test 4: Token Validation (Auth Test)
echo "4️⃣ Testing token validation..."
auth_test_response=$(curl -s -X GET "$API_URL/auth/me" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Origin: http://localhost:3000" 2>/dev/null)

auth_test_code=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/auth/me" \
    -H "Authorization: Bearer $TOKEN" 2>/dev/null)

if [ "$auth_test_code" = "200" ]; then
    log_success "Token validation working"
else
    log_error "Token validation failed (HTTP $auth_test_code)"
    echo "Response: $auth_test_response"
    exit 1
fi
echo ""

# Test 5: Nodes Endpoint with Authentication
echo "5️⃣ Testing nodes endpoint with authentication..."
nodes_response=$(curl -s -X GET "$API_URL/nodes" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Origin: http://localhost:3000" 2>/dev/null)

nodes_code=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/nodes" \
    -H "Authorization: Bearer $TOKEN" 2>/dev/null)

if [ "$nodes_code" = "200" ]; then
    log_success "Nodes endpoint accessible with token"
    
    # Check response format
    if echo "$nodes_response" | grep -q '"nodes"'; then
        log_success "Response has 'nodes' array property"
        
        if echo "$nodes_response" | grep -q '"status":"'; then
            log_success "Node status field present"
            
            # Check if status is lowercase
            if echo "$nodes_response" | grep -q '"status":"online"' || echo "$nodes_response" | grep -q '"status":"offline"'; then
                log_success "Node status in correct format (lowercase)"
            else
                log_warning "Node status format might need adjustment"
            fi
        fi
        
        if echo "$nodes_response" | grep -q '"snmpParams"'; then
            log_success "SNMP parameters structure present"
        fi
    else
        log_error "Response missing 'nodes' array - frontend will crash"
        echo "Actual response structure:"
        echo "$nodes_response" | head -n 10
    fi
else
    log_error "Nodes endpoint failed (HTTP $nodes_code)"
    if [ "$nodes_code" = "401" ]; then
        log_error "This is the 401 Unauthorized error the frontend is seeing!"
        echo "Response: $nodes_response"
    fi
    exit 1
fi
echo ""

# Test 6: Logs Endpoint with Authentication  
echo "6️⃣ Testing logs endpoint with authentication..."
logs_response=$(curl -s -X GET "$API_URL/logs?limit=5" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Origin: http://localhost:3000" 2>/dev/null)

logs_code=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/logs?limit=5" \
    -H "Authorization: Bearer $TOKEN" 2>/dev/null)

if [ "$logs_code" = "200" ]; then
    log_success "Logs endpoint accessible with token"
    
    # Check response format
    if echo "$logs_response" | grep -q '"logs"'; then
        log_success "Response has 'logs' array property"
        
        if echo "$logs_response" | grep -q '"ts"'; then
            log_success "Timestamp field correctly named 'ts'"
        fi
        
        if echo "$logs_response" | grep -q '"total"'; then
            log_success "Total count available for pagination"
        fi
    else
        log_error "Response missing 'logs' array - frontend will crash"
        echo "Actual response structure:"
        echo "$logs_response" | head -n 10
    fi
else
    log_error "Logs endpoint failed (HTTP $logs_code)"
    if [ "$logs_code" = "401" ]; then
        log_error "This is the 401 Unauthorized error the frontend is seeing!"
        echo "Response: $logs_response"
    fi
    exit 1
fi
echo ""

# Test 7: SNMP Settings Endpoint
echo "7️⃣ Testing SNMP settings endpoint..."
snmp_response=$(curl -s -X GET "$API_URL/settings/snmp" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Origin: http://localhost:3000" 2>/dev/null)

snmp_code=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/settings/snmp" \
    -H "Authorization: Bearer $TOKEN" 2>/dev/null)

if [ "$snmp_code" = "200" ]; then
    log_success "SNMP settings endpoint accessible"
    
    if echo "$snmp_response" | grep -q '"enabled"'; then
        log_success "SNMP settings have correct structure"
    else
        log_warning "SNMP settings structure might need adjustment"
    fi
else
    log_error "SNMP settings endpoint failed (HTTP $snmp_code)"
    if [ "$snmp_code" = "401" ]; then
        log_error "Authentication failed on SNMP settings!"
    fi
fi
echo ""

# Test 8: Invalid Token Test
echo "8️⃣ Testing invalid token handling..."
invalid_response=$(curl -s -X GET "$API_URL/nodes" \
    -H "Authorization: Bearer invalid-token" \
    -H "Origin: http://localhost:3000" 2>/dev/null)

invalid_code=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/nodes" \
    -H "Authorization: Bearer invalid-token" 2>/dev/null)

if [ "$invalid_code" = "403" ] || [ "$invalid_code" = "401" ]; then
    log_success "Invalid token properly rejected (HTTP $invalid_code)"
else
    log_error "Invalid token not properly handled (HTTP $invalid_code)"
fi
echo ""

# Test 9: Missing Token Test
echo "9️⃣ Testing missing token handling..."
no_token_response=$(curl -s -X GET "$API_URL/nodes" \
    -H "Origin: http://localhost:3000" 2>/dev/null)

no_token_code=$(curl -s -w "%{http_code}" -o /dev/null "$API_URL/nodes" 2>/dev/null)

if [ "$no_token_code" = "401" ]; then
    log_success "Missing token properly rejected (HTTP $no_token_code)"
else
    log_error "Missing token not properly handled (HTTP $no_token_code)"
fi
echo ""

# Summary
echo "🎯 Integration Test Summary:"
echo "================================"

if [ "$nodes_code" = "200" ] && [ "$logs_code" = "200" ] && [ "$auth_test_code" = "200" ]; then
    log_success "All critical endpoints working with authentication"
    log_success "Backend should now work properly with frontend"
    echo ""
    echo "Next steps for frontend:"
    echo "1. Use the updated api.ts file"
    echo "2. Ensure frontend calls api.init() on startup"
    echo "3. Check browser dev tools for token storage"
    echo "4. Verify API calls include Bearer token in headers"
else
    log_error "Critical authentication issues detected!"
    echo "Issues found:"
    [ "$auth_test_code" != "200" ] && echo "- Token validation failing"
    [ "$nodes_code" != "200" ] && echo "- Nodes endpoint authentication failing" 
    [ "$logs_code" != "200" ] && echo "- Logs endpoint authentication failing"
fi

echo ""
echo "🔍 Debug Information:"
echo "- API Base URL: $API_URL" 
echo "- Test Token: ${TOKEN:0:30}..."
echo "- Admin credentials: admin@nms.local / admin123"

if [ -f "../Client/.env.local" ]; then
    echo "- Frontend config file exists: ✅"
else
    echo "- Frontend config file missing: ❌"
fi

echo ""
echo "🎉 Integration testing complete!"