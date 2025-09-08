#!/bin/bash

BASE_URL="http://localhost:4000/api"

echo "🔧 Testing Settings Loading from Database..."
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

# Step 2: Update some settings first
echo "2️⃣ Setting known values in database..."
update_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "pingIntervalSec": 99,
        "retryCount": 7,
        "notificationEmail": "test-load@example.com",
        "timeout": 9000
    }')

echo "Update response:"
echo "$update_response" | jq . 2>/dev/null || echo "$update_response"
echo ""

# Step 3: Verify the values are stored in database
echo "3️⃣ Verifying values are stored in database..."
get_response=$(curl -s -X GET "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN")

echo "GET response:"
echo "$get_response" | jq . 2>/dev/null || echo "$get_response"
echo ""

# Step 4: Check if the response contains our test values
echo "4️⃣ Checking for expected values..."
if echo "$get_response" | grep -q '"pingIntervalSec":99'; then
    echo "✅ Ping interval correctly loaded from DB: 99"
else
    echo "❌ Ping interval not found or incorrect"
fi

if echo "$get_response" | grep -q '"retryCount":7'; then
    echo "✅ Retry count correctly loaded from DB: 7"
else
    echo "❌ Retry count not found or incorrect"
fi

if echo "$get_response" | grep -q '"notificationEmail":"test-load@example.com"'; then
    echo "✅ Email correctly loaded from DB: test-load@example.com"
else
    echo "❌ Email not found or incorrect"
fi

if echo "$get_response" | grep -q '"timeout":9000'; then
    echo "✅ Timeout correctly loaded from DB: 9000"
else
    echo "❌ Timeout not found or incorrect"
fi

echo ""

# Step 5: Test SNMP settings too
echo "5️⃣ Testing SNMP settings loading..."
snmp_update_response=$(curl -s -X PUT "$BASE_URL/settings/snmp" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "enabled": true,
        "pollIntervalSec": 123
    }')

echo "SNMP update response:"
echo "$snmp_update_response" | jq . 2>/dev/null || echo "$snmp_update_response"
echo ""

snmp_get_response=$(curl -s -X GET "$BASE_URL/settings/snmp" \
    -H "Authorization: Bearer $TOKEN")

echo "SNMP GET response:"
echo "$snmp_get_response" | jq . 2>/dev/null || echo "$snmp_get_response"
echo ""

if echo "$snmp_get_response" | grep -q '"pollIntervalSec":123'; then
    echo "✅ SNMP poll interval correctly loaded: 123"
else
    echo "❌ SNMP poll interval not found or incorrect"
fi

echo ""
echo "🎉 Settings loading test complete!"
echo ""
echo "📋 Next steps:"
echo "1. If all values show ✅, the backend is storing and retrieving correctly"
echo "2. If frontend still shows defaults, check browser console for API errors"
echo "3. The frontend should now load these values: pingIntervalSec=99, retryCount=7, email=test-load@example.com"
echo "4. Try refreshing the frontend settings page to see if values persist"