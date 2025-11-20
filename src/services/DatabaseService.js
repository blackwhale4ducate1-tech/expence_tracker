import SQLite from 'react-native-sqlite-storage';
import { simpleHash } from '../utils/simpleHash';

SQLite.DEBUG(true);
SQLite.enablePromise(true);

class DatabaseService {
  constructor() {
    this.db = null;
    this.isInitialized = false;
  }

  async initDatabase() {
    if (this.isInitialized) {
      return this.db;
    }

    try {
      this.db = await SQLite.openDatabase({
        name: 'ExpenseTracker.db',
        location: 'default',
      });

      // Check if we need to migrate/recreate tables
      await this.migrateDatabase();
      await this.createTables();
      await this.insertDefaultData();
      
      this.isInitialized = true;
      console.log('Database initialized successfully');
      return this.db;
    } catch (error) {
      console.error('Database initialization error:', error);
      throw error;
    }
  }

  async migrateDatabase() {
    try {
      // For simplicity and to fix all schema issues, let's recreate all tables
      // This is safe for development/demo purposes
      console.log('Migrating database schema...');
      
      const tables = ['users', 'skills', 'tasks', 'notes', 'expenses', 'task_completions'];
      
      for (const tableName of tables) {
        try {
          console.log(`Dropping and recreating table: ${tableName}`);
          await this.db.executeSql(`DROP TABLE IF EXISTS ${tableName}`);
        } catch (error) {
          console.log(`Table ${tableName} doesn't exist, will be created fresh`);
        }
      }
      
      console.log('Database migration completed');
    } catch (error) {
      console.error('Migration error:', error);
    }
  }

  async resetDatabase() {
    try {
      console.log('Resetting entire database...');
      
      // Drop all tables
      const tables = ['users', 'expenses', 'notes', 'skills', 'categories', 'tasks', 'task_completions'];
      
      for (const tableName of tables) {
        await this.db.executeSql(`DROP TABLE IF EXISTS ${tableName}`);
      }
      
      // Recreate everything
      await this.createTables();
      await this.insertDefaultData();
      
      console.log('Database reset completed');
    } catch (error) {
      console.error('Database reset error:', error);
      throw error;
    }
  }

