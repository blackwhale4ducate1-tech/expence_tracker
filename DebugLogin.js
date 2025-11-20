import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { simpleHash } from './src/utils/simpleHash';
import databaseService from './src/services/DatabaseService';

const DebugLogin = () => {
  const [status, setStatus] = useState('Checking...');
  const [logs, setLogs] = useState([]);

  const addLog = (message) => {
    console.log(message);
    setLogs(prev => [...prev, message]);
  };

  useEffect(() => {
    checkLoginIssue();
  }, []);

  const checkLoginIssue = async () => {
    try {
      addLog('🔍 Checking login issue...');
      
      // Initialize database
      await databaseService.initDatabase();
      addLog('✅ Database initialized');
      
      // Check admin user
      const user = await databaseService.getUser('admin@expense.com');
      if (!user) {
        addLog('❌ Admin user not found');
        setStatus('Admin user missing');
        return;
      }
      
      addLog(`👤 Found user: ${user.name} (${user.email})`);
      addLog(`🔐 Stored hash: ${user.password_hash}`);
      
      // Test hash function
      const testPassword = 'Admin@123';
      const generatedHash = simpleHash(testPassword);
      addLog(`🔑 Generated hash for '${testPassword}': ${generatedHash}`);
      
      // Compare hashes
      const hashesMatch = generatedHash === user.password_hash;
      addLog(`✅ Hashes match: ${hashesMatch}`);
      
      if (hashesMatch) {
        setStatus('✅ Login should work!');
        addLog('🎉 Login credentials are correct!');
      } else {
        setStatus('❌ Hash mismatch - fixing...');
        await fixAdminUser();
      }
      
    } catch (error) {
      addLog(`❌ Error: ${error.message}`);
      setStatus('Error occurred');
    }
  };

  const fixAdminUser = async () => {
    try {
      addLog('🔧 Fixing admin user...');
      
      // Generate correct hash
      const correctHash = simpleHash('Admin@123');
      addLog(`🔑 Correct hash: ${correctHash}`);
      
      // Update database directly
      const db = databaseService.getDatabase();
      await db.executeSql(
        'UPDATE users SET password_hash = ? WHERE email = ?',
        [correctHash, 'admin@expense.com']
      );
      
      addLog('✅ Admin user password hash updated');
      
      // Verify fix
      const updatedUser = await databaseService.getUser('admin@expense.com');
      addLog(`🔐 New stored hash: ${updatedUser.password_hash}`);
      
      const newHashesMatch = correctHash === updatedUser.password_hash;
      addLog(`✅ Fix successful: ${newHashesMatch}`);
      
      if (newHashesMatch) {
        setStatus('✅ Fixed! Login should work now!');
        Alert.alert(
          '🎉 Fixed!',
          'Admin login has been fixed!\n\nCredentials:\nEmail: admin@expense.com\nPassword: Admin@123',
          [{ text: 'OK' }]
        );
      }
      
    } catch (error) {
      addLog(`❌ Fix error: ${error.message}`);
      setStatus('Fix failed');
    }
  };

  const testLoginAgain = async () => {
    try {
      addLog('🧪 Testing login...');
      
      const user = await databaseService.getUser('admin@expense.com');
      const testHash = simpleHash('Admin@123');
      
      if (testHash === user.password_hash) {
        addLog('✅ Login test passed!');
        Alert.alert('Success!', 'Login should work now!');
      } else {
        addLog('❌ Login test failed');
        Alert.alert('Failed', 'Still having issues');
      }
    } catch (error) {
      addLog(`❌ Test error: ${error.message}`);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔧 Login Debug</Text>
      <Text style={styles.status}>{status}</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={checkLoginIssue}>
          <Text style={styles.buttonText}>🔍 Check Again</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.button} onPress={testLoginAgain}>
          <Text style={styles.buttonText}>🧪 Test Login</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.credentialsTitle}>🔐 Admin Credentials:</Text>
      <View style={styles.credentialsBox}>
        <Text style={styles.credentialsText}>Email: admin@expense.com</Text>
        <Text style={styles.credentialsText}>Password: Admin@123</Text>
      </View>

      <Text style={styles.logsTitle}>📝 Debug Logs:</Text>
      <View style={styles.logsContainer}>
        {logs.map((log, index) => (
          <Text key={index} style={styles.logText}>{log}</Text>
        ))}
      </View>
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
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    minWidth: 120,
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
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
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 10,
    flex: 1,
  },
  logText: {
    fontSize: 12,
    marginBottom: 3,
    fontFamily: 'monospace',
  },
});

export default DebugLogin;
