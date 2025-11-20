/**
 * StorageService.js
 * 
 * Comprehensive storage utility module for gym workout management app
 * Uses window.storage API for all data persistence operations
 * 
 * Key Naming Conventions:
 * - admin:credentials - Admin login credentials
 * - admin:session - Current session info
 * - app:theme - Theme preference (light/dark)
 * - app:initialized - First-time setup flag
 * - app:version - App version for migrations
 * - customers:index - Array of customer IDs
 * - customer:{id} - Individual customer data
 * - workout:{customerId}:{date} - Daily workout plan
 * - attendance:{customerId}:{date} - Attendance record
 * - fine:{customerId}:{date} - Fine record
 * - exercise:{exerciseId}:{date} - Exercise status
 * - exercises:library - Exercise templates
 * - timer:settings - Timer configuration
 * - template:{id} - Workout templates
 * - aggregate:{customerId}:{yearMonth} - Monthly statistics
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock window.storage API using AsyncStorage
const windowStorage = {
  async get(key) {
    try {
      const value = await AsyncStorage.getItem(key);
      return value ? { value } : null;
    } catch (error) {
      console.error('Storage get error:', error);
      throw error;
    }
  },

  async set(key, value) {
    try {
      await AsyncStorage.setItem(key, value);
      return true;
    } catch (error) {
      console.error('Storage set error:', error);
      return false;
    }
  },

  async delete(key) {
    try {
      await AsyncStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Storage delete error:', error);
      return false;
    }
  },

  async list(prefix) {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const matchingKeys = prefix ? allKeys.filter(key => key.startsWith(prefix)) : allKeys;
      return { keys: matchingKeys };
    } catch (error) {
      console.error('Storage list error:', error);
      return { keys: [] };
    }
  },

  async clear() {
    try {
      await AsyncStorage.clear();
      return true;
    } catch (error) {
      console.error('Storage clear error:', error);
      return false;
    }
  }
};

// Make it globally available
if (typeof window !== 'undefined') {
  window.storage = windowStorage;
}

/**
 * Storage Service Class
 * Provides high-level methods for data operations
 */
class StorageService {
  
  // ==================== ADMIN & APP SETTINGS ====================
  
