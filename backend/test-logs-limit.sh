#!/bin/bash

# Test script to verify logs API parameter validation
BASE_URL="http://localhost:4000/api"
AUTH_TOKEN=""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🧪 Testing Logs API Parameter Validation${NC}"
echo "=============================================="

# Test 1: Valid limit (within range)
echo -e "${YELLOW}Test 1: Valid limit (50)${NC}"
echo "------------------------"
response1=$(curl -s -w "HTTP_STATUS:%{http_code}" \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  "$BASE_URL/logs?limit=50")
http_status1=$(echo "$response1" | grep -o "HTTP_STATUS:[0-9]*" | cut -d: -f2)
body1=$(echo "$response1" | sed 's/HTTP_STATUS:[0-9]*$//')

if [ "$http_status1" = "200" ]; then
    echo -e "${GREEN}✅ Status: $http_status1 (Success)${NC}"
    echo "$body1" | jq -r '.logs | length as $count | "Returned \($count) logs"' 2>/dev/null || echo "Response: $body1"
else
    echo -e "${RED}❌ Status: $http_status1 (Failed)${NC}"
    echo "Response: $body1"
fi
echo ""

# Test 2: Limit at maximum (100)
echo -e "${YELLOW}Test 2: Limit at maximum (100)${NC}"
echo "-------------------------------"
response2=$(curl -s -w "HTTP_STATUS:%{http_code}" \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  "$BASE_URL/logs?limit=100")
http_status2=$(echo "$response2" | grep -o "HTTP_STATUS:[0-9]*" | cut -d: -f2)
body2=$(echo "$response2" | sed 's/HTTP_STATUS:[0-9]*$//')

if [ "$http_status2" = "200" ]; then
    echo -e "${GREEN}✅ Status: $http_status2 (Success)${NC}"
    echo "$body2" | jq -r '.logs | length as $count | "Returned \($count) logs"' 2>/dev/null || echo "Response: $body2"
else
    echo -e "${RED}❌ Status: $http_status2 (Failed)${NC}"
    echo "Response: $body2"
fi
echo ""

# Test 3: Invalid limit (exceeds maximum)
echo -e "${YELLOW}Test 3: Invalid limit (200) - Should fail${NC}"
echo "--------------------------------------------"
response3=$(curl -s -w "HTTP_STATUS:%{http_code}" \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  "$BASE_URL/logs?limit=200")
http_status3=$(echo "$response3" | grep -o "HTTP_STATUS:[0-9]*" | cut -d: -f2)
body3=$(echo "$response3" | sed 's/HTTP_STATUS:[0-9]*$//')

if [ "$http_status3" = "400" ]; then
    echo -e "${GREEN}✅ Status: $http_status3 (Expected error)${NC}"
    echo "Error message: $body3"
else
    echo -e "${RED}❌ Status: $http_status3 (Unexpected)${NC}"
    echo "Response: $body3"
fi
echo ""

# Test 4: No limit (should use default)
echo -e "${YELLOW}Test 4: No limit parameter (should use default)${NC}"
echo "-----------------------------------------------"
response4=$(curl -s -w "HTTP_STATUS:%{http_code}" \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  "$BASE_URL/logs")
http_status4=$(echo "$response4" | grep -o "HTTP_STATUS:[0-9]*" | cut -d: -f2)
body4=$(echo "$response4" | sed 's/HTTP_STATUS:[0-9]*$//')

if [ "$http_status4" = "200" ]; then
    echo -e "${GREEN}✅ Status: $http_status4 (Success)${NC}"
    echo "$body4" | jq -r '.logs | length as $count | "Returned \($count) logs"' 2>/dev/null || echo "Response: $body4"
else
    echo -e "${RED}❌ Status: $http_status4 (Failed)${NC}"
    echo "Response: $body4"
fi
echo ""

echo -e "${GREEN}🎯 Summary${NC}"
echo "-------"
echo "• Valid limits (1-100) should return 200 OK"
echo "• Invalid limits (>100 or <1) should return 400 Bad Request"
echo "• No limit parameter should use backend default"
echo ""
echo -e "${BLUE}💡 Note:${NC} Frontend now validates limits client-side"
echo "  - Admin Dashboard: limit=100 (max allowed)"
echo "  - User Dashboard: limit=100 (max allowed)"
echo "  - API client clamps invalid values to 1-100 range"
