// Simple hash function that works in React Native without external dependencies
export const simpleHash = (str) => {
  let hash = 0;
  if (str.length === 0) return hash.toString();
  
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  
  // Convert to positive number and add salt
  const positiveHash = Math.abs(hash);
  const saltedHash = positiveHash + str.length * 1337; // Simple salt
  
  return saltedHash.toString(36); // Base36 encoding
};

// For demo purposes, we'll use a simple known hash
export const DEMO_PASSWORD_HASH = simpleHash('Demo@123');

// Verify password
export const verifyPassword = (password, hash) => {
  return simpleHash(password) === hash;
};

console.log('Demo password hash:', DEMO_PASSWORD_HASH);
