// utils/cryptoUtils.js
import { RSA } from 'react-native-rsa-native';
import AsyncStorage from '@react-native-async-storage/async-storage';



// Decrypt message using the user's private key
export const decryptMessage = async (encryptedBase64) => {
    try {
      const privateKey = await AsyncStorage.getItem('privateKey');
        console.log('Private Key:', privateKey); // Log the private key for debugging
      if (!privateKey) throw new Error('Private key not found');
      
      const decryptedMessage = await RSA.decrypt(encryptedBase64, privateKey);
      console.log('Decrypted Message:', decryptedMessage);
      return decryptedMessage;
    } catch (error) {
      console.error('Decryption failed:', error);
      return '[Failed to decrypt message]';
    }
  };