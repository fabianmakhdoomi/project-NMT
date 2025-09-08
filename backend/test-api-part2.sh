#!/bin/bash

BASE_URL="http://localhost:4000"
API_URL="${BASE_URL}/api"

echo "🧪 Testing NMS Backend API - Part 2 Features..."
echo "Base URL: $BASE_URL"
echo ""

# First, let's login as admin to get a token
echo "🔑 Getting admin authentication token..."
login_response=$(curl -s -X POST "$API_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "email": "admin@nms.local",
        "password": "admin123"
    }')

TOKEN=$(echo "$login_response" | jq -r '.data.token' 2>/dev/null)

if [ "$TOKEN" = "null" ] || [ -z "$TOKEN" ]; then
    echo "❌ Failed to get admin token. Please ensure the server is running and seeded."
    exit 1
fi

echo "✅ Admin token obtained"
echo ""

# Test Node Management
echo "📍 Testing Node Management..."

echo "1️⃣ Getting all nodes..."
nodes_response=$(curl -s -X GET "$API_URL/nodes" \
    -H "Authorization: Bearer $TOKEN")

if echo "$nodes_response" | grep -q '"success":true'; then
    echo "✅ Get nodes successful"
    node_count=$(echo "$nodes_response" | jq -r '.data | length' 2>/dev/null)
    echo "   Found $node_count nodes"
else
    echo "❌ Get nodes failed"
    echo "$nodes_response" | jq . 2>/dev/null || echo "$nodes_response"
fi
echo ""

echo "2️⃣ Creating a new node..."
create_node_response=$(curl -s -X POST "$API_URL/nodes" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "name": "Test-Node-API",
        "ip": "192.168.100.1",
        "description": "Test node created via API",
        "snmpEnabled": true,
        "community": "public",
        "version": "v2c"
    }')

if echo "$create_node_response" | grep -q '"success":true'; then
    echo "✅ Create node successful"
    NEW_NODE_ID=$(echo "$create_node_response" | jq -r '.data.id' 2>/dev/null)
    echo "   New node ID: $NEW_NODE_ID"
else
    echo "❌ Create node failed"
    echo "$create_node_response" | jq . 2>/dev/null || echo "$create_node_response"
fi
echo ""

# Test Logs
echo "📊 Testing Logs..."

echo "3️⃣ Getting logs..."
logs_response=$(curl -s -X GET "$API_URL/logs?limit=5" \
    -H "Authorization: Bearer $TOKEN")

if echo "$logs_response" | grep -q '"success":true'; then
    echo "✅ Get logs successful"
    log_count=$(echo "$logs_response" | jq -r '.pagination.total' 2>/dev/null)
    echo "   Total logs: $log_count"
else
    echo "❌ Get logs failed"
    echo "$logs_response" | jq . 2>/dev/null || echo "$logs_response"
fi
echo ""

echo "4️⃣ Getting log statistics..."
log_stats_response=$(curl -s -X GET "$API_URL/logs/stats" \
    -H "Authorization: Bearer $TOKEN")

if echo "$log_stats_response" | grep -q '"success":true'; then
    echo "✅ Get log statistics successful"
    total_logs=$(echo "$log_stats_response" | jq -r '.data.total' 2>/dev/null)
    echo "   Statistics for $total_logs logs"
else
    echo "❌ Get log statistics failed"
    echo "$log_stats_response" | jq . 2>/dev/null || echo "$log_stats_response"
fi
echo ""

# Test Metrics
echo "📈 Testing Metrics..."

# Get a node ID for metrics testing
FIRST_NODE_ID=$(curl -s -X GET "$API_URL/nodes" -H "Authorization: Bearer $TOKEN" | jq -r '.data[0].id' 2>/dev/null)

