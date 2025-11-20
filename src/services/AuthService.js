import { simpleHash, verifyPassword } from '../utils/simpleHash';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import databaseManager from '../database/db';

class AuthService {
  constructor() {
    this.currentUser = null;
    this.isAuthenticated = false;
  }

  async initialize() {
    try {
      // Initialize database
      await databaseManager.initDatabase();
      
      // Check for stored session
      const storedUser = await AsyncStorage.getItem('currentUser');
      if (storedUser) {
        this.currentUser = JSON.parse(storedUser);
        this.isAuthenticated = true;
      }
      
      return this.isAuthenticated;
    } catch (error) {
      console.error('Auth service initialization failed:', error);
      return false;
    }
  }

  async login(email, password, rememberMe = false) {
    try {
      const db = databaseManager.getDatabase();
      
      // Get user from database
      const [results] = await db.executeSql(
        'SELECT id, email, password_hash, name, profile_picture FROM users WHERE email = ?',
        [email.toLowerCase()]
      );

      if (results.rows.length === 0) {
        throw new Error('Invalid email or password');
      }

      const user = results.rows.item(0);
      
      // Verify password
      if (!verifyPassword(password, user.password_hash)) {
        throw new Error('Invalid email or password');
      }

      // Create user session
      const userSession = {
        id: user.id,
        email: user.email,
        name: user.name,
        profile_picture: user.profile_picture,
        loginTime: new Date().toISOString()
      };

      this.currentUser = userSession;
      this.isAuthenticated = true;

      // Store session
      await AsyncStorage.setItem('currentUser', JSON.stringify(userSession));
      
      if (rememberMe) {
        await AsyncStorage.setItem('rememberMe', 'true');
        // Store credentials securely for biometric login
        await Keychain.setInternetCredentials(
          'expense_tracker_credentials',
          email,
          password
        );
      }

      return {
        success: true,
        user: userSession
      };
    } catch (error) {
      console.error('Login failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async logout() {
    try {
      this.currentUser = null;
      this.isAuthenticated = false;
      
      // Clear stored session
      await AsyncStorage.removeItem('currentUser');
      await AsyncStorage.removeItem('rememberMe');
      
      // Clear biometric credentials
      await Keychain.resetInternetCredentials('expense_tracker_credentials');
      
      return { success: true };
    } catch (error) {
      console.error('Logout failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async register(email, password, name) {
    try {
      const db = databaseManager.getDatabase();
      
      // Check if user already exists
      const [existingUser] = await db.executeSql(
        'SELECT id FROM users WHERE email = ?',
        [email.toLowerCase()]
      );

      if (existingUser.rows.length > 0) {
        throw new Error('User already exists with this email');
      }

      // Validate password
      if (!this.validatePassword(password)) {
        throw new Error('Password must be at least 8 characters with 1 uppercase, 1 number, and 1 special character');
      }

      // Hash password
      const hashedPassword = simpleHash(password);
      
      // Insert new user
      const [result] = await db.executeSql(
        'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
        [email.toLowerCase(), hashedPassword, name]
      );

      const userId = result.insertId;

      // Create default settings
      await db.executeSql(
        'INSERT INTO settings (user_id, theme, currency) VALUES (?, ?, ?)',
        [userId, 'system', 'USD']
      );

      return {
        success: true,
        message: 'Account created successfully'
      };
    } catch (error) {
      console.error('Registration failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async changePassword(currentPassword, newPassword) {
    try {
      if (!this.isAuthenticated || !this.currentUser) {
        throw new Error('User not authenticated');
      }

      const db = databaseManager.getDatabase();
      
      // Get current password hash
      const [results] = await db.executeSql(
        'SELECT password_hash FROM users WHERE id = ?',
        [this.currentUser.id]
      );

      if (results.rows.length === 0) {
        throw new Error('User not found');
      }

      const user = results.rows.item(0);
      
      // Verify current password
      if (!verifyPassword(currentPassword, user.password_hash)) {
        throw new Error('Current password is incorrect');
      }

      // Validate new password
      if (!this.validatePassword(newPassword)) {
        throw new Error('New password must be at least 8 characters with 1 uppercase, 1 number, and 1 special character');
      }

      // Hash new password
      const hashedNewPassword = simpleHash(newPassword);
      
      // Update password
      await db.executeSql(
        'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [hashedNewPassword, this.currentUser.id]
      );

      return {
        success: true,
        message: 'Password changed successfully'
      };
    } catch (error) {
      console.error('Password change failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async checkBiometricCredentials() {
    try {
      const credentials = await Keychain.getInternetCredentials('expense_tracker_credentials');
      if (credentials && credentials.username && credentials.password) {
        return {
          email: credentials.username,
          password: credentials.password
        };
      }
      return null;
    } catch (error) {
      console.error('Error checking biometric credentials:', error);
      return null;
    }
  }

  async loginWithBiometrics() {
    try {
      const credentials = await this.checkBiometricCredentials();
      if (!credentials) {
        throw new Error('No biometric credentials found');
      }

      return await this.login(credentials.email, credentials.password, true);
    } catch (error) {
      console.error('Biometric login failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  validatePassword(password) {
    // At least 8 characters, 1 uppercase, 1 number, 1 special character
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
  }

  getCurrentUser() {
    return this.currentUser;
  }

  isUserAuthenticated() {
    return this.isAuthenticated;
  }

  async updateProfile(updates) {
    try {
      if (!this.isAuthenticated || !this.currentUser) {
        throw new Error('User not authenticated');
      }

      const db = databaseManager.getDatabase();
      
      const updateFields = [];
      const updateValues = [];
      
      if (updates.name) {
        updateFields.push('name = ?');
        updateValues.push(updates.name);
      }
      
      if (updates.profile_picture) {
        updateFields.push('profile_picture = ?');
        updateValues.push(updates.profile_picture);
      }
      
      updateFields.push('updated_at = CURRENT_TIMESTAMP');
      updateValues.push(this.currentUser.id);
      
      await db.executeSql(
        `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );

      // Update current user session
      this.currentUser = { ...this.currentUser, ...updates };
      await AsyncStorage.setItem('currentUser', JSON.stringify(this.currentUser));

      return {
        success: true,
        user: this.currentUser
      };
    } catch (error) {
      console.error('Profile update failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async checkSession() {
    try {
      const storedUser = await AsyncStorage.getItem('currentUser');
      if (storedUser) {
        const user = JSON.parse(storedUser);
        
        // Check if session is still valid (optional: implement session timeout)
        const loginTime = new Date(user.loginTime);
        const now = new Date();
        const hoursDiff = (now - loginTime) / (1000 * 60 * 60);
        
        // Auto-logout after 24 hours of inactivity
        if (hoursDiff > 24) {
          await this.logout();
          return false;
        }
        
        this.currentUser = user;
        this.isAuthenticated = true;
        return true;
      }
      return false;
    } catch (error) {
      console.error('Session check failed:', error);
      return false;
    }
  }
}

// Export singleton instance
const authService = new AuthService();
export default authService;
