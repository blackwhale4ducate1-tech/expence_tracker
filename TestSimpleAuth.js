import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { simpleHash, verifyPassword, DEMO_PASSWORD_HASH } from './src/utils/simpleHash';
import databaseManager from './src/database/db';
import authService from './src/services/AuthService';

const TestSimpleAuth = () => {
  const [status, setStatus] = useState('Initializing...');
  const [logs, setLogs] = useState([]);

  const addLog = (message) => {
    const logMessage = `${new Date().toLocaleTimeString()}: ${message}`;
    setLogs(prev => [...prev, logMessage]);
    console.log(logMessage);
  };

  useEffect(() => {
    testHashFunction();
  }, []);

  const testHashFunction = () => {
    addLog('🧪 Testing hash function...');
    
    const password = 'Demo@123';
    const hash1 = simpleHash(password);
    const hash2 = simpleHash(password);
    
    addLog(`Password: ${password}`);
    addLog(`Hash 1: ${hash1}`);
    addLog(`Hash 2: ${hash2}`);
    addLog(`Hashes match: ${hash1 === hash2}`);
    addLog(`Demo hash: ${DEMO_PASSWORD_HASH}`);
    
    const isValid = verifyPassword(password, hash1);
    addLog(`Password verification: ${isValid}`);
    
    if (hash1 === hash2 && isValid) {
      addLog('✅ Hash function working correctly');
      setStatus('✅ Hash function OK - Ready to test auth');
    } else {
      addLog('❌ Hash function failed');
      setStatus('❌ Hash function failed');
    }
  };

  const testDatabaseInit = async () => {
    try {
      addLog('📊 Testing database initialization...');
      await databaseManager.initDatabase();
      addLog('✅ Database initialized successfully');
      
      // Check if demo user exists
      const db = databaseManager.getDatabase();
      const [results] = await db.executeSql(
        'SELECT id, email, password_hash FROM users WHERE email = ?',
        ['demo@example.com']
      );
      
      if (results.rows.length > 0) {
        const user = results.rows.item(0);
        addLog(`✅ Demo user found: ${user.email}`);
        addLog(`Password hash: ${user.password_hash}`);
        
        // Test password verification
        const isValid = verifyPassword('Demo@123', user.password_hash);
        addLog(`Password verification: ${isValid ? '✅ Valid' : '❌ Invalid'}`);
      } else {
        addLog('❌ Demo user not found');
      }
      
    } catch (error) {
      addLog(`❌ Database error: ${error.message}`);
    }
  };

  const testLogin = async () => {
    try {
      addLog('🔐 Testing login...');
      
      // Initialize auth service first
      await authService.initialize();
      addLog('✅ Auth service initialized');
      
      const result = await authService.login('demo@example.com', 'Demo@123');
      
      if (result.success) {
        addLog('✅ Login successful!');
        addLog(`User: ${result.user.name} (${result.user.email})`);
        
        // Logout for clean state
        await authService.logout();
        addLog('✅ Logged out');
        
        Alert.alert('Success!', 'Login test passed! Authentication is working correctly.');
      } else {
        addLog(`❌ Login failed: ${result.error}`);
        Alert.alert('Login Failed', result.error);
      }
    } catch (error) {
      addLog(`❌ Login error: ${error.message}`);
      Alert.alert('Error', error.message);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔧 Simple Auth Test</Text>
      <Text style={styles.status}>{status}</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={[styles.button, styles.primaryButton]} onPress={testDatabaseInit}>
          <Text style={styles.buttonText}>📊 Test DB</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.button, styles.successButton]} onPress={testLogin}>
          <Text style={styles.buttonText}>🔐 Test Login</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.button, styles.warningButton]} onPress={clearLogs}>
          <Text style={styles.buttonText}>🧹 Clear</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.logsTitle}>📝 Test Logs:</Text>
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
  status: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    padding: 10,
    backgroundColor: 'white',
    borderRadius: 8,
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

export default TestSimpleAuth;
