#!/usr/bin/env node

/**
 * Final verification that mock data has been completely eliminated
 * Run this in your Client directory: node verify-dashboard-fix.js
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Final Mock Data Elimination Verification');
console.log('=' .repeat(50));

// Check dashboard file
const dashboardPath = path.join(__dirname, 'app', '(dashboard)', 'user', 'dashboard', 'page.tsx');
const apiPath = path.join(__dirname, 'lib', 'api.ts');

let allClear = true;

console.log('\n1. Checking dashboard file...');
if (fs.existsSync(dashboardPath)) {
  const dashboardContent = fs.readFileSync(dashboardPath, 'utf8');
  
  // Check for Math.random
  if (dashboardContent.includes('Math.random')) {
    console.log('❌ FAIL: Math.random still found in dashboard');
    allClear = false;
  } else {
    console.log('✅ PASS: No Math.random found');
  }
  
  // Check for Array.from mock generation
  if (dashboardContent.includes('Array.from({ length:') || dashboardContent.includes('Array.from({length:')) {
    console.log('❌ FAIL: Array.from mock generation still found');
    allClear = false;
  } else {
    console.log('✅ PASS: No Array.from mock generation found');
  }
  
  // Check for empty sparklineData
  if (dashboardContent.includes('sparklineData={[]}')) {
    console.log('✅ PASS: Sparkline data correctly set to empty arrays');
  } else if (dashboardContent.includes('sparklineData=')) {
    console.log('⚠️  WARNING: Check sparklineData assignment');
  }
  
  // Check for real-data-only indicators
  if (dashboardContent.includes('[REAL-DATA-ONLY]')) {
    console.log('✅ PASS: Real-data-only logging found');
  } else {
    console.log('⚠️  WARNING: Real-data-only indicators missing');
  }
} else {
  console.log('❌ FAIL: Dashboard file not found');
  allClear = false;
}

console.log('\n2. Checking API file...');
if (fs.existsSync(apiPath)) {
  const apiContent = fs.readFileSync(apiPath, 'utf8');
  
  // Check for realDataConfirmed flag
  if (apiContent.includes('realDataConfirmed: true')) {
    console.log('✅ PASS: realDataConfirmed flag found');
  } else {
    console.log('⚠️  WARNING: realDataConfirmed flag missing');
  }
  
  // Check for strict validation
  if (apiContent.includes('STRICT VALIDATION')) {
    console.log('✅ PASS: Strict validation found');
  } else {
    console.log('⚠️  WARNING: Strict validation missing');
  }
} else {
  console.log('❌ FAIL: API file not found');
  allClear = false;
}

console.log('\n' + '='.repeat(50));
console.log('📊 VERIFICATION RESULT');
console.log('=' .repeat(50));

if (allClear) {
  console.log('✅ SUCCESS: Mock data elimination completed!');
  console.log('\n🚀 Next steps:');
  console.log('1. Restart your Next.js server: npm run dev');
  console.log('2. Clear browser cache and localStorage');
  console.log('3. Load dashboard and check console for [REAL-DATA-ONLY] logs');
  console.log('4. Verify charts show either real data or empty state');
} else {
  console.log('❌ ISSUES FOUND: Please review the failures above');
  console.log('\n🔧 Required actions:');
  console.log('1. Fix any FAIL items listed above');
  console.log('2. Re-run this verification script');
  console.log('3. Only proceed when all checks pass');
}

console.log('\n💡 Expected dashboard behavior:');
console.log('- Status cards show real node counts with NO sparklines');
console.log('- SNMP charts show real data OR "waiting for data" message');  
console.log('- Console shows detailed [REAL-DATA-ONLY] log messages');
console.log('- No random numbers or mock values anywhere');

process.exit(allClear ? 0 : 1);
