import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Enhanced persistence utilities with retry logic and error recovery
 */
export class PersistenceEnhancer {
  constructor(storageKey, serviceName) {
    this.storageKey = storageKey;
    this.serviceName = serviceName;
    this.retryAttempts = 3;
    this.retryDelay = 1000;
  }

  /**
   * Enhanced load with retry logic
   */
  async loadWithRetry() {
    let lastError;
    
    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        console.log(`📖 Loading ${this.serviceName} data (attempt ${attempt}/${this.retryAttempts})`);
        
        const storedData = await AsyncStorage.getItem(this.storageKey);
        
        if (storedData === null) {
          console.log(`ℹ️ No ${this.serviceName} data found in storage`);
          return {
            success: true,
            data: [],
            isEmpty: true
          };
        }

        const parsedData = JSON.parse(storedData);
        const dataArray = Array.isArray(parsedData) ? parsedData : [];
        
        console.log(`✅ Loaded ${dataArray.length} ${this.serviceName} items`);
        
        return {
          success: true,
          data: dataArray,
          isEmpty: dataArray.length === 0
        };
        
      } catch (error) {
        lastError = error;
        console.error(`❌ Failed to load ${this.serviceName} data (attempt ${attempt}):`, error);
        
        if (attempt < this.retryAttempts) {
          console.log(`⏳ Retrying in ${this.retryDelay}ms...`);
          await this.delay(this.retryDelay);
          this.retryDelay *= 2; // Exponential backoff
        }
      }
    }

    // All attempts failed
    console.error(`💥 All attempts to load ${this.serviceName} data failed:`, lastError);
    return {
      success: false,
      error: lastError.message,
      data: []
    };
  }

  /**
   * Enhanced save with retry logic and backup
   */
  async saveWithRetry(data) {
    // Create backup before saving
    await this.createBackup(data);
    
    let lastError;
    
    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        console.log(`💾 Saving ${data.length} ${this.serviceName} items (attempt ${attempt}/${this.retryAttempts})`);
        
        const jsonData = JSON.stringify(data);
        await AsyncStorage.setItem(this.storageKey, jsonData);
        
        // Verify the save
        const verification = await AsyncStorage.getItem(this.storageKey);
        if (verification === jsonData) {
          console.log(`✅ ${this.serviceName} data saved and verified successfully`);
          return { success: true };
        } else {
          throw new Error('Data verification failed after save');
        }
        
      } catch (error) {
        lastError = error;
        console.error(`❌ Failed to save ${this.serviceName} data (attempt ${attempt}):`, error);
        
        if (attempt < this.retryAttempts) {
          console.log(`⏳ Retrying save in ${this.retryDelay}ms...`);
          await this.delay(this.retryDelay);
        }
      }
    }

    // All attempts failed, try to restore from backup
    console.error(`💥 All save attempts failed, attempting backup restore...`);
    await this.restoreFromBackup();
    
    return {
      success: false,
      error: lastError.message
    };
  }

  /**
   * Create a backup of current data
   */
  async createBackup(data) {
    try {
      const backupKey = `${this.storageKey}_backup`;
      const backupData = {
        timestamp: new Date().toISOString(),
        data: data
      };
      await AsyncStorage.setItem(backupKey, JSON.stringify(backupData));
    } catch (error) {
      console.warn(`⚠️ Failed to create backup for ${this.serviceName}:`, error);
    }
  }

  /**
   * Restore from backup if available
   */
  async restoreFromBackup() {
    try {
      const backupKey = `${this.storageKey}_backup`;
      const backupData = await AsyncStorage.getItem(backupKey);
      
      if (backupData) {
        const parsed = JSON.parse(backupData);
        await AsyncStorage.setItem(this.storageKey, JSON.stringify(parsed.data));
        console.log(`🔄 Restored ${this.serviceName} data from backup`);
        return { success: true, data: parsed.data };
      }
    } catch (error) {
      console.error(`❌ Failed to restore ${this.serviceName} from backup:`, error);
    }
    
    return { success: false };
  }

  /**
   * Clear all data including backups
   */
  async clearAll() {
    try {
      await AsyncStorage.removeItem(this.storageKey);
      await AsyncStorage.removeItem(`${this.storageKey}_backup`);
      console.log(`🧹 Cleared all ${this.serviceName} data`);
      return { success: true };
    } catch (error) {
      console.error(`❌ Failed to clear ${this.serviceName} data:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get storage info
   */
  async getStorageInfo() {
    try {
      const data = await AsyncStorage.getItem(this.storageKey);
      const backup = await AsyncStorage.getItem(`${this.storageKey}_backup`);
      
      return {
        hasData: !!data,
        hasBackup: !!backup,
        dataSize: data ? data.length : 0,
        backupSize: backup ? backup.length : 0,
        itemCount: data ? JSON.parse(data).length : 0
      };
    } catch (error) {
      return {
        hasData: false,
        hasBackup: false,
        error: error.message
      };
    }
  }

  /**
   * Utility delay function
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Factory function to create enhanced persistence for services
 */
export function createEnhancedPersistence(storageKey, serviceName) {
  return new PersistenceEnhancer(storageKey, serviceName);
}
