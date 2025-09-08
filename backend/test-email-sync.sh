#!/bin/bash

# Test script to verify email notification synchronization
BASE_URL="http://localhost:4000/api"
AUTH_TOKEN=""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔧 Testing Email Notification Synchronization${NC}"
echo "=============================================="

# Function to get settings and display relevant fields
get_and_display_settings() {
    echo -e "${BLUE}📊 Current Settings:${NC}"
    response=$(curl -s -H "Authorization: Bearer $AUTH_TOKEN" -H "Content-Type: application/json" "$BASE_URL/settings")
    
    if [ $? -eq 0 ]; then
        echo "$response" | jq -r '
            if .data then
                "  Notification Email: " + (.data.notificationEmail // "null") +
                "\n  Email Notifications: " + (.data.emailNotifications // false | tostring) +
                "\n  Notifications Enabled: " + (.data.notificationsEnabled // false | tostring)
            else
                "  Raw response: " + tostring
            end
        '
    else
        echo -e "${RED}❌ Failed to fetch settings${NC}"
    fi
    echo ""
}

# Test 1: Set a valid email address
echo -e "${YELLOW}Test 1: Setting valid email address${NC}"
echo "-------------------------------------"
curl -s -X PUT \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notificationEmail": "admin@example.com"}' \
  "$BASE_URL/settings" | jq '.'

get_and_display_settings

# Test 2: Clear the email address
echo -e "${YELLOW}Test 2: Clearing email address${NC}"
echo "--------------------------------"
curl -s -X PUT \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notificationEmail": ""}' \
  "$BASE_URL/settings" | jq '.'

get_and_display_settings

# Test 3: Set another valid email
echo -e "${YELLOW}Test 3: Setting different valid email${NC}"
echo "------------------------------------"
curl -s -X PUT \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notificationEmail": "alerts@company.com"}' \
  "$BASE_URL/settings" | jq '.'

get_and_display_settings

# Test 4: Clear again
echo -e "${YELLOW}Test 4: Clearing email again${NC}"
echo "-----------------------------"
curl -s -X PUT \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notificationEmail": ""}' \
  "$BASE_URL/settings" | jq '.'

get_and_display_settings

echo -e "${GREEN}✅ Email synchronization tests completed!${NC}"
echo -e "${BLUE}💡 Expected behavior:${NC}"
echo "  - When email is set to valid address: emailNotifications = true"
echo "  - When email is cleared/empty: emailNotifications = false"
echo "  - Both backend and frontend should stay in sync"
echo ""
echo -e "${BLUE}🔍 Check the database directly:${NC}"
echo "  SELECT key, value FROM settings WHERE key IN ('notification_email', 'email_notifications');"
