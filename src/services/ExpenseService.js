import AsyncStorage from '@react-native-async-storage/async-storage';
import { createEnhancedPersistence } from '../utils/persistenceEnhancer';

const STORAGE_KEY = '@expense_tracker_expenses';

class ExpenseService {
  constructor() {
    this.expenses = [];
    this.persistence = createEnhancedPersistence(STORAGE_KEY, 'Expenses');
  }

  // Generate unique ID for expenses
  generateId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  // Load all expenses from AsyncStorage
  async loadExpenses() {
    const result = await this.persistence.loadWithRetry();
    
    if (result.success) {
      this.expenses = result.data;
      return {
        success: true,
        expenses: this.expenses
      };
    } else {
      this.expenses = [];
      return {
        success: false,
        error: result.error,
        expenses: []
      };
    }
  }

  // Save all expenses to AsyncStorage
  async saveExpenses() {
    return await this.persistence.saveWithRetry(this.expenses);
  }

  // Get all expenses
  async getAllExpenses() {
    try {
      // Always load from storage to ensure we have the latest data
      await this.loadExpenses();
      
      // Sort expenses by date (newest first)
      const sortedExpenses = [...this.expenses].sort((a, b) => 
        new Date(b.date) - new Date(a.date)
      );
      
      return {
        success: true,
        expenses: sortedExpenses
      };
    } catch (error) {
      console.error('Error getting expenses:', error);
      return {
        success: false,
        error: error.message,
        expenses: []
      };
    }
  }

