import SQLite from 'react-native-sqlite-storage';

// Enable debugging
SQLite.DEBUG(true);
SQLite.enablePromise(true);

const DATABASE_NAME = 'ExpenseTracker.db';
const DATABASE_VERSION = '1.0';
const DATABASE_DISPLAYNAME = 'Expense Tracker Database';
const DATABASE_SIZE = 200000;

class DatabaseManager {
  constructor() {
    this.db = null;
    this.isInitialized = false;
  }

  async initDatabase() {
    try {
      if (this.isInitialized && this.db) {
        console.log('Database already initialized');
        return this.db;
      }

      console.log('Opening database...');
      this.db = await SQLite.openDatabase({
        name: DATABASE_NAME,
        version: DATABASE_VERSION,
        displayName: DATABASE_DISPLAYNAME,
        size: DATABASE_SIZE,
      });

      console.log('Database opened successfully');
      await this.createTables();
      await this.insertDefaultData();
      
      this.isInitialized = true;
      console.log('Database initialization completed');
      return this.db;
    } catch (error) {
      console.error('Database initialization failed:', error);
      this.isInitialized = false;
      throw error;
    }
  }

  async createTables() {
    const tables = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT,
        profile_picture TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Settings table
      `CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        theme TEXT DEFAULT 'system',
        currency TEXT DEFAULT 'USD',
        language TEXT DEFAULT 'en',
        notification_enabled INTEGER DEFAULT 1,
        font_size TEXT DEFAULT 'medium',
        settings_json TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Expenses table
      `CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        category TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        date TEXT NOT NULL,
        time TEXT,
        notes TEXT,
        receipt_path TEXT,
        tags TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Categories table
      `CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        icon TEXT,
        color TEXT,
        is_default INTEGER DEFAULT 0,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Daily notes table
      `CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        content TEXT,
        mood TEXT,
        weather TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(user_id, date)
      )`,

      // Note-Expense relationship
      `CREATE TABLE IF NOT EXISTS note_expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        note_id INTEGER NOT NULL,
        expense_id INTEGER NOT NULL,
        FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
        FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
        UNIQUE(note_id, expense_id)
      )`,

      // Skills table
      `CREATE TABLE IF NOT EXISTS skills (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        category TEXT,
        current_level TEXT DEFAULT 'Beginner',
        target_level TEXT,
        icon TEXT,
        color TEXT,
        start_date TEXT,
        resources TEXT,
        progress INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Skill practice log table
      `CREATE TABLE IF NOT EXISTS skill_practices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        skill_id INTEGER NOT NULL,
        practice_date TEXT NOT NULL,
        duration_minutes INTEGER,
        status TEXT NOT NULL,
        rating INTEGER,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
      )`,

      // Enhanced Tasks table
      `CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        type TEXT NOT NULL CHECK(type IN ('one-time', 'habit', 'scheduled')),
        priority TEXT DEFAULT 'Medium' CHECK(priority IN ('Low', 'Medium', 'High')),
        category TEXT,
        color TEXT DEFAULT '#6200EE',
        icon TEXT,
        due_date TEXT,
        due_time TEXT,
        start_date TEXT,
        end_date TEXT,
        is_recurring INTEGER DEFAULT 0,
        recurrence_pattern TEXT,
        recurrence_days TEXT,
        recurrence_interval INTEGER DEFAULT 1,
        reminder_enabled INTEGER DEFAULT 0,
        reminder_time TEXT,
        reminder_before_minutes INTEGER DEFAULT 30,
        target_streak INTEGER,
        current_streak INTEGER DEFAULT 0,
        longest_streak INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        is_archived INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Task Instances table
      `CREATE TABLE IF NOT EXISTS task_instances (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        scheduled_date TEXT NOT NULL,
        scheduled_time TEXT,
        instance_number INTEGER DEFAULT 1,
        is_completed INTEGER DEFAULT 0,
        completed_at DATETIME,
        skipped INTEGER DEFAULT 0,
        skipped_reason TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        UNIQUE(task_id, scheduled_date, scheduled_time)
      )`,

      // Task Completions table
      `CREATE TABLE IF NOT EXISTS task_completions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        instance_id INTEGER,
        completion_date TEXT NOT NULL,
        completion_time TEXT,
        status TEXT DEFAULT 'completed' CHECK(status IN ('completed', 'partial', 'skipped', 'failed')),
        completion_percentage INTEGER DEFAULT 100,
        duration_minutes INTEGER,
        notes TEXT,
        mood_rating INTEGER CHECK(mood_rating BETWEEN 1 AND 5),
        difficulty_rating INTEGER CHECK(difficulty_rating BETWEEN 1 AND 5),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        FOREIGN KEY (instance_id) REFERENCES task_instances(id) ON DELETE CASCADE
      )`,

      // Task Templates table
      `CREATE TABLE IF NOT EXISTS task_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        template_name TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        type TEXT NOT NULL,
        priority TEXT DEFAULT 'Medium',
        category TEXT,
        estimated_duration INTEGER,
        tags TEXT,
        is_favorite INTEGER DEFAULT 0,
        usage_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,

      // Subtasks table
      `CREATE TABLE IF NOT EXISTS subtasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        is_completed INTEGER DEFAULT 0,
        order_index INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
      )`,

      // Task Tags table
      `CREATE TABLE IF NOT EXISTS task_tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        tag_name TEXT NOT NULL,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        UNIQUE(task_id, tag_name)
      )`,

      // Task Attachments table
      `CREATE TABLE IF NOT EXISTS task_attachments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        file_path TEXT,
        file_type TEXT,
        file_name TEXT,
        url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
      )`
    ];

    try {
      for (const table of tables) {
        await this.db.executeSql(table);
      }
      console.log('All tables created successfully');
      await this.createIndexes();
    } catch (error) {
      console.error('Error creating tables:', error);
      throw error;
    }
  }

  async createIndexes() {
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses(user_id, date)',
      'CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category)',
      'CREATE INDEX IF NOT EXISTS idx_notes_user_date ON notes(user_id, date)',
      'CREATE INDEX IF NOT EXISTS idx_skills_user ON skills(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_skill_practices_skill_date ON skill_practices(skill_id, practice_date)',
      'CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id)',
      'CREATE INDEX IF NOT EXISTS idx_tasks_user_date ON tasks(user_id, due_date)',
      'CREATE INDEX IF NOT EXISTS idx_tasks_type_active ON tasks(type, is_active)',
      'CREATE INDEX IF NOT EXISTS idx_task_instances_date ON task_instances(scheduled_date)',
      'CREATE INDEX IF NOT EXISTS idx_task_instances_task ON task_instances(task_id)',
      'CREATE INDEX IF NOT EXISTS idx_task_completions_task_date ON task_completions(task_id, completion_date)',
      'CREATE INDEX IF NOT EXISTS idx_task_completions_date ON task_completions(completion_date)',
      'CREATE INDEX IF NOT EXISTS idx_subtasks_task ON subtasks(task_id)'
    ];

    try {
      for (const index of indexes) {
        await this.db.executeSql(index);
      }
      console.log('All indexes created successfully');
    } catch (error) {
      console.error('Error creating indexes:', error);
      throw error;
    }
  }

  async insertDefaultData() {
    try {
      // Check if admin user exists
      const [results] = await this.db.executeSql(
        'SELECT id FROM users WHERE email = ?',
        ['admin@expense.com']
      );

      if (results.rows.length === 0) {
        // Insert admin user
        const { simpleHash } = require('../utils/simpleHash');
        const hashedPassword = simpleHash('Admin@123');
        
        const [userResult] = await this.db.executeSql(
          'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
          ['admin@expense.com', hashedPassword, 'Admin User']
        );

        const userId = userResult.insertId;

        // Insert default settings
        await this.db.executeSql(
          'INSERT INTO settings (user_id, theme, currency) VALUES (?, ?, ?)',
          [userId, 'system', 'USD']
        );

        // Insert default categories
        const defaultCategories = [
          { name: 'Food', icon: '🍽️', color: '#FF6B6B', is_default: 1 },
          { name: 'Transport', icon: '🚗', color: '#4ECDC4', is_default: 1 },
          { name: 'Shopping', icon: '🛒', color: '#45B7D1', is_default: 1 },
          { name: 'Bills', icon: '📄', color: '#96CEB4', is_default: 1 },
          { name: 'Entertainment', icon: '🎬', color: '#FFEAA7', is_default: 1 },
          { name: 'Health', icon: '🏥', color: '#DDA0DD', is_default: 1 },
          { name: 'Education', icon: '📚', color: '#98D8C8', is_default: 1 },
          { name: 'Other', icon: '📦', color: '#F7DC6F', is_default: 1 }
        ];

        for (const category of defaultCategories) {
          await this.db.executeSql(
            'INSERT INTO categories (user_id, name, icon, color, is_default) VALUES (?, ?, ?, ?, ?)',
            [userId, category.name, category.icon, category.color, category.is_default]
          );
        }

        console.log('Admin user and default data inserted successfully');
        await this.insertDemoData(userId);
      }
    } catch (error) {
      console.error('Error inserting default data:', error);
      throw error;
    }
  }

  async insertDemoData(userId) {
    try {
      // Insert demo expenses (last 30 days)
      const demoExpenses = [
        { amount: 25.50, category: 'Food', payment_method: 'Credit Card', date: '2025-10-29', time: '12:30', notes: 'Lunch at downtown cafe' },
        { amount: 15.00, category: 'Transport', payment_method: 'UPI', date: '2025-10-29', time: '08:15', notes: 'Uber to office' },
        { amount: 85.99, category: 'Shopping', payment_method: 'Debit Card', date: '2025-10-28', time: '18:45', notes: 'Grocery shopping' },
        { amount: 120.00, category: 'Bills', payment_method: 'Net Banking', date: '2025-10-28', time: '10:00', notes: 'Electricity bill' },
        { amount: 45.00, category: 'Entertainment', payment_method: 'Cash', date: '2025-10-27', time: '20:30', notes: 'Movie tickets' },
        { amount: 200.00, category: 'Health', payment_method: 'Credit Card', date: '2025-10-26', time: '14:00', notes: 'Doctor consultation' },
        { amount: 35.75, category: 'Food', payment_method: 'UPI', date: '2025-10-26', time: '19:15', notes: 'Dinner delivery' },
        { amount: 12.50, category: 'Transport', payment_method: 'Wallet', date: '2025-10-25', time: '17:30', notes: 'Bus fare' }
      ];

      for (const expense of demoExpenses) {
        await this.db.executeSql(
          'INSERT INTO expenses (user_id, amount, category, payment_method, date, time, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [userId, expense.amount, expense.category, expense.payment_method, expense.date, expense.time, expense.notes]
        );
      }

      // Insert demo skills
      const demoSkills = [
        { name: 'React Native', description: 'Mobile app development', category: 'Technical', target_level: 'Expert', color: '#61DAFB', progress: 75 },
        { name: 'Spanish', description: 'Learning Spanish language', category: 'Language', target_level: 'Advanced', color: '#FFD700', progress: 45 },
        { name: 'Yoga', description: 'Daily yoga practice', category: 'Fitness', target_level: 'Advanced', color: '#98FB98', progress: 60 },
        { name: 'Guitar', description: 'Learning to play guitar', category: 'Creative', target_level: 'Intermediate', color: '#DEB887', progress: 30 }
      ];

      for (const skill of demoSkills) {
        const [skillResult] = await this.db.executeSql(
          'INSERT INTO skills (user_id, name, description, category, target_level, color, progress, start_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [userId, skill.name, skill.description, skill.category, skill.target_level, skill.color, skill.progress, '2025-10-01']
        );

        // Add some practice logs
        const practiceEntries = [
          { date: '2025-10-29', duration: 30, status: 'completed', rating: 4 },
          { date: '2025-10-28', duration: 45, status: 'completed', rating: 5 },
          { date: '2025-10-27', duration: 25, status: 'partial', rating: 3 }
        ];

        for (const practice of practiceEntries) {
          await this.db.executeSql(
            'INSERT INTO skill_practices (skill_id, practice_date, duration_minutes, status, rating) VALUES (?, ?, ?, ?, ?)',
            [skillResult.insertId, practice.date, practice.duration, practice.status, practice.rating]
          );
        }
      }

      // Insert demo tasks and habits
      const demoTasks = [
        { title: 'Morning Workout', type: 'habit', priority: 'High', category: 'Health', due_time: '07:00', current_streak: 12 },
        { title: 'Team Meeting', type: 'one-time', priority: 'High', category: 'Work', due_date: '2025-10-29', due_time: '10:00' },
        { title: 'Meditation', type: 'habit', priority: 'Medium', category: 'Health', due_time: '21:00', current_streak: 25 },
        { title: 'Read 30 pages', type: 'habit', priority: 'Medium', category: 'Learning', current_streak: 45 },
        { title: 'Grocery Shopping', type: 'one-time', priority: 'Low', category: 'Errands', due_date: '2025-10-29', due_time: '18:00' }
      ];

      for (const task of demoTasks) {
        const [taskResult] = await this.db.executeSql(
          'INSERT INTO tasks (user_id, title, type, priority, category, due_date, due_time, current_streak) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [userId, task.title, task.type, task.priority, task.category, task.due_date || null, task.due_time || null, task.current_streak || 0]
        );

        // Add completion records for habits
        if (task.type === 'habit' && task.current_streak > 0) {
          for (let i = task.current_streak; i > 0; i--) {
            const completionDate = new Date();
            completionDate.setDate(completionDate.getDate() - i + 1);
            const dateStr = completionDate.toISOString().split('T')[0];
            
            await this.db.executeSql(
              'INSERT INTO task_completions (task_id, completion_date, status) VALUES (?, ?, ?)',
              [taskResult.insertId, dateStr, 'completed']
            );
          }
        }
      }

      // Insert demo notes
      const demoNotes = [
        { date: '2025-10-29', content: 'Great day! Completed morning workout and had productive team meeting. Feeling energized.', mood: '😊' },
        { date: '2025-10-28', content: 'Busy day with grocery shopping and bill payments. Need to plan better for tomorrow.', mood: '😐' },
        { date: '2025-10-27', content: 'Enjoyed movie night. Good to take breaks and relax sometimes.', mood: '😄' }
      ];

      for (const note of demoNotes) {
        await this.db.executeSql(
          'INSERT INTO notes (user_id, date, content, mood) VALUES (?, ?, ?, ?)',
          [userId, note.date, note.content, note.mood]
        );
      }

      console.log('Demo data inserted successfully');
    } catch (error) {
      console.error('Error inserting demo data:', error);
      throw error;
    }
  }

  async closeDatabase() {
    if (this.db) {
      console.log('Closing database...');
      await this.db.close();
      console.log('Database closed successfully');
    }
  }

  getDatabase() {
    if (!this.db || !this.isInitialized) {
      throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return this.db;
  }
}

// Export singleton instance
const databaseManager = new DatabaseManager();
export default databaseManager;
