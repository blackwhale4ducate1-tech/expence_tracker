import expenseService from '../services/ExpenseService';
import notesService from '../services/NotesService';
import skillsService from '../services/SkillsService';
import taskService from '../services/TaskService';
import { persistenceVerification } from './persistenceVerification';

/**
 * Comprehensive startup verification to ensure data persistence is working
 */
export const startupVerification = {
  
  /**
   * Verify all services can load their data
   */
  async verifyAllServices() {
    console.log('🔍 === STARTUP VERIFICATION ===');
    
    const results = {
      expenses: await this.verifyService('Expenses', expenseService, 'getAllExpenses'),
      notes: await this.verifyService('Notes', notesService, 'getAllNotes'),
      skills: await this.verifyService('Skills', skillsService, 'getAllSkills'),
      tasks: await this.verifyService('Tasks', taskService, 'getAllTasks')
    };

    // Log summary
    const successful = Object.values(results).filter(r => r.success).length;
    const total = Object.keys(results).length;
    
    console.log(`📊 Verification Summary: ${successful}/${total} services working`);
    
    if (successful === total) {
      console.log('✅ All services verified successfully');
    } else {
      console.log('⚠️ Some services have issues:');
      Object.entries(results).forEach(([name, result]) => {
        if (!result.success) {
          console.log(`  ❌ ${name}: ${result.error}`);
        }
      });
    }
    
    console.log('=== END STARTUP VERIFICATION ===');
    
    return {
      success: successful === total,
      results,
      summary: `${successful}/${total} services working`
    };
  },

  /**
   * Verify a single service
   */
  async verifyService(name, service, method) {
    try {
      console.log(`🔍 Verifying ${name} service...`);
      
      const result = await service[method]();
      
      if (result.success) {
        const dataKey = Object.keys(result).find(key => 
          Array.isArray(result[key]) && key !== 'success'
        );
        const count = dataKey ? result[dataKey].length : 0;
        
        console.log(`✅ ${name}: ${count} items loaded`);
        return {
          success: true,
          count,
          data: result
        };
      } else {
        console.log(`❌ ${name}: ${result.error}`);
        return {
          success: false,
          error: result.error
        };
      }
    } catch (error) {
      console.log(`💥 ${name}: Exception - ${error.message}`);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Test data persistence by adding test items
   */
  async testDataPersistence() {
    console.log('🧪 === PERSISTENCE TEST ===');
    
    const testResults = {};
    
    // Test expenses
    try {
      const testExpense = {
        title: 'Test Expense',
        amount: 10.00,
        date: new Date().toISOString().split('T')[0],
        category: 'Other',
        description: 'Test persistence',
        paymentMethod: 'Cash'
      };
      
      const addResult = await expenseService.addExpense(testExpense);
      if (addResult.success) {
        const loadResult = await expenseService.getAllExpenses();
        const found = loadResult.expenses.find(e => e.title === 'Test Expense');
        
        if (found) {
          await expenseService.deleteExpense(found.id);
          testResults.expenses = { success: true, message: 'Persistence test passed' };
        } else {
          testResults.expenses = { success: false, error: 'Test expense not found after save' };
        }
      } else {
        testResults.expenses = { success: false, error: addResult.error };
      }
    } catch (error) {
      testResults.expenses = { success: false, error: error.message };
    }

    // Test notes
    try {
      const testNote = {
        title: 'Test Note',
        content: 'Test persistence',
        category: 'General'
      };
      
      const addResult = await notesService.addNote(testNote);
      if (addResult.success) {
        const loadResult = await notesService.getAllNotes();
        const found = loadResult.notes.find(n => n.title === 'Test Note');
        
        if (found) {
          await notesService.deleteNote(found.id);
          testResults.notes = { success: true, message: 'Persistence test passed' };
        } else {
          testResults.notes = { success: false, error: 'Test note not found after save' };
        }
      } else {
        testResults.notes = { success: false, error: addResult.error };
      }
    } catch (error) {
      testResults.notes = { success: false, error: error.message };
    }

    // Log results
    Object.entries(testResults).forEach(([service, result]) => {
      if (result.success) {
        console.log(`✅ ${service}: ${result.message}`);
      } else {
        console.log(`❌ ${service}: ${result.error}`);
      }
    });

    console.log('=== END PERSISTENCE TEST ===');
    
    return testResults;
  },

  /**
   * Full diagnostic including storage verification
   */
  async fullDiagnostic() {
    console.log('🔬 === FULL DIAGNOSTIC ===');
    
    const results = {
      timestamp: new Date().toISOString(),
      storage: await persistenceVerification.checkAllStorageKeys(),
      services: await this.verifyAllServices(),
      persistence: await persistenceVerification.testPersistence()
    };

    console.log('📋 Diagnostic complete. Results available in console.');
    console.log('=== END FULL DIAGNOSTIC ===');
    
    return results;
  }
};

// Make available globally for debugging
if (__DEV__) {
  global.startupVerification = startupVerification;
}
