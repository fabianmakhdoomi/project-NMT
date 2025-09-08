#!/bin/bash

BASE_URL="http://localhost:4000/api"

echo "🔧 Debugging Settings API - Testing Various Scenarios..."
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

# Test Case 1: Only ping interval (minimal update)
echo "🧪 Test Case 1: Update ONLY pingIntervalSec..."
test1_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"pingIntervalSec": 75}')

echo "Response:"
echo "$test1_response" | jq . 2>/dev/null || echo "$test1_response"
echo ""

# Test Case 2: Ping interval + retry count (no email)
echo "🧪 Test Case 2: Update pingIntervalSec + retryCount (no email)..."
test2_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"pingIntervalSec": 90, "retryCount": 4}')

echo "Response:"
echo "$test2_response" | jq . 2>/dev/null || echo "$test2_response"
echo ""

# Test Case 3: All ping fields except email
echo "🧪 Test Case 3: Update all ping fields (no email)..."
test3_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"pingIntervalSec": 120, "retryCount": 5, "timeout": 8000}')

echo "Response:"
echo "$test3_response" | jq . 2>/dev/null || echo "$test3_response"
echo ""

# Test Case 4: Empty email (should be ignored)
echo "🧪 Test Case 4: Update with empty email (should ignore email)..."
test4_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"pingIntervalSec": 100, "notificationEmail": ""}')

echo "Response:"
echo "$test4_response" | jq . 2>/dev/null || echo "$test4_response"
echo ""

# Test Case 5: Invalid email (should fail)
echo "🧪 Test Case 5: Update with invalid email (should fail)..."
test5_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"pingIntervalSec": 110, "notificationEmail": "invalid-email"}')

echo "Response (should fail):"
echo "$test5_response" | jq . 2>/dev/null || echo "$test5_response"
echo ""

# Test Case 6: Valid email only
echo "🧪 Test Case 6: Update only email (valid)..."
test6_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"notificationEmail": "test@example.com"}')

echo "Response:"
echo "$test6_response" | jq . 2>/dev/null || echo "$test6_response"
echo ""

# Test Case 7: Verify final state
echo "🧪 Verification: Get final settings..."
final_response=$(curl -s -X GET "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN")

echo "Final settings:"
echo "$final_response" | jq . 2>/dev/null || echo "$final_response"
echo ""

# Test Case 8: Simulate what frontend might be sending
echo "🧪 Test Case 8: Simulate frontend request with null/undefined values..."
test8_response=$(curl -s -X PUT "$BASE_URL/settings" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"pingIntervalSec": 130, "retryCount": null, "notificationEmail": "", "timeout": 7000}')

echo "Response (simulated frontend):"
echo "$test8_response" | jq . 2>/dev/null || echo "$test8_response"
echo ""

echo "🎉 Comprehensive testing complete!"
echo ""
echo "📊 Summary:"
echo "- Test 1-3: Pure ping updates (no email) - should ALL succeed"
echo "- Test 4: Empty email - should be ignored and succeed"  
echo "- Test 5: Invalid email - should fail with validation error"
echo "- Test 6: Valid email only - should succeed"
echo "- Test 8: Mixed null/empty values - should filter and succeed"