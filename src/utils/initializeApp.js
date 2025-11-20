import databaseManager from '../database/db';
import authService from '../services/AuthService';

export const initializeApp = async () => {
  try {
    console.log('🚀 Starting app initialization...');
    
    // Initialize database
    console.log('📊 Initializing database...');
    await databaseManager.initDatabase();
    console.log('✅ Database initialized successfully');
    
    // Initialize auth service
    console.log('🔐 Initializing auth service...');
    await authService.initialize();
    console.log('✅ Auth service initialized successfully');
    
    console.log('🎉 App initialization completed successfully');
    return { success: true };
  } catch (error) {
    console.error('❌ App initialization failed:', error);
    return { success: false, error: error.message };
  }
};

export const testLogin = async () => {
  try {
    console.log('🧪 Testing login with demo credentials...');
    
    const result = await authService.login('demo@example.com', 'Demo@123');
    
    if (result.success) {
      console.log('✅ Login test successful:', result.user);
      return { success: true, user: result.user };
    } else {
      console.log('❌ Login test failed:', result.error);
      return { success: false, error: result.error };
    }
  } catch (error) {
    console.error('❌ Login test error:', error);
    return { success: false, error: error.message };
  }
};

export const clearAppData = async () => {
  try {
    if (!__DEV__) {
      console.log('⚠️ clearAppData is restricted in production builds. Skipping.');
      return { success: false, error: 'Not allowed in production' };
    }

    console.log('🧹 Clearing app data (DEV only)...');

    // Clear AsyncStorage
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    await AsyncStorage.clear();

    // Clear Keychain
    const Keychain = require('react-native-keychain');
    await Keychain.resetInternetCredentials('expense_tracker_credentials');

    console.log('✅ App data cleared successfully');
    return { success: true };
  } catch (error) {
    console.error('❌ Error clearing app data:', error);
    return { success: false, error: error.message };
  }
};
