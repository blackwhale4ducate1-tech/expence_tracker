import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { simpleHash, verifyPassword } from './src/utils/simpleHash';
import databaseManager from './src/database/db';
import authService from './src/services/AuthService';

const FixAuth = () => {
  const [logs, setLogs] = useState([]);

  const addLog = (message) => {
    const logMessage = `${new Date().toLocaleTimeString()}: ${message}`;
    setLogs(prev => [...prev, logMessage]);
    console.log(logMessage);
  };

  useEffect(() => {
    checkAndFixAuth();
  }, []);

  const checkAndFixAuth = async () => {
    try {
      addLog('🔍 Checking authentication state...');
      
      // Initialize database
      await databaseManager.initDatabase();
      addLog('✅ Database initialized');
      
      const db = databaseManager.getDatabase();
      
      // Check current admin user
      const [results] = await db.executeSql(
        'SELECT id, email, password_hash FROM users WHERE email = ?',
        ['admin@expense.com']
      );
      
      if (results.rows.length > 0) {
        const user = results.rows.item(0);
        addLog(`👤 Found user: ${user.email}`);
        addLog(`📝 Stored hash: ${user.password_hash}`);
        
        // Generate current hash
        const currentHash = simpleHash('Admin@123');
        addLog(`🔑 Current hash: ${currentHash}`);
        
        if (user.password_hash === currentHash) {
          addLog('✅ Hashes match - authentication should work');
          await testLogin();
        } else {
          addLog('❌ Hash mismatch - fixing...');
          await fixAdminUser();
        }
      } else {
        addLog('❌ No admin user found - creating...');
        await createAdminUser();
      }
      
    } catch (error) {
      addLog(`❌ Error: ${error.message}`);
    }
  };

  const fixAdminUser = async () => {
    try {
      addLog('🔧 Fixing admin user...');
      
      const db = databaseManager.getDatabase();
      const correctHash = simpleHash('Admin@123');
      
      // Update the admin user with correct hash
      await db.executeSql(
        'UPDATE users SET password_hash = ? WHERE email = ?',
        [correctHash, 'admin@expense.com']
      );
      
      addLog(`✅ Updated admin user hash to: ${correctHash}`);
      await testLogin();
      
    } catch (error) {
      addLog(`❌ Fix error: ${error.message}`);
    }
  };

  const createAdminUser = async () => {
    try {
      addLog('👤 Creating admin user...');
      
      const db = databaseManager.getDatabase();
      const hash = simpleHash('Admin@123');
      
      // Delete any existing admin user
      await db.executeSql('DELETE FROM users WHERE email = ?', ['admin@expense.com']);
      
      // Create new admin user
      const [result] = await db.executeSql(
        'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
        ['admin@expense.com', hash, 'Admin User']
      );
      
      addLog(`✅ Created admin user with ID: ${result.insertId}`);
      addLog(`🔑 Hash: ${hash}`);
      
      await testLogin();
      
    } catch (error) {
      addLog(`❌ Create error: ${error.message}`);
    }
  };

  const testLogin = async () => {
    try {
      addLog('🧪 Testing login...');
      
      await authService.initialize();
      const result = await authService.login('admin@expense.com', 'Admin@123');
      
      if (result.success) {
        addLog('🎉 LOGIN SUCCESSFUL!');
        addLog(`User: ${result.user.name} (${result.user.email})`);
        
        // Logout for clean state
        await authService.logout();
        addLog('✅ Logged out for clean state');
        
        Alert.alert(
          '🎉 Success!', 
          'Authentication is now working!\n\nAdmin Credentials:\nEmail: admin@expense.com\nPassword: Admin@123',
          [{ text: 'OK' }]
        );
      } else {
        addLog(`❌ Login failed: ${result.error}`);
      }
    } catch (error) {
      addLog(`❌ Login error: ${error.message}`);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔧 Fix Authentication</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={[styles.button, styles.primaryButton]} onPress={checkAndFixAuth}>
          <Text style={styles.buttonText}>🔄 Check & Fix</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.button, styles.successButton]} onPress={testLogin}>
          <Text style={styles.buttonText}>🧪 Test Login</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.button, styles.warningButton]} onPress={clearLogs}>
          <Text style={styles.buttonText}>🧹 Clear</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.credentialsTitle}>🔐 Admin Credentials:</Text>
      <View style={styles.credentialsBox}>
        <Text style={styles.credentialsText}>Email: admin@expense.com</Text>
        <Text style={styles.credentialsText}>Password: Admin@123</Text>
      </View>

      <Text style={styles.logsTitle}>📝 Logs:</Text>
      <ScrollView style={styles.logsContainer}>
        {logs.map((log, index) => (
          <Text key={index} style={styles.logText}>{log}</Text>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  button: {
    padding: 12,
    borderRadius: 8,
    minWidth: 80,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  successButton: {
    backgroundColor: '#28A745',
  },
  warningButton: {
    backgroundColor: '#FFC107',
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: 'bold',
  },
  credentialsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  credentialsBox: {
    backgroundColor: '#e8f5e8',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  credentialsText: {
    fontSize: 14,
    fontFamily: 'monospace',
    color: '#2d5a2d',
  },
  logsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  logsContainer: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 10,
  },
  logText: {
    fontSize: 11,
    marginBottom: 3,
    fontFamily: 'monospace',
  },
});

export default FixAuth;
