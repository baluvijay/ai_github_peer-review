#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 Testing AI GitHub Peer Review System Setup...\n');

// Check if all required files exist
const requiredFiles = [
  'package.json',
  '.env',
  'src/server.js',
  'src/worker.js',
  'src/api/routes.js',
  'src/models/PeerReviewJobStatus.js',
  'src/models/PeerReviewResult.js',
  'src/services/database.js',
  'src/services/github.js',
  'src/services/ollama.js',
  'rules/custom-rules.txt',
  'README.md'
];

console.log('📁 Checking required files:');
let allFilesExist = true;
requiredFiles.forEach(file => {
  const exists = fs.existsSync(file);
  console.log(`  ${exists ? '✅' : '❌'} ${file}`);
  if (!exists) allFilesExist = false;
});

// Check package.json dependencies
console.log('\n📦 Checking dependencies:');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const requiredDeps = [
    'express',
    'mongoose',
    'dotenv',
    'node-cron',
    '@octokit/rest',
    'axios',
    'cors'
  ];
  
  const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
  requiredDeps.forEach(dep => {
    const hasDep = deps[dep];
    console.log(`  ${hasDep ? '✅' : '❌'} ${dep}`);
    if (!hasDep) allFilesExist = false;
  });
} catch (error) {
  console.log('  ❌ Error reading package.json');
  allFilesExist = false;
}

// Check .env file
console.log('\n⚙️  Checking environment configuration:');
try {
  const envContent = fs.readFileSync('.env', 'utf8');
  const requiredEnvVars = [
    'DB_CONNECTION_URL',
    'PORT',
    'GITHUB_TOKEN',
    'POLLING_INTERVAL_SECONDS',
    'OLLAMA_BASE_URL'
  ];
  
  requiredEnvVars.forEach(varName => {
    const hasVar = envContent.includes(varName);
    console.log(`  ${hasVar ? '✅' : '❌'} ${varName}`);
    if (!hasVar) allFilesExist = false;
  });
} catch (error) {
  console.log('  ❌ Error reading .env file');
  allFilesExist = false;
}

// Summary
console.log('\n📋 Summary:');
if (allFilesExist) {
  console.log('✅ All checks passed! The project is ready to use.');
  console.log('\n🚀 Next steps:');
  console.log('1. Update your .env file with actual values');
  console.log('2. Start MongoDB');
  console.log('3. Start Ollama and pull a model: ollama pull codellama');
  console.log('4. Run the combined application: npm start');
} else {
  console.log('❌ Some checks failed. Please review the issues above.');
}

console.log('\n📖 For detailed setup instructions, see README.md');
