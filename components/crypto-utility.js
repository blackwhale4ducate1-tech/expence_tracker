// crypto-utils.js - Client-side encryption/decryption utilities

// Function to decrypt a message using the user's private key
export const decryptMessage = async (encryptedContent, privateKey) => {
    try {
      // Convert base64 string to ArrayBuffer
      const encryptedBuffer = Uint8Array.from(atob(encryptedContent), c => c.charCodeAt(0));
      
      // Use the Web Crypto API for decryption
      // Note: This is a simplified implementation - in a real app, you'd need proper key import
      const key = await window.crypto.subtle.importKey(
        'pkcs8', 
        str2ab(privateKey),
        {
          name: 'RSA-OAEP',
          hash: { name: 'SHA-256' }
        },
        false,
        ['decrypt']
      );
      
      const decryptedBuffer = await window.crypto.subtle.decrypt(
        {
          name: 'RSA-OAEP'
        },
        key,
        encryptedBuffer
      );
      
      // Convert ArrayBuffer to string
      const decoder = new TextDecoder();
      return decoder.decode(decryptedBuffer);
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt message');
    }
  };
  
  // Helper function to convert string to ArrayBuffer
  function str2ab(str) {
    const buf = new ArrayBuffer(str.length);
    const bufView = new Uint8Array(buf);
    for (let i = 0; i < str.length; i++) {
      bufView[i] = str.charCodeAt(i);
    }
    return buf;
  }
  
  // Function to store user's keys securely in browser
  export const storeKeys = (userId, publicKey, privateKey) => {
    // Store public key in localStorage (it's public anyway)
    localStorage.setItem(`publicKey_${userId}`, publicKey);
    
    // Store private key in sessionStorage (more secure, cleared on tab close)
    // In a production app, consider using a more secure storage mechanism
    sessionStorage.setItem(`privateKey_${userId}`, privateKey);
  };
  
  // Function to retrieve user's private key
  export const getPrivateKey = (userId) => {
    return sessionStorage.getItem(`privateKey_${userId}`);
  };
  
  // Function to retrieve user's public key
  export const getPublicKey = (userId) => {
    return localStorage.getItem(`publicKey_${userId}`);
  };