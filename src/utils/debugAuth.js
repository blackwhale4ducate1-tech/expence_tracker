import AsyncStorage from '@react-native-async-storage/async-storage';
import databaseManager from '../database/db';
import authService from '../services/AuthService';

export const debugAuth = {
  // Check current auth state
  async checkAuthState() {
    try {
      console.log('=== AUTH DEBUG ===');
      
      // Check AsyncStorage
      const storedUser = await AsyncStorage.getItem('currentUser');
      console.log('Stored user:', storedUser ? JSON.parse(storedUser) : 'None');
      
      // Check auth service state
      console.log('Auth service authenticated:', authService.isUserAuthenticated());
      console.log('Current user:', authService.getCurrentUser());
      
      // Check database connection
      try {
        const db = databaseManager.getDatabase();
        console.log('Database status:', db ? 'Connected' : 'Not connected');
        
        // Check if admin user exists
        const [results] = await db.executeSql(
          'SELECT id, email, name FROM users WHERE email = ?',
          ['admin@expense.com']
        );
        console.log('Admin user in DB:', results.rows.length > 0 ? results.rows.item(0) : 'Not found');
      } catch (dbError) {
        console.log('Database error:', dbError.message);
      }
      
      console.log('=== END DEBUG ===');
    } catch (error) {
      console.error('Debug auth error:', error);
    }
  },

  // Reset everything
  async resetAuth() {
    try {
      if (!__DEV__) {
        console.log('⚠️ resetAuth is restricted in production builds. Skipping.');
        return { success: false, error: 'Not allowed in production' };
      }

      console.log('🧹 Resetting auth state (DEV only)...');
      
      // Clear AsyncStorage
      await AsyncStorage.clear();
      console.log('✅ AsyncStorage cleared');
      
      // Reset auth service
      authService.currentUser = null;
      authService.isAuthenticated = false;
      console.log('✅ Auth service reset');
      
      // Clear keychain
      const Keychain = require('react-native-keychain');
      await Keychain.resetInternetCredentials('expense_tracker_credentials');
      console.log('✅ Keychain cleared');
      
      console.log('🎉 Auth reset completed');
      return { success: true };
    } catch (error) {
      console.error('❌ Reset auth error:', error);
      return { success: false, error: error.message };
    }
  },

  // Test login
  async testLogin(email = 'admin@expense.com', password = 'Admin@123') {
    try {
      console.log('🧪 Testing login...');
      console.log('Email:', email);
      console.log('Password:', password);
      
      const result = await authService.login(email, password);
      
      if (result.success) {
        console.log('✅ Login successful:', result.user);
        await this.checkAuthState();
      } else {
        console.log('❌ Login failed:', result.error);
      }
      
      return result;
    } catch (error) {
      console.error('❌ Login test error:', error);
      return { success: false, error: error.message };
    }
  },

  // Create admin user manually
  async createAdminUser() {
    try {
      console.log('👤 Creating admin user...');
      
      const db = databaseManager.getDatabase();
      const { simpleHash } = require('./simpleHash');
      
      // Delete existing admin user
      await db.executeSql('DELETE FROM users WHERE email = ?', ['admin@expense.com']);
      
      // Create new admin user
      const hashedPassword = simpleHash('Admin@123');
      const [result] = await db.executeSql(
        'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
        ['admin@expense.com', hashedPassword, 'Admin User']
      );
      
      console.log('✅ Admin user created with ID:', result.insertId);
      return { success: true, userId: result.insertId };
    } catch (error) {
      console.error('❌ Create admin user error:', error);
      return { success: false, error: error.message };
    }
  }
};

// Make it available globally for debugging
global.debugAuth = debugAuth;
