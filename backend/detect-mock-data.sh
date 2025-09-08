#!/bin/bash

# Mock Data Detection and Elimination Script
echo "🔍 Scanning for Mock/Test Data in NMS Frontend..."
echo "================================================="

CLIENT_DIR="/d/Project NMS/Client"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

find_issues=0

echo -e "${BLUE}1. Searching for Math.random() usage...${NC}"
if grep -r "Math.random" "$CLIENT_DIR" --include="*.tsx" --include="*.ts" --exclude-dir=node_modules --exclude-dir=.next; then
    echo -e "${RED}❌ Found Math.random() usage - this generates mock data${NC}"
    find_issues=1
else
    echo -e "${GREEN}✅ No Math.random() usage found${NC}"
fi

echo ""
echo -e "${BLUE}2. Searching for hardcoded arrays with length...${NC}"
if grep -r "Array.from.*length" "$CLIENT_DIR" --include="*.tsx" --include="*.ts" --exclude-dir=node_modules --exclude-dir=.next; then
    echo -e "${RED}❌ Found Array.from with length - potential mock data generation${NC}"
    find_issues=1
else
    echo -e "${GREEN}✅ No Array.from mock generation found${NC}"
fi

echo ""
echo -e "${BLUE}3. Searching for 'mock' or 'test' data references...${NC}"
if grep -ri "mock\|dummy\|fake\|test.*data" "$CLIENT_DIR" --include="*.tsx" --include="*.ts" --exclude-dir=node_modules --exclude-dir=.next; then
    echo -e "${RED}❌ Found mock/test data references${NC}"
    find_issues=1
else
    echo -e "${GREEN}✅ No mock/test data references found${NC}"
fi

echo ""
echo -e "${BLUE}4. Searching for hardcoded SNMP values...${NC}"
if grep -r "cpuTemp.*:" "$CLIENT_DIR" --include="*.tsx" --include="*.ts" --exclude-dir=node_modules --exclude-dir=.next | grep -v "response\|data\|metric\|api"; then
    echo -e "${RED}❌ Found potential hardcoded SNMP values${NC}"
    find_issues=1
else
    echo -e "${GREEN}✅ No hardcoded SNMP values found${NC}"
fi

echo ""
echo -e "${BLUE}5. Searching for sparkline mock data generation...${NC}"
if grep -r "sparklineData.*Array" "$CLIENT_DIR" --include="*.tsx" --include="*.ts" --exclude-dir=node_modules --exclude-dir=.next; then
    echo -e "${RED}❌ Found sparkline mock data generation${NC}"
    find_issues=1
else
    echo -e "${GREEN}✅ No sparkline mock data found${NC}"
fi

echo ""
echo -e "${BLUE}6. Searching for default/fallback values in API responses...${NC}"
if grep -r "return.*\[\].*cpuTemp\|return.*\[\].*cpuUtil\|return.*\[\].*ramUtil" "$CLIENT_DIR" --include="*.tsx" --include="*.ts" --exclude-dir=node_modules --exclude-dir=.next; then
    echo -e "${YELLOW}⚠️ Found empty array returns - check if these should show 'no data' messages${NC}"
else
    echo -e "${GREEN}✅ No concerning fallback patterns found${NC}"
fi

echo ""
echo -e "${BLUE}7. Checking API responses for mock patterns...${NC}"
if grep -r "success.*true.*cpuTempSeries.*\[\]" "$CLIENT_DIR" --include="*.tsx" --include="*.ts" --exclude-dir=node_modules --exclude-dir=.next; then
    echo -e "${YELLOW}⚠️ Found API success with empty arrays - might be returning mock empty data${NC}"
else
    echo -e "${GREEN}✅ No mock API response patterns found${NC}"
fi

echo ""
echo -e "${BLUE}8. Checking for console.log with static values...${NC}"
if grep -r "console.log.*[0-9][0-9].*points\|console.log.*Updated.*charts.*[0-9]" "$CLIENT_DIR" --include="*.tsx" --include="*.ts" --exclude-dir=node_modules --exclude-dir=.next; then
    echo -e "${YELLOW}⚠️ Found console logs with potentially static values${NC}"
else
    echo -e "${GREEN}✅ No suspicious console logs found${NC}"
fi

echo ""
echo "================================================="
if [ $find_issues -eq 1 ]; then
    echo -e "${RED}🚨 MOCK DATA DETECTED - Issues found that need fixing${NC}"
    echo ""
    echo -e "${YELLOW}Next Steps:${NC}"
    echo "1. Review the files flagged above"
    echo "2. Replace any mock data generation with real API calls"
    echo "3. Ensure empty states show 'No data available' instead of mock data"
    echo "4. Clear browser cache and localStorage"
    echo "5. Test with real backend data"
else
    echo -e "${GREEN}✅ No mock data patterns detected in frontend code${NC}"
    echo ""
    echo -e "${BLUE}If charts still show mock data, check:${NC}"
    echo "1. Browser localStorage/cache - clear completely"
    echo "2. Backend API responses - verify real data is being returned"
    echo "3. Network tab in browser - inspect actual API responses"
    echo "4. Console logs - verify real data transformation is working"
fi

echo ""
echo -e "${BLUE}🔧 Debug Commands:${NC}"
echo "1. Check browser console for API logs"
echo "2. Clear browser storage: localStorage.clear()"
echo "3. Check database: SELECT * FROM snmp_metrics LIMIT 5;"
echo "4. Test API directly: curl -H \"Authorization: Bearer TOKEN\" http://localhost:4000/api/metrics/1/snmp"
