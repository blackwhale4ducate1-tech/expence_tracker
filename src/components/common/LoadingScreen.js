import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';

const LoadingScreen = ({ message = 'Loading...' }) => {
  const { colors, typography, spacing, createStyles } = useTheme();

  const styles = createStyles(({ colors, typography, spacing }) => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      justifyContent: 'center',
      alignItems: 'center',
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
    },
    logoText: {
      ...typography.h5,
      color: colors.onBackground,
      textAlign: 'center',
    },
    loadingContainer: {
      alignItems: 'center',
    },
    loadingText: {
      ...typography.body1,
      color: colors.onSurfaceVariant,
      marginTop: spacing.lg,
      textAlign: 'center',
    },
    spinner: {
      marginBottom: spacing.md,
    },
  }));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.logoContainer}>
        <View style={styles.logoIcon}>
          <Icon name="account-balance-wallet" size={40} color={colors.onPrimary} />
        </View>
        <Text style={styles.logoText}>Expense Tracker</Text>
      </View>
      
      <View style={styles.loadingContainer}>
        <ActivityIndicator 
          size="large" 
          color={colors.primary} 
          style={styles.spinner}
        />
        <Text style={styles.loadingText}>{message}</Text>
      </View>
    </SafeAreaView>
  );
};

export default LoadingScreen;
