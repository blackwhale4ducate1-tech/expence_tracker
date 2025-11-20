import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';
import expenseService from '../../services/ExpenseService';
import { format, startOfMonth, endOfMonth } from 'date-fns';

const ExpenseSummaryScreen = ({ navigation }) => {
  const [statistics, setStatistics] = useState(null);
  const [monthlyExpenses, setMonthlyExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const { colors, typography, spacing, createStyles, getShadowStyle } = useTheme();

  const styles = createStyles(({ colors, typography, spacing }) => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      ...typography.body1,
      color: colors.onSurfaceVariant,
      marginTop: spacing.md,
    },
    scrollContainer: {
      padding: spacing.lg,
    },
    summaryCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      ...getShadowStyle('small'),
    },
    cardTitle: {
      ...typography.h6,
      color: colors.onSurface,
      marginBottom: spacing.md,
    },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: spacing.sm,
    },
    statLabel: {
      ...typography.body2,
      color: colors.onSurfaceVariant,
    },
    statValue: {
      ...typography.subtitle1,
      color: colors.onSurface,
      fontWeight: 'bold',
    },
    categoryCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      ...getShadowStyle('small'),
    },
    categoryItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    categoryItemLast: {
      borderBottomWidth: 0,
    },
    categoryInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    categoryIcon: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.primary + '20',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
    },
    categoryName: {
      ...typography.subtitle2,
      color: colors.onSurface,
      flex: 1,
    },
    categoryAmount: {
      ...typography.subtitle2,
      color: colors.error,
      fontWeight: 'bold',
    },
    categoryCount: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      marginTop: spacing.xs,
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
    },
    emptyStateIcon: {
      marginBottom: spacing.lg,
    },
    emptyStateTitle: {
      ...typography.h6,
      color: colors.onBackground,
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
    emptyStateText: {
      ...typography.body1,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 24,
      marginBottom: spacing.xl,
    },
    addButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
      ...getShadowStyle('small'),
    },
    addButtonText: {
      ...typography.button,
      color: colors.onPrimary,
    },
  }));

  useEffect(() => {
    loadSummaryData();
  }, []);

  const loadSummaryData = async () => {
    try {
      setIsLoading(true);
      
      const [statsResult, monthlyResult] = await Promise.all([
        expenseService.getExpenseStatistics(),
        expenseService.getExpensesByDateRange(
          format(startOfMonth(new Date()), 'yyyy-MM-dd'),
          format(endOfMonth(new Date()), 'yyyy-MM-dd')
        )
      ]);

      if (statsResult.success) {
        setStatistics(statsResult.statistics);
      }

      if (monthlyResult.success) {
        setMonthlyExpenses(monthlyResult.expenses);
      }
    } catch (error) {
      console.error('Error loading summary data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return `$${amount.toFixed(2)}`;
  };

  const getCategoryIcon = (category) => {
    const icons = {
      'Food': 'restaurant',
      'Transport': 'directions-car',
      'Shopping': 'shopping-bag',
      'Bills': 'receipt',
      'Entertainment': 'movie',
      'Health': 'local-hospital',
      'Education': 'school',
      'Other': 'category',
    };
    return icons[category] || 'category';
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading summary...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!statistics || statistics.totalExpenses === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyState}>
          <Icon
            name="assessment"
            size={80}
            color={colors.onSurfaceVariant}
            style={styles.emptyStateIcon}
          />
          <Text style={styles.emptyStateTitle}>No Data Available</Text>
          <Text style={styles.emptyStateText}>
            Add some expenses to see your spending summary and analytics.
          </Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddExpense')}
          >
            <Text style={styles.addButtonText}>Add Your First Expense</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Overall Statistics */}
        <View style={styles.summaryCard}>
          <Text style={styles.cardTitle}>📊 Overall Statistics</Text>
          
          <View style={styles.statsRow}>
            <Text style={styles.statLabel}>Total Expenses</Text>
            <Text style={styles.statValue}>{statistics.totalExpenses}</Text>
          </View>
          
          <View style={styles.statsRow}>
            <Text style={styles.statLabel}>Total Amount</Text>
            <Text style={styles.statValue}>{formatCurrency(statistics.totalAmount)}</Text>
          </View>
          
          <View style={styles.statsRow}>
            <Text style={styles.statLabel}>Average Amount</Text>
            <Text style={styles.statValue}>{formatCurrency(statistics.averageAmount)}</Text>
          </View>
          
          <View style={styles.statsRow}>
            <Text style={styles.statLabel}>Categories Used</Text>
            <Text style={styles.statValue}>{statistics.categoriesCount}</Text>
          </View>
        </View>

        {/* This Month */}
        <View style={styles.summaryCard}>
          <Text style={styles.cardTitle}>📅 This Month</Text>
          
          <View style={styles.statsRow}>
            <Text style={styles.statLabel}>Monthly Expenses</Text>
            <Text style={styles.statValue}>{monthlyExpenses.length}</Text>
          </View>
          
          <View style={styles.statsRow}>
            <Text style={styles.statLabel}>Monthly Total</Text>
            <Text style={styles.statValue}>
              {formatCurrency(monthlyExpenses.reduce((sum, expense) => sum + expense.amount, 0))}
            </Text>
          </View>
        </View>

        {/* Category Breakdown */}
        {Object.keys(statistics.categories).length > 0 && (
          <View style={styles.categoryCard}>
            <Text style={styles.cardTitle}>🏷️ Category Breakdown</Text>
            
            {Object.entries(statistics.categories)
              .sort(([,a], [,b]) => b.total - a.total)
              .map(([category, data], index, array) => (
                <View 
                  key={category} 
                  style={[
                    styles.categoryItem,
                    index === array.length - 1 && styles.categoryItemLast
                  ]}
                >
                  <View style={styles.categoryInfo}>
                    <View style={styles.categoryIcon}>
                      <Icon
                        name={getCategoryIcon(category)}
                        size={16}
                        color={colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.categoryName}>{category}</Text>
                      <Text style={styles.categoryCount}>
                        {data.count} expense{data.count !== 1 ? 's' : ''}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.categoryAmount}>
                    {formatCurrency(data.total)}
                  </Text>
                </View>
              ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default ExpenseSummaryScreen;
