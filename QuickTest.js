import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { setupAuth } from './src/utils/setupAuth';
import { debugAuth } from './src/utils/debugAuth';

const QuickTest = () => {
  const [status, setStatus] = useState('Initializing...');
  const [logs, setLogs] = useState([]);

  const addLog = (message) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
    console.log(message);
  };

  useEffect(() => {
    const runSetup = async () => {
      try {
        addLog('🚀 Starting authentication setup...');
        const result = await setupAuth();
        
        if (result.success) {
          setStatus('✅ Ready to login!');
          addLog('✅ Authentication setup completed successfully');
        } else {
          setStatus('❌ Setup failed');
          addLog(`❌ Setup failed: ${result.error}`);
        }
      } catch (error) {
        setStatus('❌ Error occurred');
        addLog(`❌ Error: ${error.message}`);
      }
    };

    runSetup();
  }, []);

  const testLogin = async () => {
    try {
      addLog('🧪 Testing login...');
      const result = await debugAuth.testLogin();
      
      if (result.success) {
        addLog('✅ Login successful!');
        addLog(`User: ${result.user.name} (${result.user.email})`);
      } else {
        addLog(`❌ Login failed: ${result.error}`);
      }
    } catch (error) {
      addLog(`❌ Login error: ${error.message}`);
    }
  };

  const checkState = async () => {
    try {
      addLog('📊 Checking auth state...');
      await debugAuth.checkAuthState();
      addLog('✅ Check completed (see console for details)');
    } catch (error) {
      addLog(`❌ Check error: ${error.message}`);
    }
  };

  const resetAuth = async () => {
    try {
      addLog('🧹 Resetting auth...');
      await debugAuth.resetAuth();
      addLog('✅ Auth reset completed');
    } catch (error) {
      addLog(`❌ Reset error: ${error.message}`);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔧 Quick Auth Test</Text>
      <Text style={styles.status}>{status}</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={testLogin}>
          <Text style={styles.buttonText}>🔐 Test Login</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.button} onPress={checkState}>
          <Text style={styles.buttonText}>📊 Check State</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.button} onPress={resetAuth}>
          <Text style={styles.buttonText}>🧹 Reset Auth</Text>
        </TouchableOpacity>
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
  status: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 30,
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
    padding: 10,
    borderRadius: 8,
    minWidth: 80,
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 12,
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
    fontSize: 12,
    marginBottom: 5,
    fontFamily: 'monospace',
  },
});

export default QuickTest;
