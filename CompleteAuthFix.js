import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { simpleHash, verifyPassword } from './src/utils/simpleHash';
import { resetDatabase } from './src/utils/resetDatabase';
import databaseManager from './src/database/db';
import authService from './src/services/AuthService';

const CompleteAuthFix = () => {
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState('Ready to fix');

  const addLog = (message) => {
    const logMessage = `${new Date().toLocaleTimeString()}: ${message}`;
    setLogs(prev => [...prev, logMessage]);
    console.log(logMessage);
  };

  useEffect(() => {
    addLog('🔧 Complete Auth Fix Tool Ready');
    addLog('📋 This will completely reset and fix authentication');
  }, []);

  const completeReset = async () => {
    try {
      setStatus('🔄 Resetting...');
      addLog('🚀 Starting complete authentication reset...');
      
      // Step 1: Initialize database
      addLog('📊 Initializing database...');
      await databaseManager.initDatabase();
      addLog('✅ Database initialized');
      
      // Step 2: Reset everything
      addLog('🗑️ Resetting all data...');
      const resetResult = await resetDatabase();
      
      if (!resetResult.success) {
        throw new Error(resetResult.error);
      }
      
      addLog(`✅ Database reset complete`);
      addLog(`👤 Admin user created with hash: ${resetResult.adminHash}`);
      
      // Step 3: Test hash function
      addLog('🧪 Testing hash function...');
      const testHash = simpleHash('Admin@123');
      const isValid = verifyPassword('Admin@123', testHash);
      addLog(`🔑 Generated hash: ${testHash}`);
      addLog(`✅ Hash verification: ${isValid ? 'PASS' : 'FAIL'}`);
      
      if (!isValid) {
        throw new Error('Hash function verification failed');
      }
      
      // Step 4: Verify database state
      addLog('🔍 Verifying database state...');
      const db = databaseManager.getDatabase();
      const [results] = await db.executeSql(
        'SELECT id, email, password_hash, name FROM users WHERE email = ?',
        ['admin@expense.com']
      );
      
      if (results.rows.length === 0) {
        throw new Error('Admin user not found in database');
      }
      
      const adminUser = results.rows.item(0);
      addLog(`👤 Found admin: ${adminUser.name} (${adminUser.email})`);
      addLog(`🔐 Stored hash: ${adminUser.password_hash}`);
      
      // Step 5: Test authentication service
      addLog('🔐 Testing authentication service...');
      await authService.initialize();
      addLog('✅ Auth service initialized');
      
      const loginResult = await authService.login('admin@expense.com', 'Admin@123');
      
      if (loginResult.success) {
        addLog('🎉 LOGIN TEST SUCCESSFUL!');
        addLog(`✅ User: ${loginResult.user.name} (${loginResult.user.email})`);
        
        // Logout for clean state
        await authService.logout();
        addLog('✅ Logged out for clean state');
        
        setStatus('✅ FIXED - Ready to use!');
        
        Alert.alert(
          '🎉 SUCCESS!',
          'Authentication is now completely fixed!\n\n' +
          'Admin Credentials:\n' +
          'Email: admin@expense.com\n' +
          'Password: Admin@123\n\n' +
          'You can now use your app normally!',
          [
            {
              text: 'Test Login Again',
              onPress: testLoginAgain
            },
            {
              text: 'Done',
              style: 'default'
            }
          ]
        );
        
      } else {
        throw new Error(`Login failed: ${loginResult.error}`);
      }
      
    } catch (error) {
      addLog(`❌ Error: ${error.message}`);
      setStatus('❌ Fix failed');
      Alert.alert('Error', `Fix failed: ${error.message}`);
    }
  };

  const testLoginAgain = async () => {
    try {
      addLog('🧪 Testing login again...');
      const result = await authService.login('admin@expense.com', 'Admin@123');
      
      if (result.success) {
        addLog('✅ Login test passed again!');
        await authService.logout();
        Alert.alert('Success!', 'Login is working perfectly!');
      } else {
        addLog(`❌ Login test failed: ${result.error}`);
        Alert.alert('Error', `Login failed: ${result.error}`);
      }
    } catch (error) {
      addLog(`❌ Test error: ${error.message}`);
      Alert.alert('Error', error.message);
    }
  };

  const checkCurrentState = async () => {
    try {
      addLog('🔍 Checking current authentication state...');
      
      // Check database
      await databaseManager.initDatabase();
      const db = databaseManager.getDatabase();
      
      const [results] = await db.executeSql(
        'SELECT id, email, password_hash, name FROM users WHERE email = ?',
        ['admin@expense.com']
      );
      
      if (results.rows.length > 0) {
        const user = results.rows.item(0);
        addLog(`👤 Found user: ${user.name} (${user.email})`);
        addLog(`🔐 Hash: ${user.password_hash}`);
        
        // Test hash
        const currentHash = simpleHash('Admin@123');
        addLog(`🔑 Expected hash: ${currentHash}`);
        addLog(`✅ Hash match: ${user.password_hash === currentHash ? 'YES' : 'NO'}`);
      } else {
        addLog('❌ No admin user found');
      }
      
    } catch (error) {
      addLog(`❌ Check error: ${error.message}`);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔧 Complete Auth Fix</Text>
      <Text style={styles.status}>{status}</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={[styles.button, styles.primaryButton]} onPress={completeReset}>
          <Text style={styles.buttonText}>🔄 Complete Reset & Fix</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.button, styles.infoButton]} onPress={checkCurrentState}>
          <Text style={styles.buttonText}>🔍 Check State</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.button, styles.successButton]} onPress={testLoginAgain}>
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

      <Text style={styles.instructionsTitle}>📋 Instructions:</Text>
      <View style={styles.instructionsBox}>
        <Text style={styles.instructionsText}>
          1. Tap "Complete Reset & Fix" to fix everything{'\n'}
          2. Wait for "SUCCESS!" message{'\n'}
          3. Use admin credentials to login{'\n'}
          4. Your app will work perfectly!
        </Text>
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
    marginBottom: 10,
  },
  status: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    padding: 10,
    backgroundColor: 'white',
    borderRadius: 8,
    fontWeight: '500',
  },
  buttonContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  button: {
    padding: 10,
    borderRadius: 8,
    minWidth: '48%',
    marginBottom: 10,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  infoButton: {
    backgroundColor: '#17A2B8',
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
    marginBottom: 15,
  },
  credentialsText: {
    fontSize: 14,
    fontFamily: 'monospace',
    color: '#2d5a2d',
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  instructionsBox: {
    backgroundColor: '#fff3cd',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  instructionsText: {
    fontSize: 14,
    color: '#856404',
    lineHeight: 20,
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

export default CompleteAuthFix;
