#!/bin/bash

BASE_URL="http://localhost:4000/api"

echo "🔐 Testing Settings API with Partial Updates..."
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

# Step 2: Test GET settings (initial state)
echo "2️⃣ Testing GET /api/settings (initial state)..."
get_response=$(curl -s -X GET "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN")

echo "Response:"
echo "$get_response" | jq . 2>/dev/null || echo "$get_response"
echo ""

# Step 3: Test partial update - ONLY ping settings (no email)
echo "3️⃣ Testing PUT /api/settings (ping fields only - no email)..."
put_ping_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "pingIntervalSec": 90,
        "retryCount": 4,
        "timeout": 6000
    }')

echo "Response:"
echo "$put_ping_response" | jq . 2>/dev/null || echo "$put_ping_response"
echo ""

# Step 4: Verify ping settings were updated
echo "4️⃣ Verifying ping settings were updated..."
verify_ping_response=$(curl -s -X GET "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN")

echo "Updated settings:"
echo "$verify_ping_response" | jq . 2>/dev/null || echo "$verify_ping_response"
echo ""

# Step 5: Test partial update - ONLY email (no ping fields)
echo "5️⃣ Testing PUT /api/settings (email only - no ping fields)..."
put_email_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "notificationEmail": "test@example.com"
    }')

echo "Response:"
echo "$put_email_response" | jq . 2>/dev/null || echo "$put_email_response"
echo ""

# Step 6: Verify email was updated but ping settings unchanged
echo "6️⃣ Verifying email updated but ping settings preserved..."
verify_email_response=$(curl -s -X GET "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN")

echo "Final settings:"
echo "$verify_email_response" | jq . 2>/dev/null || echo "$verify_email_response"
echo ""

# Step 7: Test invalid email validation
echo "7️⃣ Testing invalid email validation..."
invalid_email_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "notificationEmail": "invalid-email"
    }')

echo "Response (should be validation error):"
echo "$invalid_email_response" | jq . 2>/dev/null || echo "$invalid_email_response"
echo ""

echo "🎉 Partial update testing complete!"