/**
 * Referral Code Utilities
 * Handles generation and validation of branded referral codes
 */

/**
 * Generate a branded referral code in format: h0x1-username
 * @param {string} username - The username to base the code on
 * @returns {string} The generated referral code
 */
const generateReferralCode = (username) => {
  // Clean username to ensure it's URL-safe and valid
  const cleanUsername = username
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') // Remove special characters
    .substring(0, 10); // Limit length
  
  return `h0x1-${cleanUsername}`;
};

/**
 * Generate a unique referral code with fallback options
 * @param {string} username - The username to base the code on
 * @param {Function} checkExists - Function to check if code exists (should return Promise<boolean>)
 * @returns {Promise<string>} The unique referral code
 */
const generateUniqueReferralCode = async (username, checkExists) => {
  let referralCode = generateReferralCode(username);
  let attempts = 0;
  const maxAttempts = 10;
  
  // If the base code exists, try adding numbers
  while (attempts < maxAttempts) {
    const exists = await checkExists(referralCode);
    if (!exists) break;
    
    // Add a number suffix if the code already exists
    const suffix = attempts + 1;
    const cleanUsername = username.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 8);
    referralCode = `h0x1-${cleanUsername}${suffix}`;
    attempts++;
  }
  
  // If we still can't find a unique code, fall back to random
  if (attempts >= maxAttempts) {
    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const cleanUsername = username.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 6);
    referralCode = `h0x1-${cleanUsername}${randomSuffix}`;
  }
  
  return referralCode;
};

/**
 * Validate referral code format
 * @param {string} referralCode - The referral code to validate
 * @returns {boolean} True if valid, false otherwise
 */
const isValidReferralCode = (referralCode) => {
  if (!referralCode || typeof referralCode !== 'string') {
    return false;
  }
  
  const referralCodeRegex = /^h0x1-[a-zA-Z0-9]+$/;
  return referralCodeRegex.test(referralCode);
};

/**
 * Extract username from referral code
 * @param {string} referralCode - The referral code
 * @returns {string|null} The username or null if invalid
 */
const extractUsernameFromCode = (referralCode) => {
  if (!isValidReferralCode(referralCode)) {
    return null;
  }
  
  return referralCode.replace('h0x1-', '');
};

/**
 * Format referral code for display (capitalize username part)
 * @param {string} referralCode - The referral code
 * @returns {string} Formatted referral code
 */
const formatReferralCode = (referralCode) => {
  if (!isValidReferralCode(referralCode)) {
    return referralCode; // Return as-is if invalid
  }
  
  const username = extractUsernameFromCode(referralCode);
  return `h0x1-${username.charAt(0).toUpperCase() + username.slice(1)}`;
};

module.exports = {
  generateReferralCode,
  generateUniqueReferralCode,
  isValidReferralCode,
  extractUsernameFromCode,
  formatReferralCode
}; 