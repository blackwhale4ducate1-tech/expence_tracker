import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { verifyStoragePersistence, clearAllStorageData, getStorageInfo, initializeStorageServices } from '../../utils/storageVerification';

const StorageTestPanel = () => {
  const [testResults, setTestResults] = useState(null);
  const [storageInfo, setStorageInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const runStorageTest = async () => {
    setLoading(true);
    try {
      const results = await verifyStoragePersistence();
      setTestResults(results);
      
      if (results.overall) {
        Alert.alert('Success', 'All storage services are working correctly!');
      } else {
        Alert.alert('Warning', 'Some storage services have issues. Check the results below.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to run storage test: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getInfo = async () => {
    setLoading(true);
    try {
      const info = await getStorageInfo();
      setStorageInfo(info);
    } catch (error) {
      Alert.alert('Error', 'Failed to get storage info: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const clearData = async () => {
    Alert.alert(
      'Clear All Data',
      'Are you sure you want to clear all stored data? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const result = await clearAllStorageData();
              if (result.success) {
                Alert.alert('Success', 'All data cleared successfully');
                setStorageInfo(null);
                setTestResults(null);
              } else {
                Alert.alert('Error', result.error || 'Failed to clear data');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to clear data: ' + error.message);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const initializeServices = async () => {
    setLoading(true);
    try {
      const result = await initializeStorageServices();
      if (result.success) {
        Alert.alert('Success', 'Storage services initialized successfully');
      } else {
        Alert.alert('Error', result.error || 'Failed to initialize services');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to initialize services: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (success) => {
    return success ? '#4CAF50' : '#F44336';
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Storage Test Panel</Text>
      <Text style={styles.subtitle}>Test and verify AsyncStorage persistence</Text>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={runStorageTest}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? 'Testing...' : 'Run Storage Test'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={getInfo}
          disabled={loading}
        >
          <Text style={[styles.buttonText, styles.secondaryButtonText]}>
            Get Storage Info
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.warningButton]}
          onPress={initializeServices}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            Initialize Services
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.dangerButton]}
          onPress={clearData}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            Clear All Data
          </Text>
        </TouchableOpacity>
      </View>

      {testResults && (
        <View style={styles.resultsContainer}>
          <Text style={styles.resultsTitle}>Test Results</Text>
          
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Overall Status:</Text>
            <Text style={[styles.resultValue, { color: getStatusColor(testResults.overall) }]}>
              {testResults.overall ? 'PASSED' : 'FAILED'}
            </Text>
          </View>

          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Tasks Service:</Text>
            <Text style={[styles.resultValue, { color: getStatusColor(testResults.tasks.success) }]}>
              {testResults.tasks.success ? 'PASSED' : 'FAILED'}
            </Text>
          </View>
          {testResults.tasks.error && (
            <Text style={styles.errorText}>{testResults.tasks.error}</Text>
          )}

          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Notes Service:</Text>
            <Text style={[styles.resultValue, { color: getStatusColor(testResults.notes.success) }]}>
              {testResults.notes.success ? 'PASSED' : 'FAILED'}
            </Text>
          </View>
          {testResults.notes.error && (
            <Text style={styles.errorText}>{testResults.notes.error}</Text>
          )}

          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Skills Service:</Text>
            <Text style={[styles.resultValue, { color: getStatusColor(testResults.skills.success) }]}>
              {testResults.skills.success ? 'PASSED' : 'FAILED'}
            </Text>
          </View>
          {testResults.skills.error && (
            <Text style={styles.errorText}>{testResults.skills.error}</Text>
          )}

          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Expenses Service:</Text>
            <Text style={[styles.resultValue, { color: getStatusColor(testResults.expenses.success) }]}>
              {testResults.expenses.success ? 'PASSED' : 'FAILED'}
            </Text>
          </View>
          {testResults.expenses.error && (
            <Text style={styles.errorText}>{testResults.expenses.error}</Text>
          )}
        </View>
      )}

      {storageInfo && (
        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>Storage Information</Text>
          
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Tasks:</Text>
            <Text style={styles.infoValue}>
              {storageInfo.tasks.count} items ({storageInfo.tasks.status})
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Notes:</Text>
            <Text style={styles.infoValue}>
              {storageInfo.notes.count} items ({storageInfo.notes.status})
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Skills:</Text>
            <Text style={styles.infoValue}>
              {storageInfo.skills.count} items ({storageInfo.skills.status})
            </Text>
          </View>

          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Expenses:</Text>
            <Text style={styles.infoValue}>
              {storageInfo.expenses.count} items ({storageInfo.expenses.status})
            </Text>
          </View>
        </View>
      )}
    </ScrollView>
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
    marginBottom: 8,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#2196F3',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  warningButton: {
    backgroundColor: '#FF9800',
  },
  dangerButton: {
    backgroundColor: '#F44336',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#2196F3',
  },
  resultsContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  resultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  resultLabel: {
    fontSize: 16,
    color: '#333',
  },
  resultValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorText: {
    fontSize: 14,
    color: '#F44336',
    marginLeft: 10,
    marginBottom: 10,
  },
  infoContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  infoLabel: {
    fontSize: 16,
    color: '#333',
  },
  infoValue: {
    fontSize: 16,
    color: '#666',
  },
});

export default StorageTestPanel;
