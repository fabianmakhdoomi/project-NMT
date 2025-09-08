#!/bin/bash

BASE_URL="http://localhost:4000/api"

echo "🔧 Debug: What is the backend actually returning?"
echo ""

# Step 1: Login to get token
echo "1️⃣ Getting JWT token..."
login_response=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "email": "admin@nms.local",
        "password": "admin123"
    }')

if echo "$login_response" | grep -q '"token"'; then
    TOKEN=$(echo "$login_response" | grep -o '"token":"[^"]*"' | sed 's/"token":"//g' | sed 's/"//g')
    echo "✅ Login successful"
else
    echo "❌ Login failed"
    exit 1
fi
echo ""

# Step 2: Check what's in the database
echo "2️⃣ Testing GET /api/settings (what frontend receives)..."
settings_response=$(curl -s -X GET "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Accept: application/json")

echo "Raw response:"
echo "$settings_response"
echo ""
echo "Formatted response:"
echo "$settings_response" | jq . 2>/dev/null || echo "Could not format JSON"
echo ""

# Step 3: Check specific endpoint too
echo "3️⃣ Testing GET /api/settings/ping (alternative endpoint)..."
ping_response=$(curl -s -X GET "$BASE_URL/settings/ping" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Accept: application/json")

echo "Ping settings response:"
echo "$ping_response" | jq . 2>/dev/null || echo "$ping_response"
echo ""

# Step 4: Check database values directly
echo "4️⃣ What should the values be?"
echo "According to your issue:"
echo "- ping_interval should be: 23"  
echo "- retry_count should be: 2"
echo "- notification_email should be: gupta.ayush0032@gmail.com"
echo ""

# Step 5: Check if values match
echo "5️⃣ Checking if API returns expected values..."
if echo "$settings_response" | grep -q '"pingIntervalSec":23'; then
    echo "✅ Ping interval matches database (23)"
elif echo "$settings_response" | grep -q '"pingIntervalSec"'; then
    actual_ping=$(echo "$settings_response" | grep -o '"pingIntervalSec":[0-9]*' | grep -o '[0-9]*')
    echo "❌ Ping interval mismatch. Expected: 23, Got: $actual_ping"
else
    echo "❌ No pingIntervalSec found in response"
fi

if echo "$settings_response" | grep -q '"retryCount":2'; then
    echo "✅ Retry count matches database (2)" 
elif echo "$settings_response" | grep -q '"retryCount"'; then
    actual_retry=$(echo "$settings_response" | grep -o '"retryCount":[0-9]*' | grep -o '[0-9]*')
    echo "❌ Retry count mismatch. Expected: 2, Got: $actual_retry"
else
    echo "❌ No retryCount found in response"
fi

if echo "$settings_response" | grep -q '"notificationEmail":"gupta.ayush0032@gmail.com"'; then
    echo "✅ Email matches database (gupta.ayush0032@gmail.com)"
elif echo "$settings_response" | grep -q '"notificationEmail"'; then
    actual_email=$(echo "$settings_response" | grep -o '"notificationEmail":"[^"]*"' | sed 's/"notificationEmail":"//g' | sed 's/"//g')
    echo "❌ Email mismatch. Expected: gupta.ayush0032@gmail.com, Got: $actual_email"
else
    echo "❌ No notificationEmail found in response"
fi

echo ""
echo "🎯 Summary:"
echo "If you see ❌ mismatches above, the backend isn't reading from database correctly"
echo "If you see ✅ matches above, the issue is in the frontend API handling"