#!/bin/bash

BASE_URL="http://localhost:4000/api"

echo "🔐 Testing Settings API with Authentication..."
echo ""

# Step 1: Login to get token
echo "1️⃣ Logging in to get JWT token..."
login_response=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "email": "admin@nms.local",
        "password": "admin123"
    }')

if echo "$login_response" | grep -q '"token"'; then
    TOKEN=$(echo "$login_response" | grep -o '"token":"[^"]*"' | sed 's/"token":"//g' | sed 's/"//g')
    echo "✅ Login successful"
    echo "🔑 Token: ${TOKEN:0:30}..."
else
    echo "❌ Login failed"
    echo "$login_response"
    exit 1
fi
echo ""

# Step 2: Test GET settings
echo "2️⃣ Testing GET /api/settings..."
get_response=$(curl -s -X GET "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN")

echo "Response:"
echo "$get_response" | jq . 2>/dev/null || echo "$get_response"
echo ""

# Step 3: Test PUT settings  
echo "3️⃣ Testing PUT /api/settings..."
put_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "pingIntervalSec": 120,
        "retryCount": 5,
        "notificationEmail": "admin@example.com",
        "timeout": 8000
    }')

echo "Response:"
echo "$put_response" | jq . 2>/dev/null || echo "$put_response"
echo ""

# Step 4: Verify settings were updated
echo "4️⃣ Verifying settings were updated..."
verify_response=$(curl -s -X GET "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN")

echo "Updated settings:"
echo "$verify_response" | jq . 2>/dev/null || echo "$verify_response"
echo ""

echo "🎉 Settings API test complete!"