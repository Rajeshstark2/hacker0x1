/**
 * Test script for referral code generation
 * Run with: node test-referral-codes.js
 */

const { generateReferralCode, generateUniqueReferralCode, isValidReferralCode, formatReferralCode } = require('./src/utils/referralCode');

// Mock function to simulate checking if code exists
const mockCheckExists = (existingCodes) => {
  return async (code) => {
    return existingCodes.includes(code);
  };
};

console.log('🧪 Testing Referral Code Generation\n');

// Test 1: Basic code generation
console.log('1. Testing basic code generation:');
const testUsernames = ['john', 'jane_doe', 'user123', 'test-user', 'admin'];
testUsernames.forEach(username => {
  const code = generateReferralCode(username);
  console.log(`   ${username} -> ${code}`);
});
console.log();

// Test 2: Code validation
console.log('2. Testing code validation:');
const testCodes = [
  'h0x1-john',
  'h0x1-jane123',
  'h0x1-user',
  'invalid-code',
  'h0x1-',
  'h0x1-john@doe',
  'h0x1-john doe'
];

testCodes.forEach(code => {
  const isValid = isValidReferralCode(code);
  console.log(`   ${code} -> ${isValid ? '✅ Valid' : '❌ Invalid'}`);
});
console.log();

// Test 3: Code formatting
console.log('3. Testing code formatting:');
const codesToFormat = ['h0x1-john', 'h0x1-jane123', 'h0x1-user'];
codesToFormat.forEach(code => {
  const formatted = formatReferralCode(code);
  console.log(`   ${code} -> ${formatted}`);
});
console.log();

// Test 4: Unique code generation
console.log('4. Testing unique code generation:');
const existingCodes = ['h0x1-john', 'h0x1-john1', 'h0x1-john2'];
console.log('   Existing codes:', existingCodes);

async function testUniqueGeneration() {
  const checkExists = mockCheckExists(existingCodes);
  
  // Test with username that has existing codes
  const uniqueCode = await generateUniqueReferralCode('john', checkExists);
  console.log(`   Generated unique code for 'john': ${uniqueCode}`);
  
  // Test with new username
  const newUniqueCode = await generateUniqueReferralCode('alice', checkExists);
  console.log(`   Generated unique code for 'alice': ${newUniqueCode}`);
}

testUniqueGeneration().then(() => {
  console.log('\n✅ All tests completed!');
  console.log('\n📝 Summary:');
  console.log('   - Referral codes follow format: h0x1-username');
  console.log('   - Usernames are cleaned (lowercase, alphanumeric only)');
  console.log('   - Duplicate codes get numeric suffixes');
  console.log('   - Fallback to random suffix if needed');
  console.log('   - Validation ensures proper format');
  console.log('   - Formatting capitalizes username part');
}); 