  /**
   * Initialize app on first launch
   */
  static async initializeApp() {
    try {
      const initialized = await windowStorage.get('app:initialized');
      
      if (!initialized) {
        // First time setup
        const defaultAdmin = {
          username: 'admin',
          passwordHash: 'admin123', // In production, use proper hashing
          createdAt: new Date().toISOString(),
          isLoggedIn: false
        };
        
        await windowStorage.set('admin:credentials', JSON.stringify(defaultAdmin));
        await windowStorage.set('app:theme', 'light');
        await windowStorage.set('app:initialized', 'true');
        await windowStorage.set('app:version', '1.0.0');
        await windowStorage.set('customers:index', JSON.stringify([]));
        await windowStorage.set('exercises:library', JSON.stringify([]));
        
        console.log('App initialized successfully');
        return { success: true, firstTime: true };
      }
      
      return { success: true, firstTime: false };
    } catch (error) {
      console.error('Initialization error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get admin credentials
   */
  static async getAdminCredentials() {
    try {
      const result = await windowStorage.get('admin:credentials');
      return result ? JSON.parse(result.value) : null;
    } catch (error) {
      console.error('Get admin credentials error:', error);
      return null;
    }
  }

  /**
   * Update admin credentials
   */
  static async updateAdminCredentials(credentials) {
    try {
      const result = await windowStorage.set('admin:credentials', JSON.stringify(credentials));
      return { success: result };
    } catch (error) {
      console.error('Update admin credentials error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get/Set admin session
   */
  static async getAdminSession() {
    try {
      const result = await windowStorage.get('admin:session');
      return result ? JSON.parse(result.value) : null;
    } catch (error) {
      console.error('Get admin session error:', error);
      return null;
    }
  }

  static async setAdminSession(session) {
    try {
      const result = await windowStorage.set('admin:session', JSON.stringify(session));
      return { success: result };
    } catch (error) {
      console.error('Set admin session error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get/Set theme preference
   */
  static async getTheme() {
    try {
      const result = await windowStorage.get('app:theme');
      return result ? result.value : 'light';
    } catch (error) {
      console.error('Get theme error:', error);
      return 'light';
    }
  }

  static async setTheme(theme) {
    try {
      const result = await windowStorage.set('app:theme', theme);
      return { success: result };
    } catch (error) {
      console.error('Set theme error:', error);
      return { success: false, error: error.message };
    }
  }

  // ==================== CUSTOMER MANAGEMENT ====================

  /**
   * Get all customers
   */
  static async getAllCustomers() {
    try {
      const indexResult = await windowStorage.get('customers:index');
      if (!indexResult) return [];

      const customerIds = JSON.parse(indexResult.value);
      const customers = await Promise.all(
        customerIds.map(async (id) => {
          const result = await windowStorage.get(`customer:${id}`);
          return result ? JSON.parse(result.value) : null;
        })
      );

      return customers.filter(c => c !== null);
    } catch (error) {
      console.error('Get all customers error:', error);
      return [];
    }
  }

  /**
   * Get single customer by ID
   */
  static async getCustomer(customerId) {
    try {
      const result = await windowStorage.get(`customer:${customerId}`);
      return result ? JSON.parse(result.value) : null;
    } catch (error) {
      console.error('Get customer error:', error);
      return null;
    }
  }

  /**
   * Save customer (create or update)
   */
  static async saveCustomer(customer) {
    try {
      // Validate customer data
      if (!customer.id || !customer.name || !customer.contact) {
        throw new Error('Customer ID, name, and contact are required');
      }

      // Save customer data
      const result = await windowStorage.set(
        `customer:${customer.id}`,
        JSON.stringify(customer)
      );

      if (!result) {
        throw new Error('Failed to save customer');
      }

      // Update index
      const indexResult = await windowStorage.get('customers:index');
      const customerIds = indexResult ? JSON.parse(indexResult.value) : [];
      
      if (!customerIds.includes(customer.id)) {
        customerIds.push(customer.id);
        await windowStorage.set('customers:index', JSON.stringify(customerIds));
      }

      return { success: true, customer };
    } catch (error) {
      console.error('Save customer error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete customer and all related data
   */
  static async deleteCustomer(customerId) {
    try {
      // Delete customer
      await windowStorage.delete(`customer:${customerId}`);

      // Remove from index
      const indexResult = await windowStorage.get('customers:index');
      if (indexResult) {
        const customerIds = JSON.parse(indexResult.value);
        const updatedIds = customerIds.filter(id => id !== customerId);
        await windowStorage.set('customers:index', JSON.stringify(updatedIds));
      }

      // Delete related workouts
      const workoutKeys = await windowStorage.list(`workout:${customerId}`);
      for (const key of workoutKeys.keys) {
        await windowStorage.delete(key);
      }

      // Delete related attendance
      const attendanceKeys = await windowStorage.list(`attendance:${customerId}`);
      for (const key of attendanceKeys.keys) {
        await windowStorage.delete(key);
      }

      // Delete related fines
      const fineKeys = await windowStorage.list(`fine:${customerId}`);
      for (const key of fineKeys.keys) {
        await windowStorage.delete(key);
      }

      // Delete aggregates
      const aggregateKeys = await windowStorage.list(`aggregate:${customerId}`);
      for (const key of aggregateKeys.keys) {
        await windowStorage.delete(key);
      }

      return { success: true };
    } catch (error) {
      console.error('Delete customer error:', error);
      return { success: false, error: error.message };
    }
  }

  // ==================== WORKOUT MANAGEMENT ====================

  /**
   * Get workout plan for a specific date and customer
   */
  static async getWorkout(customerId, date) {
    try {
      const result = await windowStorage.get(`workout:${customerId}:${date}`);
      return result ? JSON.parse(result.value) : null;
    } catch (error) {
      console.error('Get workout error:', error);
      return null;
    }
  }

  /**
   * Save workout plan
   */
  static async saveWorkout(customerId, date, workoutData) {
    try {
      const workout = {
        customerId,
        date,
        ...workoutData,
        updatedAt: new Date().toISOString()
      };

      const result = await windowStorage.set(
        `workout:${customerId}:${date}`,
        JSON.stringify(workout)
      );

      return { success: result, workout };
    } catch (error) {
      console.error('Save workout error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all workouts for a customer in a date range
   */
  static async getWorkoutsInRange(customerId, startDate, endDate) {
    try {
      const workoutKeys = await windowStorage.list(`workout:${customerId}`);
      const workouts = [];

      for (const key of workoutKeys.keys) {
        const result = await windowStorage.get(key);
        if (result) {
          const workout = JSON.parse(result.value);
          if (workout.date >= startDate && workout.date <= endDate) {
            workouts.push(workout);
          }
        }
      }

      return workouts.sort((a, b) => a.date.localeCompare(b.date));
    } catch (error) {
      console.error('Get workouts in range error:', error);
      return [];
    }
  }

  /**
   * Delete workout
   */
  static async deleteWorkout(customerId, date) {
    try {
      await windowStorage.delete(`workout:${customerId}:${date}`);
      return { success: true };
    } catch (error) {
      console.error('Delete workout error:', error);
      return { success: false, error: error.message };
    }
  }

  // ==================== ATTENDANCE MANAGEMENT ====================

  /**
   * Get attendance record
   */
  static async getAttendance(customerId, date) {
    try {
      const result = await windowStorage.get(`attendance:${customerId}:${date}`);
      return result ? JSON.parse(result.value) : null;
    } catch (error) {
      console.error('Get attendance error:', error);
      return null;
    }
  }

  /**
   * Save attendance record
   */
  static async saveAttendance(customerId, date, attendanceData) {
    try {
      const attendance = {
        customerId,
        date,
        ...attendanceData,
        markedAt: new Date().toISOString()
      };

      const result = await windowStorage.set(
        `attendance:${customerId}:${date}`,
        JSON.stringify(attendance)
      );

      return { success: result, attendance };
    } catch (error) {
      console.error('Save attendance error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get attendance records in date range
   */
  static async getAttendanceInRange(customerId, startDate, endDate) {
    try {
      const attendanceKeys = await windowStorage.list(`attendance:${customerId}`);
      const records = [];

      for (const key of attendanceKeys.keys) {
        const result = await windowStorage.get(key);
        if (result) {
          const record = JSON.parse(result.value);
          if (record.date >= startDate && record.date <= endDate) {
            records.push(record);
          }
        }
      }

      return records.sort((a, b) => a.date.localeCompare(b.date));
    } catch (error) {
      console.error('Get attendance in range error:', error);
      return [];
    }
  }

  // ==================== FINE MANAGEMENT ====================

  /**
   * Get fine record
   */
  static async getFine(customerId, date) {
    try {
      const result = await windowStorage.get(`fine:${customerId}:${date}`);
      return result ? JSON.parse(result.value) : null;
    } catch (error) {
      console.error('Get fine error:', error);
      return null;
    }
  }

  /**
   * Save fine record
   */
  static async saveFine(customerId, date, fineData) {
    try {
      const fine = {
        customerId,
        date,
        ...fineData,
        createdAt: new Date().toISOString()
      };

      const result = await windowStorage.set(
        `fine:${customerId}:${date}`,
        JSON.stringify(fine)
      );

      return { success: result, fine };
    } catch (error) {
      console.error('Save fine error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get customer fines
   */
  static async getCustomerFines(customerId) {
    try {
      const fineKeys = await windowStorage.list(`fine:${customerId}`);
      const fines = [];

      for (const key of fineKeys) {
        const result = await windowStorage.get(key);
        if (result) {
          fines.push(JSON.parse(result.value));
        }
      }

      return fines.sort((a, b) => new Date(b.date) - new Date(a.date));
    } catch (error) {
      console.error('Get customer fines error:', error);
      return [];
    }
  }

  /**
   * Get customer fines in date range
   */
  static async getCustomerFinesInRange(customerId, startDate, endDate) {
    try {
      const allFines = await this.getCustomerFines(customerId);
      return allFines.filter(fine => 
        fine.date >= startDate && fine.date <= endDate
      );
    } catch (error) {
      console.error('Get customer fines in range error:', error);
      return [];
    }
  }

  /**
   * Delete fine record
   */
  static async deleteFine(customerId, date, fineId) {
    try {
      const result = await windowStorage.delete(`fine:${customerId}:${date}`);
      return { success: result };
    } catch (error) {
      console.error('Delete fine error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all fines for all customers in date range
   */
  static async getAllFinesInRange(startDate, endDate) {
    try {
      const customers = await this.getAllCustomers();
      const allFines = [];

      for (const customer of customers) {
        const customerFines = await this.getCustomerFinesInRange(customer.id, startDate, endDate);
        const finesWithCustomer = customerFines.map(fine => ({
          ...fine,
          customerName: customer.name
        }));
        allFines.push(...finesWithCustomer);
      }

      return allFines.sort((a, b) => new Date(b.date) - new Date(a.date));
    } catch (error) {
      console.error('Get all fines in range error:', error);
      return [];
    }
  }
  static async getExerciseLibrary() {
    try {
      const result = await windowStorage.get('exercises:library');
      return result ? JSON.parse(result.value) : [];
    } catch (error) {
      console.error('Get exercise library error:', error);
      return [];
    }
  }

  /**
   * Save exercise library
   */
  static async saveExerciseLibrary(exercises) {
    try {
      const result = await windowStorage.set(
        'exercises:library',
        JSON.stringify(exercises)
      );
      return { success: result };
    } catch (error) {
      console.error('Save exercise library error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Add exercise to library
   */
  static async addExerciseToLibrary(exercise) {
    try {
      const library = await this.getExerciseLibrary();
      library.push(exercise);
      return await this.saveExerciseLibrary(library);
    } catch (error) {
      console.error('Add exercise error:', error);
      return { success: false, error: error.message };
    }
  }

  // ==================== TIMER SETTINGS ====================

  /**
   * Get timer settings
   */
  static async getTimerSettings() {
    try {
      const result = await windowStorage.get('timer:settings');
      return result ? JSON.parse(result.value) : {
        workDuration: 60,
        restDuration: 20,
        repetitions: 10,
        selectedSound: null,
        vibrationEnabled: true,
        warningBeepEnabled: true
      };
    } catch (error) {
      console.error('Get timer settings error:', error);
      return null;
    }
  }

  /**
   * Save timer settings
   */
  static async saveTimerSettings(settings) {
    try {
      const result = await windowStorage.set(
        'timer:settings',
        JSON.stringify(settings)
      );
      return { success: result };
    } catch (error) {
      console.error('Save timer settings error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get custom alarm tones
   */
  static async getCustomAlarmTones() {
    try {
      const result = await windowStorage.get('timer:custom_tones');
      return result ? JSON.parse(result.value) : [];
    } catch (error) {
      console.error('Get custom alarm tones error:', error);
      return [];
    }
  }

  /**
   * Save custom alarm tones
   */
  static async saveCustomAlarmTones(tones) {
    try {
      const result = await windowStorage.set(
        'timer:custom_tones',
        JSON.stringify(tones)
      );
      return { success: result };
    } catch (error) {
      console.error('Save custom alarm tones error:', error);
      return { success: false, error: error.message };
    }
  }

  // ==================== EXERCISE LIBRARY ====================

  /**
   * Get common exercises library
   */
  static async getCommonExercises() {
    try {
      const result = await windowStorage.get('exercises:common');
      return result ? JSON.parse(result.value) : [];
    } catch (error) {
      console.error('Get common exercises error:', error);
      return [];
    }
  }

  /**
   * Save common exercise
   */
  static async saveCommonExercise(exercise) {
    try {
      const exercises = await this.getCommonExercises();
      const existingIndex = exercises.findIndex(e => e.id === exercise.id);
      
      if (existingIndex >= 0) {
        exercises[existingIndex] = exercise;
      } else {
        exercises.push(exercise);
      }

      const result = await windowStorage.set('exercises:common', JSON.stringify(exercises));
      return { success: result, exercise };
    } catch (error) {
      console.error('Save common exercise error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get user-specific exercises
   */
  static async getUserExercises(customerId) {
    try {
      const result = await windowStorage.get(`exercises:user:${customerId}`);
      return result ? JSON.parse(result.value) : [];
    } catch (error) {
      console.error('Get user exercises error:', error);
      return [];
    }
  }

  /**
   * Save user-specific exercise
   */
  static async saveUserExercise(customerId, exercise) {
    try {
      const exercises = await this.getUserExercises(customerId);
      const existingIndex = exercises.findIndex(e => e.id === exercise.id);
      
      if (existingIndex >= 0) {
        exercises[existingIndex] = exercise;
      } else {
        exercises.push(exercise);
      }

      const result = await windowStorage.set(`exercises:user:${customerId}`, JSON.stringify(exercises));
      return { success: result, exercise };
    } catch (error) {
      console.error('Save user exercise error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get exercise status for specific user and date
   */
  static async getExerciseStatus(customerId, exerciseId, date) {
    try {
      const result = await windowStorage.get(`exercise:status:${customerId}:${exerciseId}:${date}`);
      return result ? JSON.parse(result.value) : { status: 'pending' };
    } catch (error) {
      console.error('Get exercise status error:', error);
      return { status: 'pending' };
    }
  }

  /**
   * Save exercise status for specific user and date
   */
  static async saveExerciseStatus(customerId, exerciseId, date, status) {
    try {
      const statusData = {
        customerId,
        exerciseId,
        date,
        status,
        completedAt: status === 'completed' ? new Date().toISOString() : null,
        updatedAt: new Date().toISOString()
      };

      const result = await windowStorage.set(
        `exercise:status:${customerId}:${exerciseId}:${date}`,
        JSON.stringify(statusData)
      );
      return { success: result, statusData };
    } catch (error) {
      console.error('Save exercise status error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all exercises (common + user-specific) for a customer
   */
  static async getAllExercisesForCustomer(customerId) {
    try {
      const commonExercises = await this.getCommonExercises();
      const userExercises = await this.getUserExercises(customerId);
      
      return [
        ...commonExercises.map(e => ({ ...e, type: 'common' })),
        ...userExercises.map(e => ({ ...e, type: 'user' }))
      ];
    } catch (error) {
      console.error('Get all exercises for customer error:', error);
      return [];
    }
  }

  // ==================== WORKOUT TEMPLATES ====================

  /**
   * Get all workout templates
   */
  static async getWorkoutTemplates() {
    try {
      const templateKeys = await windowStorage.list('template:');
      const templates = [];

      for (const key of templateKeys.keys) {
        const result = await windowStorage.get(key);
        if (result) {
          templates.push(JSON.parse(result.value));
        }
      }

      return templates;
    } catch (error) {
      console.error('Get workout templates error:', error);
      return [];
    }
  }

  /**
   * Save workout template
   */
  static async saveWorkoutTemplate(template) {
    try {
      const result = await windowStorage.set(
        `template:${template.id}`,
        JSON.stringify(template)
      );
      return { success: result, template };
    } catch (error) {
      console.error('Save workout template error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete workout template
   */
  static async deleteWorkoutTemplate(templateId) {
    try {
      await windowStorage.delete(`template:${templateId}`);
      return { success: true };
    } catch (error) {
      console.error('Delete workout template error:', error);
      return { success: false, error: error.message };
    }
  }

  // ==================== BACKUP & RESTORE ====================

  /**
   * Export all data as JSON
   */
  static async exportAllData() {
    try {
      const allKeys = await windowStorage.list('');
      const backup = {};

      for (const key of allKeys.keys) {
        const result = await windowStorage.get(key);
        if (result) {
          backup[key] = result.value;
        }
      }

      return {
        success: true,
        data: backup,
        exportDate: new Date().toISOString(),
        version: '1.0.0'
      };
    } catch (error) {
      console.error('Export data error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Import data from backup
   */
  static async importData(backupData) {
    try {
      let imported = 0;
      let failed = 0;

      for (const [key, value] of Object.entries(backupData)) {
        const result = await windowStorage.set(key, value);
        if (result) {
          imported++;
        } else {
          failed++;
        }
      }

      return { success: true, imported, failed };
    } catch (error) {
      console.error('Import data error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Clear all data (reset app)
   */
  static async clearAllData() {
    try {
      await windowStorage.clear();
      await this.initializeApp();
      return { success: true };
    } catch (error) {
      console.error('Clear all data error:', error);
      return { success: false, error: error.message };
    }
  }

  // ==================== REPORTING & ANALYTICS ====================

  /**
   * Get monthly aggregate data for a customer
   */
  static async getMonthlyAggregate(customerId, yearMonth) {
    try {
      const result = await windowStorage.get(`aggregate:${customerId}:${yearMonth}`);
      return result ? JSON.parse(result.value) : null;
    } catch (error) {
      console.error('Get monthly aggregate error:', error);
      return null;
    }
  }

  /**
   * Calculate and save monthly aggregate
   */
  static async calculateMonthlyAggregate(customerId, yearMonth) {
    try {
      const startDate = `${yearMonth}-01`;
      const endDate = `${yearMonth}-31`;

      const workouts = await this.getWorkoutsInRange(customerId, startDate, endDate);
      const attendance = await this.getAttendanceInRange(customerId, startDate, endDate);
      const fines = await this.getCustomerFines(customerId);

      const monthFines = fines.filter(f => f.date.startsWith(yearMonth));

      const aggregate = {
        customerId,
        yearMonth,
        totalWorkouts: workouts.length,
        completedWorkouts: workouts.filter(w => w.completionPercentage === 100).length,
        totalAttendance: attendance.length,
        presentCount: attendance.filter(a => a.status === 'present').length,
        lateCount: attendance.filter(a => a.status === 'late').length,
        absentCount: attendance.filter(a => a.status === 'absent').length,
        totalFines: monthFines.reduce((sum, f) => sum + (f.amount || 0), 0),
        paidFines: monthFines.filter(f => f.isPaid).reduce((sum, f) => sum + (f.amount || 0), 0),
        exerciseStats: this._calculateExerciseStats(workouts),
        calculatedAt: new Date().toISOString()
      };

      await windowStorage.set(
        `aggregate:${customerId}:${yearMonth}`,
        JSON.stringify(aggregate)
      );

      return { success: true, aggregate };
    } catch (error) {
      console.error('Calculate monthly aggregate error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Helper: Calculate exercise statistics
   */
  static _calculateExerciseStats(workouts) {
    const stats = {};

    workouts.forEach(workout => {
      if (workout.exercises) {
        workout.exercises.forEach(exercise => {
          if (!stats[exercise.name]) {
            stats[exercise.name] = {
              count: 0,
              completed: 0,
              skipped: 0,
              totalSets: 0,
              totalReps: 0
            };
          }

          stats[exercise.name].count++;
          if (exercise.status === 'completed') stats[exercise.name].completed++;
          if (exercise.status === 'skipped') stats[exercise.name].skipped++;
          stats[exercise.name].totalSets += exercise.sets || 0;
          stats[exercise.name].totalReps += exercise.reps || 0;
        });
      }
    });

    return stats;
  }
}

export default StorageService;
