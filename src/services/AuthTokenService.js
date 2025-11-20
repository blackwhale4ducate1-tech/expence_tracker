import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

class AuthTokenService {
  // Generate a simple token (in production, use proper JWT)
  generateToken(userId) {
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2);
    return `${userId}_${timestamp}_${randomString}`;
  }

  // Save token and user data
  async saveAuthData(token, userData) {
    try {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));
      console.log('✅ Auth data saved');
    } catch (error) {
      console.error('Error saving auth data:', error);
      throw error;
    }
  }

  // Get stored token
  async getToken() {
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      return token;
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  // Get stored user data
  async getUserData() {
    try {
      const userData = await AsyncStorage.getItem(USER_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error getting user data:', error);
      return null;
    }
  }

  // Validate token (simple validation - in production, verify with server)
  async validateToken(token) {
    if (!token) return false;
    
    try {
      const parts = token.split('_');
      if (parts.length !== 3) return false;
      
      const timestamp = parseInt(parts[1]);
      const now = Date.now();
      
      // Token expires after 30 days
      const thirtyDays = 30 * 24 * 60 * 60 * 1000;
      
      return (now - timestamp) < thirtyDays;
    } catch (error) {
      console.error('Error validating token:', error);
      return false;
    }
  }

  // Check if user is authenticated
  async isAuthenticated() {
    try {
      const token = await this.getToken();
      const userData = await this.getUserData();
      
      if (!token || !userData) {
        return { isAuthenticated: false, user: null };
      }
      
      const isValid = await this.validateToken(token);
      
      if (isValid) {
        return { isAuthenticated: true, user: userData };
      } else {
        // Token expired, clear data
        await this.clearAuthData();
        return { isAuthenticated: false, user: null };
      }
    } catch (error) {
      console.error('Error checking authentication:', error);
      return { isAuthenticated: false, user: null };
    }
  }

  // Clear all auth data
  async clearAuthData() {
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
      await AsyncStorage.removeItem(USER_KEY);
      console.log('✅ Auth data cleared');
    } catch (error) {
      console.error('Error clearing auth data:', error);
      throw error;
    }
  }

  // Refresh token (extend expiry)
  async refreshToken(userId) {
    try {
      const newToken = this.generateToken(userId);
      await AsyncStorage.setItem(TOKEN_KEY, newToken);
      return newToken;
    } catch (error) {
      console.error('Error refreshing token:', error);
      throw error;
    }
  }
}

export default new AuthTokenService();
