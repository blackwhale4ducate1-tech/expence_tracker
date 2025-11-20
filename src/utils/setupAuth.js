import databaseManager from '../database/db';
import authService from '../services/AuthService';

export const setupAuth = async () => {
  try {
    console.log('🚀 Setting up authentication...');
    
    // Step 1: Initialize database
    console.log('📊 Initializing database...');
    await databaseManager.initDatabase();
    console.log('✅ Database initialized');
    
    // Step 2: Verify admin user exists
    console.log('👤 Checking admin user...');
    const db = databaseManager.getDatabase();
    const [results] = await db.executeSql(
      'SELECT id, email, name FROM users WHERE email = ?',
      ['admin@expense.com']
    );
    
    if (results.rows.length === 0) {
      console.log('❌ Admin user not found, creating...');
      const { simpleHash } = require('./simpleHash');
      const hashedPassword = simpleHash('Admin@123');
      
      const [userResult] = await db.executeSql(
        'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
        ['admin@expense.com', hashedPassword, 'Admin User']
      );
      
      console.log('✅ Admin user created with ID:', userResult.insertId);
    } else {
      console.log('✅ Admin user exists:', results.rows.item(0));
    }
    
    // Step 3: Initialize auth service
    console.log('🔐 Initializing auth service...');
    await authService.initialize();
    console.log('✅ Auth service initialized');
    
    // Step 4: Test login
    console.log('🧪 Testing login...');
    const loginResult = await authService.login('admin@expense.com', 'Admin@123');
    
    if (loginResult.success) {
      console.log('✅ Login test successful!');
      console.log('User:', loginResult.user);
      
      // Logout for clean state
      await authService.logout();
      console.log('✅ Logged out for clean state');
    } else {
      console.log('❌ Login test failed:', loginResult.error);
      return { success: false, error: loginResult.error };
    }
    
    console.log('🎉 Authentication setup completed successfully!');
    return { success: true };
    
  } catch (error) {
    console.error('❌ Authentication setup failed:', error);
    return { success: false, error: error.message };
  }
};

// Auto-run setup on import in development
if (__DEV__) {
  setTimeout(() => {
    setupAuth().then(result => {
      if (result.success) {
        console.log('🎯 Auth setup completed - ready to login!');
      } else {
        console.error('🚨 Auth setup failed:', result.error);
      }
    });
  }, 2000); // Wait 2 seconds for app to initialize
}
