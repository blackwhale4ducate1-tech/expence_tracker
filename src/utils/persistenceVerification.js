import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Utility to verify and debug data persistence across all modules
 */
export const persistenceVerification = {
  
  /**
   * Check all AsyncStorage keys and their data
   */
  async checkAllStorageKeys() {
    const keys = [
      '@expense_tracker_expenses',
      '@expense_tracker_notes', 
      '@expense_tracker_skills',
      '@expense_tracker_practice_logs',
      '@expense_tracker_tasks',
      'auth_token',
      'user_data',
      'theme'
    ];

    const results = {};
    
    for (const key of keys) {
      try {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          try {
            const parsed = JSON.parse(data);
            results[key] = {
              exists: true,
              type: Array.isArray(parsed) ? 'array' : typeof parsed,
              count: Array.isArray(parsed) ? parsed.length : 1,
              size: data.length,
              sample: Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : parsed
            };
          } catch (parseError) {
            results[key] = {
              exists: true,
              type: 'string',
              size: data.length,
              raw: data.substring(0, 100) + (data.length > 100 ? '...' : '')
            };
          }
        } else {
          results[key] = { exists: false };
        }
      } catch (error) {
        results[key] = { error: error.message };
      }
    }

    return results;
  },

  /**
   * Log storage status to console
   */
  async logStorageStatus() {
    console.log('📊 === STORAGE VERIFICATION ===');
    const results = await this.checkAllStorageKeys();
    
    Object.entries(results).forEach(([key, data]) => {
      if (data.exists) {
        console.log(`✅ ${key}: ${data.type} (${data.count || 1} items, ${data.size} bytes)`);
      } else if (data.error) {
        console.log(`❌ ${key}: ERROR - ${data.error}`);
      } else {
        console.log(`⚪ ${key}: Not found`);
      }
    });
    
    console.log('=== END STORAGE VERIFICATION ===');
    return results;
  },

  /**
   * Create a backup of all data
   */
  async createDataBackup() {
    try {
      const results = await this.checkAllStorageKeys();
      const backup = {
        timestamp: new Date().toISOString(),
        data: {}
      };

      for (const [key, info] of Object.entries(results)) {
        if (info.exists && !info.error) {
          backup.data[key] = await AsyncStorage.getItem(key);
        }
      }

      return {
        success: true,
        backup: JSON.stringify(backup, null, 2)
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Restore data from backup
   */
  async restoreFromBackup(backupString) {
    try {
      const backup = JSON.parse(backupString);
      
      for (const [key, value] of Object.entries(backup.data)) {
        await AsyncStorage.setItem(key, value);
      }

      return {
        success: true,
        restoredKeys: Object.keys(backup.data).length
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Test data persistence by adding test data and verifying it persists
   */
  async testPersistence() {
    const testKey = '@test_persistence_' + Date.now();
    const testData = {
      test: true,
      timestamp: new Date().toISOString(),
      data: [1, 2, 3, { nested: 'value' }]
    };

    try {
      // Write test data
      await AsyncStorage.setItem(testKey, JSON.stringify(testData));
      
      // Read it back immediately
      const retrieved = await AsyncStorage.getItem(testKey);
      const parsed = JSON.parse(retrieved);
      
      // Clean up
      await AsyncStorage.removeItem(testKey);
      
      // Verify data integrity
      const isValid = JSON.stringify(testData) === JSON.stringify(parsed);
      
      return {
        success: isValid,
        message: isValid ? 'Persistence test passed' : 'Data integrity check failed'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
};

// Make available globally for debugging
if (__DEV__) {
  global.persistenceVerification = persistenceVerification;
}
