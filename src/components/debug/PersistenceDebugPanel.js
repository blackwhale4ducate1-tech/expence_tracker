import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { persistenceTest } from '../../utils/persistenceTest';
import { persistenceVerification } from '../../utils/persistenceVerification';
import { startupVerification } from '../../utils/startupVerification';

const PersistenceDebugPanel = ({ onClose }) => {
  const [isRunning, setIsRunning] = useState(false);
  const [lastResults, setLastResults] = useState(null);
  const { colors, typography, spacing } = useTheme();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      padding: spacing.lg,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.xl,
    },
    title: {
      ...typography.h6,
      color: colors.onBackground,
    },
    closeButton: {
      backgroundColor: colors.surface,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 8,
    },
    closeButtonText: {
      ...typography.button,
      color: colors.onSurface,
    },
    section: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginBottom: spacing.lg,
    },
    sectionTitle: {
      ...typography.subtitle1,
      color: colors.onSurface,
      marginBottom: spacing.md,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 8,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      marginBottom: spacing.sm,
      alignItems: 'center',
    },
    buttonDisabled: {
      backgroundColor: colors.disabled,
    },
    buttonText: {
      ...typography.button,
      color: colors.onPrimary,
    },
    secondaryButton: {
      backgroundColor: colors.secondary,
    },
    warningButton: {
      backgroundColor: colors.error,
    },
    resultContainer: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      padding: spacing.md,
      marginTop: spacing.md,
    },
    resultText: {
      ...typography.body2,
      color: colors.onSurfaceVariant,
      fontFamily: 'monospace',
    },
    successText: {
      color: colors.success,
    },
    errorText: {
      color: colors.error,
    },
  });

  const runTest = async (testFunction, testName) => {
    if (isRunning) return;
    
    setIsRunning(true);
    try {
      console.log(`🧪 Running ${testName}...`);
      const result = await testFunction();
      setLastResults({ testName, result, timestamp: new Date() });
      
      Alert.alert(
        testName,
        result.success ? 'Test passed! ✅' : `Test failed: ${result.error || 'Unknown error'}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', `Test failed: ${error.message}`);
      setLastResults({ testName, result: { success: false, error: error.message }, timestamp: new Date() });
    } finally {
      setIsRunning(false);
    }
  };

  const formatResults = (results) => {
    if (!results) return 'No results yet';
    
    const { testName, result, timestamp } = results;
    let output = `=== ${testName} ===\n`;
    output += `Time: ${timestamp.toLocaleTimeString()}\n`;
    output += `Status: ${result.success ? '✅ PASSED' : '❌ FAILED'}\n`;
    
    if (result.error) {
      output += `Error: ${result.error}\n`;
    }
    
    if (result.results) {
      output += '\nDetailed Results:\n';
      Object.entries(result.results).forEach(([key, value]) => {
        if (typeof value === 'object' && value.success !== undefined) {
          output += `  ${key}: ${value.success ? '✅' : '❌'} ${value.message || ''}\n`;
        } else {
          output += `  ${key}: ${JSON.stringify(value)}\n`;
        }
      });
    }
    
    if (result.summary) {
      output += `\nSummary: ${result.summary}\n`;
    }
    
    return output;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Persistence Debug Panel</Text>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>Close</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Tests</Text>
          
          <TouchableOpacity
            style={[styles.button, isRunning && styles.buttonDisabled]}
            onPress={() => runTest(
              () => persistenceVerification.logStorageStatus(),
              'Storage Status Check'
            )}
            disabled={isRunning}
          >
            <Text style={styles.buttonText}>Check Storage Status</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton, isRunning && styles.buttonDisabled]}
            onPress={() => runTest(
              () => startupVerification.verifyAllServices(),
              'Service Verification'
            )}
            disabled={isRunning}
          >
            <Text style={styles.buttonText}>Verify All Services</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton, isRunning && styles.buttonDisabled]}
            onPress={() => runTest(
              () => persistenceVerification.testPersistence(),
              'Basic Persistence Test'
            )}
            disabled={isRunning}
          >
            <Text style={styles.buttonText}>Test Basic Persistence</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Comprehensive Tests</Text>
          
          <TouchableOpacity
            style={[styles.button, isRunning && styles.buttonDisabled]}
            onPress={() => runTest(
              () => persistenceTest.runCompleteTest(),
              'Complete Persistence Test'
            )}
            disabled={isRunning}
          >
            <Text style={styles.buttonText}>
              {isRunning ? 'Running...' : 'Run Complete Test'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton, isRunning && styles.buttonDisabled]}
            onPress={() => runTest(
              () => startupVerification.fullDiagnostic(),
              'Full Diagnostic'
            )}
            disabled={isRunning}
          >
            <Text style={styles.buttonText}>Full Diagnostic</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Management</Text>
          
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton, isRunning && styles.buttonDisabled]}
            onPress={() => runTest(
              () => persistenceTest.inspectStorage(),
              'Storage Inspection'
            )}
            disabled={isRunning}
          >
            <Text style={styles.buttonText}>Inspect Storage</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton, isRunning && styles.buttonDisabled]}
            onPress={() => runTest(
              () => persistenceVerification.createDataBackup(),
              'Create Data Backup'
            )}
            disabled={isRunning}
          >
            <Text style={styles.buttonText}>Create Backup</Text>
          </TouchableOpacity>
        </View>

        {lastResults && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Last Test Results</Text>
            <View style={styles.resultContainer}>
              <Text style={[
                styles.resultText,
                lastResults.result.success ? styles.successText : styles.errorText
              ]}>
                {formatResults(lastResults)}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          <Text style={[styles.resultText, { color: colors.onSurface }]}>
            1. Run "Check Storage Status" to see current data{'\n'}
            2. Run "Complete Persistence Test" to verify everything works{'\n'}
            3. Check console logs for detailed information{'\n'}
            4. If tests fail, check the error messages above{'\n'}
            {'\n'}
            This panel is only available in development mode.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default PersistenceDebugPanel;