  async createTables() {
    const tables = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        photo TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Expenses table
      `CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        amount REAL NOT NULL,
        category TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        note TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Notes table
      `CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        content TEXT NOT NULL,
        mood TEXT DEFAULT '😐',
        expense_ids TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(user_id, date)
      )`,

      // Skills table
      `CREATE TABLE IF NOT EXISTS skills (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        level TEXT NOT NULL,
        description TEXT,
        progress INTEGER DEFAULT 0,
        color TEXT DEFAULT '#6200EE',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Categories table for expenses
      `CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        icon TEXT,
        color TEXT,
        is_default INTEGER DEFAULT 0
      )`,

      // Tasks table for task management
      `CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        category TEXT DEFAULT 'General',
        priority TEXT DEFAULT 'Medium',
        status TEXT DEFAULT 'Pending',
        due_date TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Task completions table for daily tracking
      `CREATE TABLE IF NOT EXISTS task_completions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        completion_date TEXT NOT NULL,
        status TEXT DEFAULT 'Completed',
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(task_id, completion_date)
      )`
    ];

    for (const table of tables) {
      await this.db.executeSql(table);
    }

    // Create indexes for better performance
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses(user_id, date)',
      'CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category)',
      'CREATE INDEX IF NOT EXISTS idx_notes_user_date ON notes(user_id, date)',
      'CREATE INDEX IF NOT EXISTS idx_skills_user ON skills(user_id)',
    ];

    for (const index of indexes) {
      await this.db.executeSql(index);
    }

    console.log('✅ All tables and indexes created');
  }

  async createDefaultUser() {
    try {
      // Check if admin user exists
      const [results] = await this.db.executeSql(
        'SELECT id FROM users WHERE email = ?',
        ['admin@expense.com']
      );

      if (results.rows.length === 0) {
        // Create admin user
        const hashedPassword = simpleHash('Admin@123');
        const [userResult] = await this.db.executeSql(
          'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
          ['Admin User', 'admin@expense.com', hashedPassword]
        );

        console.log('✅ Admin user created with ID:', userResult.insertId);
        
        // Create default categories
        await this.createDefaultCategories();
      }
    } catch (error) {
      console.error('❌ Error creating default user:', error);
      throw error;
    }
  }

  async createDefaultCategories() {
    const categories = [
      { name: 'Food', icon: '🍽️', color: '#FF6B6B' },
      { name: 'Transport', icon: '🚗', color: '#4ECDC4' },
      { name: 'Shopping', icon: '🛒', color: '#45B7D1' },
      { name: 'Bills', icon: '📄', color: '#96CEB4' },
      { name: 'Entertainment', icon: '🎬', color: '#FFEAA7' },
      { name: 'Health', icon: '🏥', color: '#DDA0DD' },
      { name: 'Education', icon: '📚', color: '#98D8C8' },
      { name: 'Other', icon: '📦', color: '#F7DC6F' }
    ];

    for (const category of categories) {
      await this.db.executeSql(
        'INSERT OR IGNORE INTO categories (name, icon, color, is_default) VALUES (?, ?, ?, ?)',
        [category.name, category.icon, category.color, 1]
      );
    }
  }

  // ============ USER OPERATIONS ============
  async getUser(email) {
    const [results] = await this.db.executeSql(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    return results.rows.length > 0 ? results.rows.item(0) : null;
  }

  async updateUser(userId, userData) {
    const { name, email, photo } = userData;
    await this.db.executeSql(
      'UPDATE users SET name = ?, email = ?, photo = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, email, photo, userId]
    );
  }

  async updateUserPassword(userId, newPassword) {
    const hashedPassword = simpleHash(newPassword);
    await this.db.executeSql(
      'UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [hashedPassword, userId]
    );
  }

  // ============ EXPENSE OPERATIONS ============
  async getAllExpenses(userId, limit = null, offset = 0) {
    let query = 'SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC, created_at DESC';
    let params = [userId];
    
    if (limit) {
      query += ' LIMIT ? OFFSET ?';
      params.push(limit, offset);
    }
    
    const [results] = await this.db.executeSql(query, params);
    const expenses = [];
    for (let i = 0; i < results.rows.length; i++) {
      expenses.push(results.rows.item(i));
    }
    return expenses;
  }

  async getExpensesByDateRange(userId, startDate, endDate) {
    const [results] = await this.db.executeSql(
      'SELECT * FROM expenses WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date DESC',
      [userId, startDate, endDate]
    );
    const expenses = [];
    for (let i = 0; i < results.rows.length; i++) {
      expenses.push(results.rows.item(i));
    }
    return expenses;
  }

  async getExpensesByCategory(userId, category) {
    const [results] = await this.db.executeSql(
      'SELECT * FROM expenses WHERE user_id = ? AND category = ? ORDER BY date DESC',
      [userId, category]
    );
    const expenses = [];
    for (let i = 0; i < results.rows.length; i++) {
      expenses.push(results.rows.item(i));
    }
    return expenses;
  }

  async searchExpenses(userId, searchTerm) {
    const [results] = await this.db.executeSql(
      'SELECT * FROM expenses WHERE user_id = ? AND (note LIKE ? OR category LIKE ?) ORDER BY date DESC',
      [userId, `%${searchTerm}%`, `%${searchTerm}%`]
    );
    const expenses = [];
    for (let i = 0; i < results.rows.length; i++) {
      expenses.push(results.rows.item(i));
    }
    return expenses;
  }

  async addExpense(userId, expenseData) {
    const { date, amount, category, payment_method, note } = expenseData;
    const [result] = await this.db.executeSql(
      'INSERT INTO expenses (user_id, date, amount, category, payment_method, note) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, date, amount, category, payment_method, note || '']
    );
    return result.insertId;
  }

  async updateExpense(expenseId, expenseData) {
    const { date, amount, category, payment_method, note } = expenseData;
    await this.db.executeSql(
      'UPDATE expenses SET date = ?, amount = ?, category = ?, payment_method = ?, note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [date, amount, category, payment_method, note || '', expenseId]
    );
  }

  async deleteExpense(expenseId) {
    await this.db.executeSql('DELETE FROM expenses WHERE id = ?', [expenseId]);
  }

  async getExpenseSummary(userId) {
    const today = new Date().toISOString().split('T')[0];
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    
    // Today's expenses
    const [todayResults] = await this.db.executeSql(
      'SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE user_id = ? AND date = ?',
      [userId, today]
    );
    
    // This month's expenses
    const [monthResults] = await this.db.executeSql(
      'SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE user_id = ? AND date >= ?',
      [userId, startOfMonth]
    );
    
    // Total expenses
    const [totalResults] = await this.db.executeSql(
      'SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count FROM expenses WHERE user_id = ?',
      [userId]
    );

    return {
      today: todayResults.rows.item(0).total,
      month: monthResults.rows.item(0).total,
      total: totalResults.rows.item(0).total,
      count: totalResults.rows.item(0).count
    };
  }

  // ============ NOTES OPERATIONS ============
  async getAllNotes(userId, limit = null, offset = 0) {
    let query = 'SELECT * FROM notes WHERE user_id = ? ORDER BY date DESC, created_at DESC';
    let params = [userId];
    
    if (limit) {
      query += ' LIMIT ? OFFSET ?';
      params.push(limit, offset);
    }
    
    const [results] = await this.db.executeSql(query, params);
    const notes = [];
    for (let i = 0; i < results.rows.length; i++) {
      notes.push(results.rows.item(i));
    }
    return notes;
  }

  async getNoteByDate(userId, date) {
    const [results] = await this.db.executeSql(
      'SELECT * FROM notes WHERE user_id = ? AND date = ?',
      [userId, date]
    );
    return results.rows.length > 0 ? results.rows.item(0) : null;
  }

  async addNote(userId, noteData) {
    const { date, content, mood, expense_ids } = noteData;
    const [result] = await this.db.executeSql(
      'INSERT OR REPLACE INTO notes (user_id, date, content, mood, expense_ids) VALUES (?, ?, ?, ?, ?)',
      [userId, date, content, mood || '😐', expense_ids || null]
    );
    return result.insertId;
  }

  async updateNote(noteId, noteData) {
    const { content, mood, expense_ids } = noteData;
    await this.db.executeSql(
      'UPDATE notes SET content = ?, mood = ?, expense_ids = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [content, mood || '😐', expense_ids || null, noteId]
    );
  }

  async deleteNote(noteId) {
    await this.db.executeSql('DELETE FROM notes WHERE id = ?', [noteId]);
  }

  async getNotesCount(userId) {
    const [results] = await this.db.executeSql(
      'SELECT COUNT(*) as count FROM notes WHERE user_id = ?',
      [userId]
    );
    return results.rows.item(0).count;
  }

  // ============ SKILLS OPERATIONS ============
  async getAllSkills(userId, limit = null, offset = 0) {
    let query = 'SELECT * FROM skills WHERE user_id = ? ORDER BY progress DESC, created_at DESC';
    let params = [userId];
    
    if (limit) {
      query += ' LIMIT ? OFFSET ?';
      params.push(limit, offset);
    }
    
    const [results] = await this.db.executeSql(query, params);
    const skills = [];
    for (let i = 0; i < results.rows.length; i++) {
      skills.push(results.rows.item(i));
    }
    return skills;
  }

  async addSkill(userId, skillData) {
    const { title, level, description, progress, color } = skillData;
    const [result] = await this.db.executeSql(
      'INSERT INTO skills (user_id, title, level, description, progress, color) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, title, level, description || '', progress || 0, color || '#6200EE']
    );
    return result.insertId;
  }

  async updateSkill(skillId, skillData) {
    const { title, level, description, progress, color } = skillData;
    await this.db.executeSql(
      'UPDATE skills SET title = ?, level = ?, description = ?, progress = ?, color = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [title, level, description || '', progress || 0, color || '#6200EE', skillId]
    );
  }

  async deleteSkill(skillId) {
    await this.db.executeSql('DELETE FROM skills WHERE id = ?', [skillId]);
  }

  async getSkillsCount(userId) {
    const [results] = await this.db.executeSql(
      'SELECT COUNT(*) as count FROM skills WHERE user_id = ?',
      [userId]
    );
    return results.rows.item(0).count;
  }

  // ============ CATEGORIES OPERATIONS ============
  async getAllCategories() {
    const [results] = await this.db.executeSql(
      'SELECT * FROM categories ORDER BY name ASC'
    );
    const categories = [];
    for (let i = 0; i < results.rows.length; i++) {
      categories.push(results.rows.item(i));
    }
    return categories;
  }

  // ============ UTILITY OPERATIONS ============
  async getDashboardSummary(userId) {
    const expenseSummary = await this.getExpenseSummary(userId);
    const notesCount = await this.getNotesCount(userId);
    const skillsCount = await this.getSkillsCount(userId);

    return {
      expenses: expenseSummary,
      notesCount,
      skillsCount
    };
  }

  getDatabase() {
    if (!this.db || !this.isInitialized) {
      throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return this.db;
  }

  async closeDatabase() {
    if (this.db) {
      await this.db.close();
      this.db = null;
      this.isInitialized = false;
    }
  }

  // ============ TASK OPERATIONS ============
  async addTask(userId, taskData) {
    const { title, description, category, priority, due_date } = taskData;
    const result = await this.db.executeSql(
      'INSERT INTO tasks (user_id, title, description, category, priority, due_date) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, title, description || '', category || 'General', priority || 'Medium', due_date]
    );
    return result[0].insertId;
  }

  async getAllTasks(userId) {
    const result = await this.db.executeSql(
      `SELECT t.*, 
       (SELECT COUNT(*) FROM task_completions tc WHERE tc.task_id = t.id) as completion_count,
       (SELECT tc.completion_date FROM task_completions tc WHERE tc.task_id = t.id ORDER BY tc.completion_date DESC LIMIT 1) as last_completed
       FROM tasks t 
       WHERE t.user_id = ? 
       ORDER BY t.created_at DESC`,
      [userId]
    );
    return result[0].rows.raw();
  }

  async getTaskById(taskId) {
    const result = await this.db.executeSql(
      'SELECT * FROM tasks WHERE id = ?',
      [taskId]
    );
    return result[0].rows.item(0);
  }

  async updateTask(taskId, taskData) {
    const { title, description, category, priority, due_date, status } = taskData;
    await this.db.executeSql(
      'UPDATE tasks SET title = ?, description = ?, category = ?, priority = ?, due_date = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [title, description, category, priority, due_date, status, taskId]
    );
  }

  async deleteTask(taskId) {
    await this.db.executeSql('DELETE FROM tasks WHERE id = ?', [taskId]);
  }

  async completeTask(taskId, userId, completionDate = null, notes = '') {
    const date = completionDate || new Date().toISOString().split('T')[0];
    
    // Insert completion record
    await this.db.executeSql(
      'INSERT OR REPLACE INTO task_completions (task_id, user_id, completion_date, notes) VALUES (?, ?, ?, ?)',
      [taskId, userId, date, notes]
    );

    // Update task status if it's a one-time task
    const task = await this.getTaskById(taskId);
    if (task.status === 'Pending') {
      await this.db.executeSql(
        'UPDATE tasks SET status = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['Completed', taskId]
      );
    }
  }

  async getTaskCompletions(taskId) {
    const result = await this.db.executeSql(
      'SELECT * FROM task_completions WHERE task_id = ? ORDER BY completion_date DESC',
      [taskId]
    );
    return result[0].rows.raw();
  }

  async getTasksForDate(userId, date) {
    const result = await this.db.executeSql(
      `SELECT t.*, tc.completion_date, tc.notes as completion_notes
       FROM tasks t
       LEFT JOIN task_completions tc ON t.id = tc.task_id AND tc.completion_date = ?
       WHERE t.user_id = ? AND (t.due_date = ? OR t.status = 'Active')
       ORDER BY t.priority DESC, t.created_at`,
      [date, userId, date]
    );
    return result[0].rows.raw();
  }

  async getTaskStats(userId) {
    const totalResult = await this.db.executeSql(
      'SELECT COUNT(*) as total FROM tasks WHERE user_id = ?',
      [userId]
    );

    const completedResult = await this.db.executeSql(
      'SELECT COUNT(*) as completed FROM tasks WHERE user_id = ? AND status = ?',
      [userId, 'Completed']
    );

    const todayCompletionsResult = await this.db.executeSql(
      'SELECT COUNT(*) as today FROM task_completions WHERE user_id = ? AND completion_date = ?',
      [userId, new Date().toISOString().split('T')[0]]
    );

    return {
      total: totalResult[0].rows.item(0).total,
      completed: completedResult[0].rows.item(0).completed,
      todayCompletions: todayCompletionsResult[0].rows.item(0).today,
      pending: totalResult[0].rows.item(0).total - completedResult[0].rows.item(0).completed
    };
  }

  async insertDefaultData() {
    try {
      // Check if admin user exists
      const adminExists = await this.db.executeSql(
        'SELECT COUNT(*) as count FROM users WHERE email = ?',
        ['admin@expense.com']
      );

      if (adminExists[0].rows.item(0).count === 0) {
        // Create admin user
        const { simpleHash } = require('../utils/simpleHash');
        const hashedPassword = simpleHash('Admin@123');
        
        await this.db.executeSql(
          'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
          ['Admin User', 'admin@expense.com', hashedPassword]
        );
        console.log('✅ Admin user created');
      }

      // Insert default categories if they don't exist
      const categoriesExist = await this.db.executeSql(
        'SELECT COUNT(*) as count FROM categories'
      );

      if (categoriesExist[0].rows.item(0).count === 0) {
        const defaultCategories = [
          { name: 'Food', icon: 'restaurant', color: '#FF6B6B', is_default: 1 },
          { name: 'Transport', icon: 'directions-car', color: '#4ECDC4', is_default: 1 },
          { name: 'Shopping', icon: 'shopping-cart', color: '#45B7D1', is_default: 1 },
          { name: 'Entertainment', icon: 'movie', color: '#96CEB4', is_default: 1 },
          { name: 'Bills', icon: 'receipt', color: '#FFEAA7', is_default: 1 },
          { name: 'Health', icon: 'local-hospital', color: '#DDA0DD', is_default: 1 },
          { name: 'Education', icon: 'school', color: '#98D8C8', is_default: 1 },
          { name: 'Other', icon: 'more-horiz', color: '#F7DC6F', is_default: 1 }
        ];

        for (const category of defaultCategories) {
          await this.db.executeSql(
            'INSERT INTO categories (name, icon, color, is_default) VALUES (?, ?, ?, ?)',
            [category.name, category.icon, category.color, category.is_default]
          );
        }
        console.log('✅ Default categories created');
      }

      console.log('✅ Default data insertion completed');
    } catch (error) {
      console.error('Error inserting default data:', error);
    }
  }
}

export default new DatabaseService();
