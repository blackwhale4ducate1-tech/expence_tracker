import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../../theme/theme';
import databaseService from '../../services/DatabaseService';

const DatabaseDebugScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  
  const { theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  const addLog = (message) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  const resetDatabase = async () => {
    Alert.alert(
      'Reset Database',
      'This will delete all data and recreate the database with correct schema. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              addLog('Starting database reset...');
              
              await databaseService.resetDatabase();
              addLog('Database reset completed successfully!');
              
              Alert.alert('Success', 'Database has been reset. Please restart the app.');
            } catch (error) {
              addLog(`Error: ${error.message}`);
              Alert.alert('Error', 'Failed to reset database');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const testOperations = async () => {
    try {
      setLoading(true);
      addLog('Testing database operations...');
      
      const userId = 1; // Admin user
      
      // Test task creation
      try {
        const taskId = await databaseService.addTask(userId, {
          title: 'Test Task',
          description: 'Test Description',
          category: 'General',
          priority: 'Medium',
          due_date: new Date().toISOString().split('T')[0]
        });
        addLog(`✅ Task created successfully with ID: ${taskId}`);
      } catch (error) {
        addLog(`❌ Task creation failed: ${error.message}`);
      }
      
      // Test skill creation
      try {
        const skillId = await databaseService.addSkill(userId, {
          title: 'Test Skill',
          level: 'Beginner',
          description: 'Test Description',
          progress: 0,
          color: '#6200EE'
        });
        addLog(`✅ Skill created successfully with ID: ${skillId}`);
      } catch (error) {
        addLog(`❌ Skill creation failed: ${error.message}`);
      }
      
      // Test note creation
      try {
        const noteId = await databaseService.addNote(userId, {
          date: new Date().toISOString().split('T')[0],
          content: 'Test Note',
          mood: '😊'
        });
        addLog(`✅ Note created successfully with ID: ${noteId}`);
      } catch (error) {
        addLog(`❌ Note creation failed: ${error.message}`);
      }
      
      // Test expense creation
      try {
        const expenseId = await databaseService.addExpense(userId, {
          amount: 100,
          category: 'Food',
          description: 'Test Expense',
          payment_method: 'Cash',
          date: new Date().toISOString().split('T')[0]
        });
        addLog(`✅ Expense created successfully with ID: ${expenseId}`);
      } catch (error) {
        addLog(`❌ Expense creation failed: ${error.message}`);
      }
      
      addLog('Database operations test completed!');
      
    } catch (error) {
      addLog(`❌ Test failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      backgroundColor: colors.surface,
      ...elevation.level1,
    },
    backButton: {
      marginRight: spacing.md,
    },
    headerTitle: {
      ...typography.titleLarge,
      color: colors.onSurface,
      fontWeight: '600',
    },
    content: {
      flex: 1,
      padding: spacing.lg,
    },
    section: {
      marginBottom: spacing.xl,
    },
    sectionTitle: {
      ...typography.titleMedium,
      color: colors.onSurface,
      fontWeight: '600',
      marginBottom: spacing.md,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: spacing.md,
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    dangerButton: {
      backgroundColor: colors.error,
    },
    buttonDisabled: {
      backgroundColor: colors.outline,
    },
    buttonText: {
      ...typography.labelLarge,
      color: colors.onPrimary,
      fontWeight: '600',
    },
    logsContainer: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.md,
      maxHeight: 300,
      ...elevation.level1,
    },
    logText: {
      ...typography.bodySmall,
      color: colors.onSurface,
      fontFamily: 'monospace',
      marginBottom: 4,
    },
    clearButton: {
      alignSelf: 'flex-end',
      padding: spacing.xs,
      marginBottom: spacing.sm,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Database Debug</Text>
      </View>

      <ScrollView style={styles.content}>
        {/* Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Database Actions</Text>
          
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={testOperations}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Testing...' : 'Test All Operations'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.dangerButton, loading && styles.buttonDisabled]}
            onPress={resetDatabase}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Resetting...' : 'Reset Database (Danger!)'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Logs */}
        <View style={styles.section}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.sectionTitle}>Debug Logs</Text>
            {logs.length > 0 && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={() => setLogs([])}
              >
                <Icon name="clear" size={20} color={colors.onSurface} />
              </TouchableOpacity>
            )}
          </View>
          
          <View style={styles.logsContainer}>
            {logs.length === 0 ? (
              <Text style={[styles.logText, { color: colors.onSurfaceVariant }]}>
                No logs yet. Run a test to see debug information.
              </Text>
            ) : (
              logs.map((log, index) => (
                <Text key={index} style={styles.logText}>
                  {log}
                </Text>
              ))
            )}
          </View>
        </View>

        {/* Instructions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          <Text style={[styles.logText, { color: colors.onSurfaceVariant }]}>
            1. Use "Test All Operations" to verify database functionality{'\n'}
            2. If tests fail, use "Reset Database" to fix schema issues{'\n'}
            3. After reset, restart the app for best results{'\n'}
            4. Check logs for detailed error information
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default DatabaseDebugScreen;