  // Add new expense
  async addExpense(expenseData) {
    try {
      // Validate required fields
      if (!expenseData.title || !expenseData.amount || !expenseData.date) {
        return {
          success: false,
          error: 'Title, amount, and date are required'
        };
      }

      // Create new expense object
      const newExpense = {
        id: this.generateId(),
        title: expenseData.title.trim(),
        amount: parseFloat(expenseData.amount),
        date: expenseData.date,
        category: expenseData.category || 'Other',
        description: expenseData.description || '',
        paymentMethod: expenseData.paymentMethod || 'Cash',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Load current expenses first
      await this.loadExpenses();
      
      // Add new expense
      this.expenses.push(newExpense);
      
      // Save to storage
      const saveResult = await this.saveExpenses();
      
      if (saveResult.success) {
        console.log('New expense added:', newExpense.title, `$${newExpense.amount}`);
        return {
          success: true,
          expense: newExpense,
          message: 'Expense added successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error adding expense:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Update existing expense
  async updateExpense(expenseId, updatedData) {
    try {
      // Load current expenses first
      await this.loadExpenses();
      
      const expenseIndex = this.expenses.findIndex(expense => expense.id === expenseId);
      
      if (expenseIndex === -1) {
        return {
          success: false,
          error: 'Expense not found'
        };
      }

      // Update expense
      this.expenses[expenseIndex] = {
        ...this.expenses[expenseIndex],
        ...updatedData,
        updatedAt: new Date().toISOString()
      };

      // Save to storage
      const saveResult = await this.saveExpenses();
      
      if (saveResult.success) {
        console.log('Expense updated:', this.expenses[expenseIndex].title);
        return {
          success: true,
          expense: this.expenses[expenseIndex],
          message: 'Expense updated successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error updating expense:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Delete expense
  async deleteExpense(expenseId) {
    try {
      // Load current expenses first
      await this.loadExpenses();
      
      const expenseIndex = this.expenses.findIndex(expense => expense.id === expenseId);
      
      if (expenseIndex === -1) {
        return {
          success: false,
          error: 'Expense not found'
        };
      }

      const deletedExpense = this.expenses[expenseIndex];
      
      // Remove expense
      this.expenses.splice(expenseIndex, 1);
      
      // Save to storage
      const saveResult = await this.saveExpenses();
      
      if (saveResult.success) {
        console.log('Expense deleted:', deletedExpense.title);
        return {
          success: true,
          message: 'Expense deleted successfully'
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error deleting expense:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get expense by ID
  async getExpenseById(expenseId) {
    try {
      await this.loadExpenses();
      
      const expense = this.expenses.find(expense => expense.id === expenseId);
      
      if (!expense) {
        return {
          success: false,
          error: 'Expense not found'
        };
      }

      return {
        success: true,
        expense
      };
    } catch (error) {
      console.error('Error getting expense by ID:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get expenses by category
  async getExpensesByCategory(category) {
    try {
      const result = await this.getAllExpenses();
      if (!result.success) return result;

      const filteredExpenses = result.expenses.filter(
        expense => expense.category.toLowerCase() === category.toLowerCase()
      );

      return {
        success: true,
        expenses: filteredExpenses
      };
    } catch (error) {
      console.error('Error getting expenses by category:', error);
      return {
        success: false,
        error: error.message,
        expenses: []
      };
    }
  }

  // Get expenses by date range
  async getExpensesByDateRange(startDate, endDate) {
    try {
      const result = await this.getAllExpenses();
      if (!result.success) return result;

      const start = new Date(startDate);
      const end = new Date(endDate);

      const filteredExpenses = result.expenses.filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate >= start && expenseDate <= end;
      });

      return {
        success: true,
        expenses: filteredExpenses
      };
    } catch (error) {
      console.error('Error getting expenses by date range:', error);
      return {
        success: false,
        error: error.message,
        expenses: []
      };
    }
  }

  // Get expense statistics
  async getExpenseStatistics() {
    try {
      const result = await this.getAllExpenses();
      if (!result.success) return result;

      const expenses = result.expenses;
      
      if (expenses.length === 0) {
        return {
          success: true,
          statistics: {
            totalExpenses: 0,
            totalAmount: 0,
            averageAmount: 0,
            categoriesCount: 0,
            categories: {}
          }
        };
      }

      const totalAmount = expenses.reduce((sum, expense) => sum + expense.amount, 0);
      const averageAmount = totalAmount / expenses.length;
      
      // Group by categories
      const categories = expenses.reduce((acc, expense) => {
        const category = expense.category;
        if (!acc[category]) {
          acc[category] = {
            count: 0,
            total: 0
          };
        }
        acc[category].count += 1;
        acc[category].total += expense.amount;
        return acc;
      }, {});

      return {
        success: true,
        statistics: {
          totalExpenses: expenses.length,
          totalAmount: Math.round(totalAmount * 100) / 100,
          averageAmount: Math.round(averageAmount * 100) / 100,
          categoriesCount: Object.keys(categories).length,
          categories
        }
      };
    } catch (error) {
      console.error('Error getting expense statistics:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Clear all expenses (for testing or reset)
  async clearAllExpenses() {
    try {
      this.expenses = [];
      await AsyncStorage.removeItem(STORAGE_KEY);
      console.log('All expenses cleared');
      return {
        success: true,
        message: 'All expenses cleared successfully'
      };
    } catch (error) {
      console.error('Error clearing expenses:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Export expenses as JSON string (for backup)
  async exportExpenses() {
    try {
      const result = await this.getAllExpenses();
      if (!result.success) return result;

      return {
        success: true,
        data: JSON.stringify(result.expenses, null, 2)
      };
    } catch (error) {
      console.error('Error exporting expenses:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Import expenses from JSON string (for restore)
  async importExpenses(jsonData) {
    try {
      const importedExpenses = JSON.parse(jsonData);
      
      if (!Array.isArray(importedExpenses)) {
        return {
          success: false,
          error: 'Invalid data format'
        };
      }

      this.expenses = importedExpenses;
      const saveResult = await this.saveExpenses();
      
      if (saveResult.success) {
        return {
          success: true,
          message: `${importedExpenses.length} expenses imported successfully`
        };
      } else {
        return saveResult;
      }
    } catch (error) {
      console.error('Error importing expenses:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Export singleton instance
const expenseService = new ExpenseService();
export default expenseService;
