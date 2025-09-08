#!/usr/bin/env node

/**
 * NMS Frontend Mock Data Detection Script
 * This script scans for ANY remaining mock data patterns
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 NMS Mock Data Detection - Comprehensive Scan');
console.log('=' .repeat(60));

const CLIENT_DIR = path.join(__dirname);
const EXCLUDE_DIRS = ['node_modules', '.next', '.git', 'dist', 'build'];
const INCLUDE_EXTENSIONS = ['.tsx', '.ts', '.js', '.jsx'];

let issuesFound = 0;
const issues = [];

// Patterns to detect mock data
const MOCK_PATTERNS = [
  {
    name: 'Math.random() usage',
    pattern: /Math\.random\s*\(\s*\)/g,
    severity: 'CRITICAL',
    description: 'Generates random mock data'
  },
  {
    name: 'Array.from with length (mock generation)',
    pattern: /Array\.from\s*\(\s*\{\s*length\s*:\s*\d+\s*\}/g,
    severity: 'HIGH',
    description: 'Creates arrays with mock data'
  },
  {
    name: 'Hardcoded sparkline data',
    pattern: /sparklineData\s*=\s*Array\.from/g,
    severity: 'HIGH',
    description: 'Generates mock sparkline data'
  },
  {
    name: 'Mock/test data references',
    pattern: /(mock|dummy|fake|test).*data/gi,
    severity: 'MEDIUM',
    description: 'References to mock or test data'
  },
  {
    name: 'Hardcoded SNMP values',
    pattern: /(cpuTemp|cpuUtil|ramUtil)\s*:\s*\d+(\.\d+)?/g,
    severity: 'MEDIUM',
    description: 'Potential hardcoded SNMP values'
  },
  {
    name: 'Random value generation',
    pattern: /Math\.(floor|round|ceil)\s*\(\s*Math\.random/g,
    severity: 'CRITICAL',
    description: 'Random number generation'
  }
];

function scanFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const relativePath = path.relative(CLIENT_DIR, filePath);
    
    MOCK_PATTERNS.forEach(pattern => {
      const matches = content.match(pattern.pattern);
      if (matches) {
        matches.forEach(match => {
          const lineNumber = content.substring(0, content.indexOf(match)).split('\n').length;
          issues.push({
            file: relativePath,
            line: lineNumber,
            pattern: pattern.name,
            match: match.trim(),
            severity: pattern.severity,
            description: pattern.description
          });
          issuesFound++;
        });
      }
    });
  } catch (error) {
    console.warn(`⚠️  Could not read ${filePath}: ${error.message}`);
  }
}

function scanDirectory(dir) {
  try {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        if (!EXCLUDE_DIRS.includes(item)) {
          scanDirectory(fullPath);
        }
      } else if (stat.isFile()) {
        const ext = path.extname(item);
        if (INCLUDE_EXTENSIONS.includes(ext)) {
          scanFile(fullPath);
        }
      }
    }
  } catch (error) {
    console.warn(`⚠️  Could not scan directory ${dir}: ${error.message}`);
  }
}

// Run the scan
console.log('🔎 Scanning for mock data patterns...\n');
scanDirectory(CLIENT_DIR);

// Report results
console.log('\n' + '='.repeat(60));
console.log('📊 SCAN RESULTS');
console.log('='.repeat(60));

if (issuesFound === 0) {
  console.log('✅ NO MOCK DATA PATTERNS DETECTED');
  console.log('✅ Frontend appears to be using real data only');
} else {
  console.log(`❌ FOUND ${issuesFound} POTENTIAL MOCK DATA ISSUES\n`);
  
  // Group by severity
  const critical = issues.filter(i => i.severity === 'CRITICAL');
  const high = issues.filter(i => i.severity === 'HIGH');
  const medium = issues.filter(i => i.severity === 'MEDIUM');
  
  if (critical.length > 0) {
    console.log('🚨 CRITICAL ISSUES (must fix):');
    critical.forEach(issue => {
      console.log(`   ${issue.file}:${issue.line} - ${issue.pattern}`);
      console.log(`      "${issue.match}"`);
      console.log(`      ${issue.description}\n`);
    });
  }
  
  if (high.length > 0) {
    console.log('⚠️  HIGH PRIORITY ISSUES:');
    high.forEach(issue => {
      console.log(`   ${issue.file}:${issue.line} - ${issue.pattern}`);
      console.log(`      "${issue.match}"`);
      console.log(`      ${issue.description}\n`);
    });
  }
  
  if (medium.length > 0) {
    console.log('📋 MEDIUM PRIORITY ISSUES (review):');
    medium.forEach(issue => {
      console.log(`   ${issue.file}:${issue.line} - ${issue.pattern}`);
      console.log(`      "${issue.match}"`);
      console.log(`      ${issue.description}\n`);
    });
  }
}

console.log('\n' + '='.repeat(60));
console.log('🔧 NEXT STEPS');
console.log('='.repeat(60));

if (issuesFound === 0) {
  console.log('1. Clear browser cache and localStorage');
  console.log('2. Restart the Next.js development server');
  console.log('3. Check browser console for [REAL-DATA-ONLY] logs');
  console.log('4. Verify SNMP data collection is working');
} else {
  console.log('1. Fix all CRITICAL issues immediately');
  console.log('2. Review and fix HIGH priority issues');
  console.log('3. Check MEDIUM issues for false positives');
  console.log('4. Re-run this script after fixes');
  console.log('5. Clear browser cache completely');
}

console.log('\n🔍 For real-time verification, check browser console for:');
console.log('   ✅ "[REAL-DATA-ONLY]" prefixed log messages');
console.log('   ✅ "realDataConfirmed: true" in API responses');
console.log('   ❌ No Math.random() or mock data warnings');

process.exit(issuesFound > 0 ? 1 : 0);
