import databaseManager from '../database/db';
import { simpleHash } from './simpleHash';

export const resetDatabase = async () => {
  try {
    console.log('🗑️ Resetting database...');
    
    const db = databaseManager.getDatabase();
    
    // Delete all users
    await db.executeSql('DELETE FROM users');
    console.log('✅ Cleared all users');
    
    // Delete all related data
    await db.executeSql('DELETE FROM settings');
    await db.executeSql('DELETE FROM expenses');
    await db.executeSql('DELETE FROM categories');
    await db.executeSql('DELETE FROM notes');
    await db.executeSql('DELETE FROM skills');
    await db.executeSql('DELETE FROM skill_practices');
    await db.executeSql('DELETE FROM tasks');
    await db.executeSql('DELETE FROM task_instances');
    await db.executeSql('DELETE FROM task_completions');
    console.log('✅ Cleared all data');
    
    // Create fresh admin user
    const adminHash = simpleHash('Admin@123');
    const [userResult] = await db.executeSql(
      'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
      ['admin@expense.com', adminHash, 'Admin User']
    );
    
    const userId = userResult.insertId;
    console.log(`✅ Created admin user with ID: ${userId}`);
    console.log(`📧 Email: admin@expense.com`);
    console.log(`🔑 Password: Admin@123`);
    console.log(`🔐 Hash: ${adminHash}`);
    
    // Create default settings
    await db.executeSql(
      'INSERT INTO settings (user_id, theme, currency) VALUES (?, ?, ?)',
      [userId, 'system', 'USD']
    );
    
    // Create default categories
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
      await db.executeSql(
        'INSERT INTO categories (user_id, name, icon, color, is_default) VALUES (?, ?, ?, ?, ?)',
        [userId, category.name, category.icon, category.color, category.is_default]
      );
    }
    
    console.log('✅ Created default categories');
    console.log('🎉 Database reset complete!');
    
    return { success: true, userId, adminHash };
    
  } catch (error) {
    console.error('❌ Database reset failed:', error);
    return { success: false, error: error.message };
  }
};
