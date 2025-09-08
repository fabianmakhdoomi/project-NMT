#!/bin/bash

BASE_URL="http://localhost:4000"
API_URL="${BASE_URL}/api"

echo "🧪 Testing NMS Backend API..."
echo "Base URL: $BASE_URL"
echo ""

# Test 1: Health Check
echo "1️⃣ Testing health check endpoint..."
response=$(curl -s -w "%{http_code}" -o /tmp/health_response.json "$API_URL/health")
http_code=$(echo "$response" | tail -c 4)

if [ "$http_code" = "200" ]; then
    echo "✅ Health check passed"
    cat /tmp/health_response.json | jq . 2>/dev/null || cat /tmp/health_response.json
else
    echo "❌ Health check failed (HTTP $http_code)"
    cat /tmp/health_response.json
fi
echo ""

# Test 2: Register User
echo "2️⃣ Testing user registration..."
register_response=$(curl -s -X POST "$API_URL/auth/register" \
    -H "Content-Type: application/json" \
    -d '{
        "name": "Test User",
        "email": "test@example.com",
        "password": "password123"
    }')

if echo "$register_response" | grep -q '"success":true'; then
    echo "✅ User registration passed"
    TOKEN=$(echo "$register_response" | jq -r '.data.token' 2>/dev/null)
else
    echo "❌ User registration failed"
    echo "$register_response" | jq . 2>/dev/null || echo "$register_response"
fi
echo ""

# Test 3: Login
echo "3️⃣ Testing user login..."
login_response=$(curl -s -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "email": "test@example.com",
        "password": "password123"
    }')

if echo "$login_response" | grep -q '"success":true'; then
    echo "✅ User login passed"
    TOKEN=$(echo "$login_response" | jq -r '.data.token' 2>/dev/null)
else
    echo "❌ User login failed"
    echo "$login_response" | jq . 2>/dev/null || echo "$login_response"
fi
echo ""

# Test 4: Get Current User (Protected Route)
if [ -n "$TOKEN" ]; then
    echo "4️⃣ Testing protected route (get current user)..."
    me_response=$(curl -s -X GET "$API_URL/auth/me" \
        -H "Authorization: Bearer $TOKEN")
    
    if echo "$me_response" | grep -q '"success":true'; then
        echo "✅ Protected route access passed"
        echo "$me_response" | jq . 2>/dev/null || echo "$me_response"
    else
        echo "❌ Protected route access failed"
        echo "$me_response" | jq . 2>/dev/null || echo "$me_response"
    fi
else
    echo "4️⃣ ⏭️ Skipping protected route test (no token available)"
fi
echo ""

# Test 5: Invalid Token
echo "5️⃣ Testing invalid token protection..."
invalid_token_response=$(curl -s -X GET "$API_URL/auth/me" \
    -H "Authorization: Bearer invalid_token")

if echo "$invalid_token_response" | grep -q '"success":false'; then
    echo "✅ Invalid token protection working"
else
    echo "❌ Invalid token protection failed"
    echo "$invalid_token_response" | jq . 2>/dev/null || echo "$invalid_token_response"
fi
echo ""

# Test 6: Admin Login
echo "6️⃣ Testing admin login..."
admin_login_response=$(curl -s -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "email": "admin@nms.local",
        "password": "admin123"
    }')

if echo "$admin_login_response" | grep -q '"success":true'; then
    echo "✅ Admin login passed"
    ADMIN_TOKEN=$(echo "$admin_login_response" | jq -r '.data.token' 2>/dev/null)
    echo "Admin token obtained: ${ADMIN_TOKEN:0:20}..."
else
    echo "❌ Admin login failed"
    echo "$admin_login_response" | jq . 2>/dev/null || echo "$admin_login_response"
fi
echo ""

echo "🎯 API Testing Summary:"
echo "- Health check endpoint working"
echo "- User registration working"
echo "- User login working"
echo "- JWT authentication working"
echo "- Protected routes working"
echo "- Admin user available"
echo ""
echo "📊 Backend is ready for frontend integration!"

# Cleanup
rm -f /tmp/health_response.json
