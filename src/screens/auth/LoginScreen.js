import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../../theme/theme';
import databaseService from '../../services/DatabaseService';

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('admin@expense.com');
  const [password, setPassword] = useState('Admin@123');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { login, error, clearError, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;
  

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContainer: {
      flexGrow: 1,
      justifyContent: 'center',
      padding: spacing.xl,
    },
    logoContainer: {
      alignItems: 'center',
      marginBottom: spacing['4xl'],
    },
    logoIcon: {
      width: 80,
      height: 80,
      borderRadius: 20,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.lg,
      ...elevation.level2,
    },
    logoText: {
      ...typography.headlineMedium,
      color: colors.onSurface,
      textAlign: 'center',
    },
    logoSubtext: {
      ...typography.bodyMedium,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      marginTop: spacing.sm,
    },
    formContainer: {
      marginBottom: spacing.xl,
    },
    inputContainer: {
      marginBottom: spacing.lg,
    },
    inputLabel: {
      ...typography.labelLarge,
      color: colors.onSurface,
      marginBottom: spacing.sm,
    },
    inputWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.outline,
      paddingHorizontal: spacing.lg,
    },
    inputWrapperFocused: {
      borderColor: colors.primary,
      backgroundColor: colors.surface,
    },
    input: {
      flex: 1,
      ...typography.bodyLarge,
      color: colors.onSurface,
      paddingVertical: spacing.lg,
    },
    inputIcon: {
      marginRight: spacing.md,
    },
    passwordToggle: {
      padding: spacing.sm,
      marginLeft: spacing.sm,
    },
    rememberMeContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.xl,
    },
    checkbox: {
      width: 20,
      height: 20,
      borderRadius: 4,
      borderWidth: 2,
      borderColor: colors.primary,
      marginRight: spacing.md,
      justifyContent: 'center',
      alignItems: 'center',
    },
    checkboxChecked: {
      backgroundColor: colors.primary,
    },
    rememberMeText: {
      ...typography.bodyMedium,
      color: colors.onSurface,
      flex: 1,
    },
    loginButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      marginBottom: spacing.md,
      ...elevation.level1,
    },
    loginButtonDisabled: {
      backgroundColor: colors.outline,
    },
    loginButtonText: {
      ...typography.labelLarge,
      color: colors.onPrimary,
      fontWeight: '600',
    },
    demoContainer: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginBottom: spacing.xl,
      borderWidth: 1,
      borderColor: colors.outline,
    },
    demoTitle: {
      ...typography.titleMedium,
      color: colors.onSurface,
      marginBottom: spacing.sm,
    },
    demoText: {
      ...typography.bodySmall,
      color: colors.onSurfaceVariant,
      lineHeight: 18,
    },
    errorContainer: {
      backgroundColor: colors.error + '20',
      borderRadius: 8,
      padding: spacing.md,
      marginBottom: spacing.lg,
      borderLeftWidth: 4,
      borderLeftColor: colors.error,
    },
    errorText: {
      ...typography.bodyMedium,
      color: colors.error,
    },
    forgotPasswordContainer: {
      alignItems: 'center',
      marginTop: spacing.lg,
    },
    forgotPasswordText: {
      ...typography.bodyMedium,
      color: colors.primary,
      textAlign: 'center',
    },
    resetButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: 12,
      marginTop: spacing.md,
      gap: spacing.sm,
    },
    resetButtonText: {
      ...typography.labelMedium,
      fontWeight: '600',
    },
    registerContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: spacing.xl,
      paddingTop: spacing.xl,
      borderTopWidth: 1,
      borderTopColor: colors.outline,
    },
    registerText: {
      ...typography.bodyMedium,
      color: colors.onSurfaceVariant,
    },
    registerLink: {
      ...typography.bodyMedium,
      color: colors.primary,
      fontWeight: '600',
      marginLeft: spacing.sm,
    },
    loadingOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.background + 'CC',
      justifyContent: 'center',
      alignItems: 'center',
    },
  });

  useEffect(() => {
    if (error) {
      Alert.alert('Login Error', error, [
        { text: 'OK', onPress: clearError }
      ]);
    }
  }, [error]);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setIsLoading(true);
      clearError();
      await login(email, password);
    } catch (error) {
      console.error('Login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDatabaseReset = async () => {
    Alert.alert(
      'Reset Database',
      'This will fix database schema issues. All data will be recreated with correct structure. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset & Fix',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoading(true);
              console.log('🔧 Resetting database...');
              await databaseService.resetDatabase();
              console.log('✅ Database reset completed');
              Alert.alert(
                'Success!', 
                'Database has been reset with correct schema. You can now login with:\n\nEmail: admin@expense.com\nPassword: Admin@123',
                [{ text: 'OK' }]
              );
            } catch (error) {
              console.error('Database reset error:', error);
              Alert.alert('Error', 'Failed to reset database: ' + error.message);
            } finally {
              setIsLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Forgot Password',
      'This feature will be available in a future update. For admin access, use:\nEmail: admin@expense.com\nPassword: Admin@123',
      [{ text: 'OK' }]
    );
  };

  const handleRegister = () => {
    Alert.alert(
      'Registration',
      'Registration feature will be available in a future update. For now, please use the demo account.',
      [{ text: 'OK' }]
    );
  };

  const isFormValid = email.trim() && password.trim();

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo Section */}
          <View style={styles.logoContainer}>
            <View style={styles.logoIcon}>
              <Icon name="account-balance-wallet" size={40} color={colors.onPrimary} />
            </View>
            <Text style={styles.logoText}>Expense Tracker</Text>
            <Text style={styles.logoSubtext}>
              Track expenses, manage tasks, develop skills
            </Text>
          </View>

          {/* Demo Account Info */}
          <View style={styles.demoContainer}>
            <Text style={styles.demoTitle}>🎯 Demo Account</Text>
            <Text style={styles.demoText}>
              Use the pre-filled credentials to explore the app with sample data including expenses, tasks, habits, and skills.
            </Text>
          </View>

          {/* Error Display */}
          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Login Form */}
          <View style={styles.formContainer}>
            {/* Email Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email</Text>
              <View style={[styles.inputWrapper]}>
                <Icon 
                  name="email" 
                  size={20} 
                  color={colors.onSurfaceVariant} 
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email"
                  placeholderTextColor={colors.placeholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={[styles.inputWrapper]}>
                <Icon 
                  name="lock" 
                  size={20} 
                  color={colors.onSurfaceVariant} 
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.passwordToggle}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Icon
                    name={showPassword ? 'visibility-off' : 'visibility'}
                    size={20}
                    color={colors.onSurfaceVariant}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Remember Me */}
            <TouchableOpacity
              style={styles.rememberMeContainer}
              onPress={() => setRememberMe(!rememberMe)}
            >
              <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                {rememberMe && (
                  <Icon name="check" size={14} color={colors.onPrimary} />
                )}
              </View>
              <Text style={styles.rememberMeText}>
                Remember me
              </Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
              style={[
                styles.loginButton,
                (!isFormValid || isLoading) && styles.loginButtonDisabled
              ]}
              onPress={handleLogin}
              disabled={!isFormValid || isLoading}
            >
              <Text style={styles.loginButtonText}>
                {isLoading ? 'Signing In...' : 'Sign In'}
              </Text>
            </TouchableOpacity>


            {/* Forgot Password */}
            <TouchableOpacity
              style={styles.forgotPasswordContainer}
              onPress={handleForgotPassword}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Database Reset Button */}
            <TouchableOpacity
              style={[styles.resetButton, { backgroundColor: colors.warning }]}
              onPress={handleDatabaseReset}
              disabled={isLoading}
            >
              <Icon name="refresh" size={20} color={colors.onPrimary} />
              <Text style={[styles.resetButtonText, { color: colors.onPrimary }]}>
                Fix Database Issues
              </Text>
            </TouchableOpacity>
          </View>

          {/* Register Link */}
          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>Don't have an account?</Text>
            <TouchableOpacity onPress={handleRegister}>
              <Text style={styles.registerLink}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Loading Overlay */}
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default LoginScreen;
