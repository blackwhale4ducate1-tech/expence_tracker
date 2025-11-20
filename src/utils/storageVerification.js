import AsyncStorage from '@react-native-async-storage/async-storage';
import taskService from '../services/TaskService';
import notesService from '../services/NotesService';
import skillsService from '../services/SkillsService';
import expenseService from '../services/ExpenseService';

/**
 * Comprehensive storage verification utility
 * Tests all AsyncStorage services to ensure data persistence works correctly
 */

export const verifyStoragePersistence = async () => {
  console.log('🔍 Starting storage persistence verification...');
  
  const results = {
    tasks: { success: false, error: null },
    notes: { success: false, error: null },
    skills: { success: false, error: null },
    expenses: { success: false, error: null },
    overall: false
  };

  try {
    // Test Tasks Service
    console.log('📝 Testing Tasks Service...');
    const testTask = {
      title: 'Test Task',
      description: 'This is a test task for verification',
      type: 'one-time',
      priority: 'Medium',
      category: 'Testing',
      due_date: new Date().toISOString().split('T')[0]
    };

    const taskResult = await taskService.createTask('test-user', testTask);
    if (taskResult.success) {
      const loadResult = await taskService.getAllTasks('test-user');
      if (loadResult.success && loadResult.tasks.length > 0) {
        await taskService.deleteTask(taskResult.taskId);
        results.tasks.success = true;
        console.log('✅ Tasks Service: PASSED');
      } else {
        results.tasks.error = 'Failed to load tasks after creation';
        console.log('❌ Tasks Service: FAILED - Could not load tasks');
      }
    } else {
      results.tasks.error = taskResult.error;
      console.log('❌ Tasks Service: FAILED -', taskResult.error);
    }

    // Test Notes Service
    console.log('📓 Testing Notes Service...');
    const testNote = {
      title: 'Test Note',
      content: 'This is a test note for verification',
      category: 'Testing',
      mood: '🧪'
    };

    const noteResult = await notesService.addNote(testNote);
    if (noteResult.success) {
      const loadNotesResult = await notesService.getAllNotes();
      if (loadNotesResult.success && loadNotesResult.notes.length > 0) {
        await notesService.deleteNote(noteResult.note.id);
        results.notes.success = true;
        console.log('✅ Notes Service: PASSED');
      } else {
        results.notes.error = 'Failed to load notes after creation';
        console.log('❌ Notes Service: FAILED - Could not load notes');
      }
    } else {
      results.notes.error = noteResult.error;
      console.log('❌ Notes Service: FAILED -', noteResult.error);
    }

    // Test Skills Service
    console.log('🎯 Testing Skills Service...');
    const testSkill = {
      name: 'Test Skill',
      category: 'Testing',
      description: 'This is a test skill for verification',
      currentLevel: 'Beginner',
      targetLevel: 'Intermediate',
      targetHours: 100
    };

    const skillResult = await skillsService.addSkill(testSkill);
    if (skillResult.success) {
      const loadSkillsResult = await skillsService.getAllSkills();
      if (loadSkillsResult.success && loadSkillsResult.skills.length > 0) {
        await skillsService.deleteSkill(skillResult.skill.id);
        results.skills.success = true;
        console.log('✅ Skills Service: PASSED');
      } else {
        results.skills.error = 'Failed to load skills after creation';
        console.log('❌ Skills Service: FAILED - Could not load skills');
      }
    } else {
      results.skills.error = skillResult.error;
      console.log('❌ Skills Service: FAILED -', skillResult.error);
    }

    // Test Expenses Service
    console.log('💰 Testing Expenses Service...');
    const testExpense = {
      title: 'Test Expense',
      amount: 10.50,
      date: new Date().toISOString().split('T')[0],
      category: 'Testing',
      description: 'This is a test expense for verification',
      paymentMethod: 'Cash'
    };

    const expenseResult = await expenseService.addExpense(testExpense);
    if (expenseResult.success) {
      const loadExpensesResult = await expenseService.getAllExpenses();
      if (loadExpensesResult.success && loadExpensesResult.expenses.length > 0) {
        await expenseService.deleteExpense(expenseResult.expense.id);
        results.expenses.success = true;
        console.log('✅ Expenses Service: PASSED');
      } else {
        results.expenses.error = 'Failed to load expenses after creation';
        console.log('❌ Expenses Service: FAILED - Could not load expenses');
      }
    } else {
      results.expenses.error = expenseResult.error;
      console.log('❌ Expenses Service: FAILED -', expenseResult.error);
    }

    // Overall result
    results.overall = results.tasks.success && results.notes.success && 
                     results.skills.success && results.expenses.success;

    if (results.overall) {
      console.log('🎉 ALL STORAGE SERVICES WORKING CORRECTLY!');
    } else {
      console.log('⚠️ Some storage services have issues. Check individual results.');
    }

  } catch (error) {
    console.error('❌ Storage verification failed with error:', error);
    results.overall = false;
  }

  return results;
};

export const clearAllStorageData = async () => {
  console.log('🧹 Clearing all storage data...');
  
  try {
    await taskService.clearAllTasks();
    await notesService.clearAllNotes();
    await skillsService.clearAllData();
    await expenseService.clearAllExpenses();
    
    console.log('✅ All storage data cleared successfully');
    return { success: true };
  } catch (error) {
    console.error('❌ Failed to clear storage data:', error);
    return { success: false, error: error.message };
  }
};

export const getStorageInfo = async () => {
  console.log('📊 Getting storage information...');
  
  try {
    const tasksResult = await taskService.getAllTasks('current-user');
    const notesResult = await notesService.getAllNotes();
    const skillsResult = await skillsService.getAllSkills();
    const expensesResult = await expenseService.getAllExpenses();

    const info = {
      tasks: {
        count: tasksResult.success ? tasksResult.tasks.length : 0,
        status: tasksResult.success ? 'OK' : 'ERROR'
      },
      notes: {
        count: notesResult.success ? notesResult.notes.length : 0,
        status: notesResult.success ? 'OK' : 'ERROR'
      },
      skills: {
        count: skillsResult.success ? skillsResult.skills.length : 0,
        status: skillsResult.success ? 'OK' : 'ERROR'
      },
      expenses: {
        count: expensesResult.success ? expensesResult.expenses.length : 0,
        status: expensesResult.success ? 'OK' : 'ERROR'
      }
    };

    console.log('📊 Storage Info:', info);
    return info;
  } catch (error) {
    console.error('❌ Failed to get storage info:', error);
    return null;
  }
};

export const initializeStorageServices = async () => {
  console.log('🚀 Initializing storage services...');
  
  try {
    // Load initial data for all services to ensure they're ready
    await taskService.loadTasks();
    await notesService.loadNotes();
    await skillsService.loadSkills();
    await skillsService.loadPracticeLogs();
    await expenseService.loadExpenses();
    
    console.log('✅ All storage services initialized successfully');
    return { success: true };
  } catch (error) {
    console.error('❌ Failed to initialize storage services:', error);
    return { success: false, error: error.message };
  }
};
