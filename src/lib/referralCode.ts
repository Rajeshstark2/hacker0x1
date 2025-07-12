/**
 * Frontend Referral Code Utilities
 * Handles formatting and validation of branded referral codes
 */

/**
 * Validate referral code format
 * @param referralCode - The referral code to validate
 * @returns True if valid, false otherwise
 */
export const isValidReferralCode = (referralCode: string): boolean => {
  if (!referralCode || typeof referralCode !== 'string') {
    return false;
  }
  
  const referralCodeRegex = /^h0x1-[a-zA-Z0-9]+$/;
  return referralCodeRegex.test(referralCode);
};

/**
 * Extract username from referral code
 * @param referralCode - The referral code
 * @returns The username or null if invalid
 */
export const extractUsernameFromCode = (referralCode: string): string | null => {
  if (!isValidReferralCode(referralCode)) {
    return null;
  }
  
  return referralCode.replace('h0x1-', '');
};

/**
 * Format referral code for display (capitalize username part)
 * @param referralCode - The referral code
 * @returns Formatted referral code
 */
export const formatReferralCode = (referralCode: string): string => {
  if (!isValidReferralCode(referralCode)) {
    return referralCode; // Return as-is if invalid
  }
  
  const username = extractUsernameFromCode(referralCode);
  if (!username) return referralCode;
  
  return `h0x1-${username.charAt(0).toUpperCase() + username.slice(1)}`;
};

/**
 * Generate referral link with code
 * @param referralCode - The referral code
 * @param baseUrl - Base URL for the application
 * @returns Complete referral link
 */
export const generateReferralLink = (referralCode: string, baseUrl: string = 'https://hacker0x1.academy'): string => {
  if (!isValidReferralCode(referralCode)) {
    return baseUrl;
  }
  
  return `${baseUrl}/register?ref=${referralCode}`;
};

/**
 * Get referral code display component props
 * @param referralCode - The referral code
 * @returns Object with formatted code and validation status
 */
export const getReferralCodeDisplay = (referralCode: string) => {
  const isValid = isValidReferralCode(referralCode);
  const formatted = isValid ? formatReferralCode(referralCode) : referralCode;
  const username = extractUsernameFromCode(referralCode);
  
  return {
    isValid,
    formatted,
    username,
    displayText: isValid ? formatted : referralCode,
    className: isValid 
      ? 'font-mono text-lg text-primary' 
      : 'font-mono text-lg text-gray-400'
  };
}; 