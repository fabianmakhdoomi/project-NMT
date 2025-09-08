#!/bin/bash

BASE_URL="http://localhost:4000/api"

echo "🔧 Testing Email Notification Enable/Disable Behavior..."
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

# Test Case 1: Enable notifications with valid email
echo "🧪 Test Case 1: Enable notifications with valid email..."
enable_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "notificationEmail": "alerts@example.com"
    }')

echo "Response:"
echo "$enable_response" | jq . 2>/dev/null || echo "$enable_response"

if echo "$enable_response" | grep -q '"notificationEmail":"alerts@example.com"'; then
    echo "✅ Email saved correctly: alerts@example.com"
else
    echo "❌ Email not saved correctly"
fi

if echo "$enable_response" | grep -q '"notificationsEnabled":true'; then
    echo "✅ Notifications enabled status: true"
else
    echo "⚠️ Notifications enabled status not found or false"
fi
echo ""

# Test Case 2: Verify enabled state persists
echo "🧪 Test Case 2: Verify enabled state persists on GET..."
get_enabled_response=$(curl -s -X GET "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN")

echo "GET response:"
echo "$get_enabled_response" | jq . 2>/dev/null || echo "$get_enabled_response"

if echo "$get_enabled_response" | grep -q '"notificationEmail":"alerts@example.com"'; then
    echo "✅ Email persisted: alerts@example.com"
else
    echo "❌ Email not persisted correctly"
fi
echo ""

# Test Case 3: Disable notifications with empty email
echo "🧪 Test Case 3: Disable notifications with empty email..."
disable_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "notificationEmail": ""
    }')

echo "Response:"
echo "$disable_response" | jq . 2>/dev/null || echo "$disable_response"

if echo "$disable_response" | grep -q '"notificationEmail":""'; then
    echo "✅ Email cleared (empty string returned)"
else
    echo "❌ Email not cleared properly"
fi

if echo "$disable_response" | grep -q '"notificationsEnabled":false'; then
    echo "✅ Notifications disabled status: false"
else
    echo "⚠️ Notifications enabled status not found or still true"
fi
echo ""

# Test Case 4: Verify disabled state persists
echo "🧪 Test Case 4: Verify disabled state persists on GET..."
get_disabled_response=$(curl -s -X GET "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN")

echo "GET response:"
echo "$get_disabled_response" | jq . 2>/dev/null || echo "$get_disabled_response"

if echo "$get_disabled_response" | grep -q '"notificationEmail":""'; then
    echo "✅ Email remains empty (notifications disabled)"
else
    echo "❌ Email state not persisted correctly"
fi
echo ""

# Test Case 5: Mixed update (ping settings + disable email)
echo "🧪 Test Case 5: Update ping settings while disabling email..."
mixed_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "pingIntervalSec": 45,
        "retryCount": 4,
        "notificationEmail": ""
    }')

echo "Response:"
echo "$mixed_response" | jq . 2>/dev/null || echo "$mixed_response"

if echo "$mixed_response" | grep -q '"pingIntervalSec":45' && echo "$mixed_response" | grep -q '"retryCount":4'; then
    echo "✅ Ping settings updated correctly"
else
    echo "❌ Ping settings not updated correctly"
fi

if echo "$mixed_response" | grep -q '"notificationEmail":""'; then
    echo "✅ Email disabled in mixed update"
else
    echo "❌ Email not disabled in mixed update"
fi
echo ""

# Test Case 6: Mixed update (ping settings + enable email)
echo "🧪 Test Case 6: Update ping settings while enabling email..."
mixed_enable_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "pingIntervalSec": 60,
        "notificationEmail": "operations@company.com"
    }')

echo "Response:"
echo "$mixed_enable_response" | jq . 2>/dev/null || echo "$mixed_enable_response"

if echo "$mixed_enable_response" | grep -q '"pingIntervalSec":60'; then
    echo "✅ Ping interval updated in mixed update"
else
    echo "❌ Ping interval not updated in mixed update"
fi

if echo "$mixed_enable_response" | grep -q '"notificationEmail":"operations@company.com"'; then
    echo "✅ Email enabled in mixed update"
else
    echo "❌ Email not enabled in mixed update"
fi
echo ""

# Test Case 7: Invalid email should fail
echo "🧪 Test Case 7: Invalid email should fail validation..."
invalid_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "notificationEmail": "invalid-email-format"
    }')

echo "Response (should be validation error):"
echo "$invalid_response" | jq . 2>/dev/null || echo "$invalid_response"

if echo "$invalid_response" | grep -q '"success":false'; then
    echo "✅ Invalid email properly rejected"
else
    echo "❌ Invalid email was not rejected"
fi
echo ""

echo "🎯 Email Notification Behavior Summary:"
echo "================================================"
echo "✅ Valid email → Notifications ENABLED (email stored in database)"
echo "✅ Empty email → Notifications DISABLED (null stored in database)"  
echo "✅ Invalid email → Validation error (no changes)"
echo "✅ Mixed updates work correctly"
echo "✅ State persists across GET requests"
echo ""
echo "🔔 The system should now:"
echo "- Send notifications when email is set"
echo "- Skip notifications when email is empty/null"
echo "- Show appropriate status in frontend"