import AsyncStorage from '@react-native-async-storage/async-storage';
import expenseService from '../services/ExpenseService';
import notesService from '../services/NotesService';
import skillsService from '../services/SkillsService';
import taskService from '../services/TaskService';

/**
 * Comprehensive persistence test to verify all data survives app restart simulation
 */
export const persistenceTest = {
  
  /**
   * Run a complete persistence test
   */
  async runCompleteTest() {
    console.log('🧪 === COMPREHENSIVE PERSISTENCE TEST ===');
    
    try {
      // Step 1: Clear all existing data
      console.log('🧹 Step 1: Clearing all existing data...');
      await this.clearAllData();
      
      // Step 2: Add test data to all services
      console.log('📝 Step 2: Adding test data to all services...');
      const testData = await this.addTestData();
      
      // Step 3: Simulate app restart by clearing memory and reloading
      console.log('🔄 Step 3: Simulating app restart...');
      await this.simulateAppRestart();
      
      // Step 4: Verify all data persisted
      console.log('✅ Step 4: Verifying data persistence...');
      const verificationResults = await this.verifyDataPersistence(testData);
      
      // Step 5: Clean up test data
      console.log('🧹 Step 5: Cleaning up test data...');
      await this.cleanupTestData(testData);
      
      // Summary
      const allPassed = Object.values(verificationResults).every(result => result.success);
      
      console.log('📊 === TEST RESULTS ===');
      Object.entries(verificationResults).forEach(([service, result]) => {
        console.log(`${result.success ? '✅' : '❌'} ${service}: ${result.message}`);
      });
      
      console.log(`🎯 Overall Result: ${allPassed ? 'PASSED' : 'FAILED'}`);
      console.log('=== END PERSISTENCE TEST ===');
      
      return {
        success: allPassed,
        results: verificationResults,
        testData
      };
      
    } catch (error) {
      console.error('💥 Persistence test failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * Clear all data from all services
   */
  async clearAllData() {
    const keys = [
      '@expense_tracker_expenses',
      '@expense_tracker_notes',
      '@expense_tracker_skills',
      '@expense_tracker_practice_logs',
      '@expense_tracker_tasks'
    ];
    
    for (const key of keys) {
      await AsyncStorage.removeItem(key);
    }
    
    console.log('🗑️ All storage keys cleared');
  },

  /**
   * Add test data to all services
   */
  async addTestData() {
    const testData = {
      expenses: [],
      notes: [],
      skills: [],
      tasks: []
    };

    // Add test expense
    const expenseResult = await expenseService.addExpense({
      title: 'Test Expense Persistence',
      amount: 25.50,
      date: new Date().toISOString().split('T')[0],
      category: 'Food',
      description: 'Testing data persistence',
      paymentMethod: 'Card'
    });
    
    if (expenseResult.success) {
      testData.expenses.push(expenseResult.expense);
      console.log('✅ Test expense added');
    } else {
      console.log('❌ Failed to add test expense:', expenseResult.error);
    }

    // Add test note
    const noteResult = await notesService.addNote({
      title: 'Test Note Persistence',
      content: 'This note tests data persistence across app restarts',
      category: 'Testing'
    });
    
    if (noteResult.success) {
      testData.notes.push(noteResult.note);
      console.log('✅ Test note added');
    } else {
      console.log('❌ Failed to add test note:', noteResult.error);
    }

    // Add test skill
    const skillResult = await skillsService.addSkill({
      name: 'Test Skill Persistence',
      category: 'Testing',
      description: 'Testing skill data persistence',
      targetLevel: 'Advanced',
      currentLevel: 'Beginner'
    });
    
    if (skillResult.success) {
      testData.skills.push(skillResult.skill);
      console.log('✅ Test skill added');
    } else {
      console.log('❌ Failed to add test skill:', skillResult.error);
    }

    // Add test task
    const taskResult = await taskService.createTask({
      title: 'Test Task Persistence',
      description: 'Testing task data persistence',
      type: 'one-time',
      priority: 'Medium',
      due_date: new Date().toISOString().split('T')[0],
      category: 'Testing'
    });
    
    if (taskResult.success) {
      testData.tasks.push(taskResult.task);
      console.log('✅ Test task added');
    } else {
      console.log('❌ Failed to add test task:', taskResult.error);
    }

    return testData;
  },

  /**
   * Simulate app restart by clearing service memory and forcing reload
   */
  async simulateAppRestart() {
    // Clear service memory (simulate app restart)
    expenseService.expenses = [];
    notesService.notes = [];
    skillsService.skills = [];
    skillsService.practiceLogs = [];
    taskService.tasks = [];
    
    console.log('💭 Service memory cleared (simulating app restart)');
    
    // Wait a moment to simulate restart delay
    await new Promise(resolve => setTimeout(resolve, 100));
  },

  /**
   * Verify all test data persisted correctly
   */
  async verifyDataPersistence(originalTestData) {
    const results = {};

    // Verify expenses
    try {
      const expensesResult = await expenseService.getAllExpenses();
      if (expensesResult.success) {
        const testExpense = expensesResult.expenses.find(e => e.title === 'Test Expense Persistence');
        results.expenses = {
          success: !!testExpense,
          message: testExpense ? 
            `Found test expense with amount $${testExpense.amount}` : 
            'Test expense not found after restart'
        };
      } else {
        results.expenses = {
          success: false,
          message: `Failed to load expenses: ${expensesResult.error}`
        };
      }
    } catch (error) {
      results.expenses = {
        success: false,
        message: `Exception loading expenses: ${error.message}`
      };
    }

    // Verify notes
    try {
      const notesResult = await notesService.getAllNotes();
      if (notesResult.success) {
        const testNote = notesResult.notes.find(n => n.title === 'Test Note Persistence');
        results.notes = {
          success: !!testNote,
          message: testNote ? 
            `Found test note in category "${testNote.category}"` : 
            'Test note not found after restart'
        };
      } else {
        results.notes = {
          success: false,
          message: `Failed to load notes: ${notesResult.error}`
        };
      }
    } catch (error) {
      results.notes = {
        success: false,
        message: `Exception loading notes: ${error.message}`
      };
    }

    // Verify skills
    try {
      const skillsResult = await skillsService.getAllSkills();
      if (skillsResult.success) {
        const testSkill = skillsResult.skills.find(s => s.name === 'Test Skill Persistence');
        results.skills = {
          success: !!testSkill,
          message: testSkill ? 
            `Found test skill with level "${testSkill.currentLevel}"` : 
            'Test skill not found after restart'
        };
      } else {
        results.skills = {
          success: false,
          message: `Failed to load skills: ${skillsResult.error}`
        };
      }
    } catch (error) {
      results.skills = {
        success: false,
        message: `Exception loading skills: ${error.message}`
      };
    }

    // Verify tasks
    try {
      const tasksResult = await taskService.getAllTasks();
      if (tasksResult.success) {
        const testTask = tasksResult.tasks.find(t => t.title === 'Test Task Persistence');
        results.tasks = {
          success: !!testTask,
          message: testTask ? 
            `Found test task with priority "${testTask.priority}"` : 
            'Test task not found after restart'
        };
      } else {
        results.tasks = {
          success: false,
          message: `Failed to load tasks: ${tasksResult.error}`
        };
      }
    } catch (error) {
      results.tasks = {
        success: false,
        message: `Exception loading tasks: ${error.message}`
      };
    }

    return results;
  },

  /**
   * Clean up test data
   */
  async cleanupTestData(testData) {
    try {
      // Delete test items
      for (const expense of testData.expenses) {
        await expenseService.deleteExpense(expense.id);
      }
      
      for (const note of testData.notes) {
        await notesService.deleteNote(note.id);
      }
      
      for (const skill of testData.skills) {
        await skillsService.deleteSkill(skill.id);
      }
      
      for (const task of testData.tasks) {
        await taskService.deleteTask(task.id);
      }
      
      console.log('🧹 Test data cleaned up successfully');
    } catch (error) {
      console.warn('⚠️ Some test data may not have been cleaned up:', error.message);
    }
  },

  /**
   * Quick storage inspection
   */
  async inspectStorage() {
    console.log('🔍 === STORAGE INSPECTION ===');
    
    const keys = [
      '@expense_tracker_expenses',
      '@expense_tracker_notes',
      '@expense_tracker_skills',
      '@expense_tracker_practice_logs',
      '@expense_tracker_tasks'
    ];
    
    for (const key of keys) {
      try {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          const parsed = JSON.parse(data);
          const count = Array.isArray(parsed) ? parsed.length : 1;
          console.log(`📦 ${key}: ${count} items (${data.length} bytes)`);
        } else {
          console.log(`📦 ${key}: No data`);
        }
      } catch (error) {
        console.log(`📦 ${key}: Error - ${error.message}`);
      }
    }
    
    console.log('=== END STORAGE INSPECTION ===');
  }
};

// Make available globally for testing
if (__DEV__) {
  global.persistenceTest = persistenceTest;
}