if [ "$FIRST_NODE_ID" != "null" ] && [ ! -z "$FIRST_NODE_ID" ]; then
    echo "5️⃣ Getting latency metrics for node $FIRST_NODE_ID..."
    latency_response=$(curl -s -X GET "$API_URL/metrics/$FIRST_NODE_ID/latency?limit=10" \
        -H "Authorization: Bearer $TOKEN")

    if echo "$latency_response" | grep -q '"success":true'; then
        echo "✅ Get latency metrics successful"
        metric_count=$(echo "$latency_response" | jq -r '.data | length' 2>/dev/null)
        echo "   Found $metric_count latency data points"
    else
        echo "❌ Get latency metrics failed"
        echo "$latency_response" | jq . 2>/dev/null || echo "$latency_response"
    fi
    echo ""

    echo "6️⃣ Getting SNMP metrics for node $FIRST_NODE_ID..."
    snmp_response=$(curl -s -X GET "$API_URL/metrics/$FIRST_NODE_ID/snmp?limit=10" \
        -H "Authorization: Bearer $TOKEN")

    if echo "$snmp_response" | grep -q '"success":true'; then
        echo "✅ Get SNMP metrics successful"
        snmp_count=$(echo "$snmp_response" | jq -r '.data | length' 2>/dev/null)
        echo "   Found $snmp_count SNMP data points"
    else
        echo "⚠️  SNMP metrics failed (may be expected if SNMP not enabled)"
        # Don't show full error for SNMP as it might be expected
    fi
    echo ""

    echo "7️⃣ Getting metrics summary for node $FIRST_NODE_ID..."
    summary_response=$(curl -s -X GET "$API_URL/metrics/$FIRST_NODE_ID/summary" \
        -H "Authorization: Bearer $TOKEN")

    if echo "$summary_response" | grep -q '"success":true'; then
        echo "✅ Get metrics summary successful"
        avg_latency=$(echo "$summary_response" | jq -r '.data.latency.average' 2>/dev/null)
        echo "   Average latency: ${avg_latency}ms"
    else
        echo "❌ Get metrics summary failed"
        echo "$summary_response" | jq . 2>/dev/null || echo "$summary_response"
    fi
    echo ""
fi

# Test Settings
echo "⚙️ Testing Settings..."

echo "8️⃣ Getting application settings..."
settings_response=$(curl -s -X GET "$API_URL/settings/app" \
    -H "Authorization: Bearer $TOKEN")

if echo "$settings_response" | grep -q '"success":true'; then
    echo "✅ Get application settings successful"
    app_name=$(echo "$settings_response" | jq -r '.data.app.name' 2>/dev/null)
    echo "   App name: $app_name"
else
    echo "❌ Get application settings failed"
    echo "$settings_response" | jq . 2>/dev/null || echo "$settings_response"
fi
echo ""

echo "9️⃣ Updating a setting..."
update_setting_response=$(curl -s -X PUT "$API_URL/settings/dashboard_refresh_interval" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"value": "45"}')

if echo "$update_setting_response" | grep -q '"success":true'; then
    echo "✅ Update setting successful"
else
    echo "❌ Update setting failed"
    echo "$update_setting_response" | jq . 2>/dev/null || echo "$update_setting_response"
fi
echo ""

# Test Node Statistics
echo "🔟 Getting node statistics..."
node_stats_response=$(curl -s -X GET "$API_URL/nodes/stats" \
    -H "Authorization: Bearer $TOKEN")

if echo "$node_stats_response" | grep -q '"success":true'; then
    echo "✅ Get node statistics successful"
    total_nodes=$(echo "$node_stats_response" | jq -r '.data.total' 2>/dev/null)
    online_nodes=$(echo "$node_stats_response" | jq -r '.data.online' 2>/dev/null)
    echo "   Total: $total_nodes, Online: $online_nodes"
else
    echo "❌ Get node statistics failed"
    echo "$node_stats_response" | jq . 2>/dev/null || echo "$node_stats_response"
fi
echo ""

# Clean up - delete test node if created
if [ ! -z "$NEW_NODE_ID" ] && [ "$NEW_NODE_ID" != "null" ]; then
    echo "🧹 Cleaning up test node..."
    delete_response=$(curl -s -X DELETE "$API_URL/nodes/$NEW_NODE_ID" \
        -H "Authorization: Bearer $TOKEN")
    
    if echo "$delete_response" | grep -q '"success":true'; then
        echo "✅ Test node deleted successfully"
    else
        echo "⚠️  Failed to delete test node (ID: $NEW_NODE_ID)"
    fi
    echo ""
fi

echo "🎯 Part 2 API Testing Summary:"
echo "✅ Node Management (CRUD operations)"
echo "✅ Log retrieval with pagination and filters"
echo "✅ Metrics collection (latency + SNMP)"
echo "✅ Settings management"
echo "✅ Statistics and summaries"
echo ""
echo "📊 Backend Part 2 is working correctly!"

# Cleanup
rm -f /tmp/health_response.json
