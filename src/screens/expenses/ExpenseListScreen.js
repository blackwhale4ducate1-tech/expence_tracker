import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';
import expenseService from '../../services/ExpenseService';
import PersistenceDebugPanel from '../../components/debug/PersistenceDebugPanel';
import { format } from 'date-fns';

const ExpenseListScreen = ({ navigation }) => {
  const [expenses, setExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showDebugPanel, setShowDebugPanel] = useState(false);
  const [statistics, setStatistics] = useState({
    totalExpenses: 0,
    totalAmount: 0,
    averageAmount: 0,
  });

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
      backgroundColor: colors.background,
    },
    loadingText: {
      ...typography.body1,
      color: colors.onSurfaceVariant,
      marginTop: spacing.md,
    },
    header: {
      backgroundColor: colors.surface,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      ...getShadowStyle('small'),
    },
    headerTitle: {
      ...typography.h6,
      color: colors.onSurface,
      marginBottom: spacing.sm,
    },
    statsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    statItem: {
      alignItems: 'center',
    },
    statValue: {
      ...typography.subtitle1,
      color: colors.primary,
      fontWeight: 'bold',
    },
    statLabel: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      marginTop: spacing.xs,
    },
    listContainer: {
      flex: 1,
      paddingHorizontal: spacing.lg,
    },
    expenseCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginVertical: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      ...getShadowStyle('small'),
    },
    expenseIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.primary + '20',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
    },
    expenseContent: {
      flex: 1,
    },
    expenseTitle: {
      ...typography.subtitle1,
      color: colors.onSurface,
      marginBottom: spacing.xs,
    },
    expenseDetails: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.xs,
    },
    expenseCategory: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      backgroundColor: colors.surfaceVariant,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: 12,
      marginRight: spacing.sm,
    },
    expenseDate: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
    },
    expenseDescription: {
      ...typography.body2,
      color: colors.onSurfaceVariant,
      fontStyle: 'italic',
    },
    expenseAmount: {
      alignItems: 'flex-end',
    },
    amountText: {
      ...typography.h6,
      color: colors.error,
      fontWeight: 'bold',
    },
    paymentMethod: {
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
    fab: {
      position: 'absolute',
      bottom: spacing.xl,
      right: spacing.xl,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      ...getShadowStyle('large'),
    },
    deleteButton: {
      backgroundColor: colors.error,
      borderRadius: 8,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      marginLeft: spacing.sm,
    },
    deleteButtonText: {
      ...typography.caption,
      color: colors.onPrimary,
      fontWeight: 'bold',
    },
    debugButton: {
      position: 'absolute',
      top: spacing.lg,
      right: spacing.lg,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.secondary,
      justifyContent: 'center',
      alignItems: 'center',
      ...getShadowStyle('small'),
    },
  }));

  // Load expenses when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadExpenses();
    }, [])
  );

  const loadExpenses = async () => {
    try {
      console.log('Loading expenses...');
      setIsLoading(true);
      
      const [expensesResult, statsResult] = await Promise.all([
        expenseService.getAllExpenses(),
        expenseService.getExpenseStatistics()
      ]);

      if (expensesResult.success) {
        console.log(`Loaded ${expensesResult.expenses.length} expenses`);
        setExpenses(expensesResult.expenses);
      } else {
        console.error('Failed to load expenses:', expensesResult.error);
        Alert.alert('Error', 'Failed to load expenses: ' + expensesResult.error);
        setExpenses([]);
      }

      if (statsResult.success) {
        setStatistics(statsResult.statistics);
      }
    } catch (error) {
      console.error('Error loading expenses:', error);
      Alert.alert('Error', 'Failed to load expenses');
      setExpenses([]);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadExpenses();
    setIsRefreshing(false);
  };

  const handleDeleteExpense = (expense) => {
    Alert.alert(
      'Delete Expense',
      `Are you sure you want to delete "${expense.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await expenseService.deleteExpense(expense.id);
              if (result.success) {
                Alert.alert('Success', 'Expense deleted successfully');
                await loadExpenses(); // Reload the list
              } else {
                Alert.alert('Error', result.error);
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete expense');
            }
          }
        }
      ]
    );
  };

  const handleEditExpense = (expense) => {
    navigation.navigate('EditExpense', { expenseId: expense.id });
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

  const formatCurrency = (amount) => {
    return `$${amount.toFixed(2)}`;
  };

  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'MMM d, yyyy');
    } catch (error) {
      return dateString;
    }
  };

  const renderExpenseItem = ({ item }) => (
    <TouchableOpacity
      style={styles.expenseCard}
      onPress={() => handleEditExpense(item)}
      activeOpacity={0.7}
    >
      <View style={styles.expenseIcon}>
        <Icon
          name={getCategoryIcon(item.category)}
          size={24}
          color={colors.primary}
        />
      </View>
      
      <View style={styles.expenseContent}>
        <Text style={styles.expenseTitle} numberOfLines={1}>
          {item.title}
        </Text>
        
        <View style={styles.expenseDetails}>
          <Text style={styles.expenseCategory}>{item.category}</Text>
          <Text style={styles.expenseDate}>{formatDate(item.date)}</Text>
        </View>
        
        {item.description ? (
          <Text style={styles.expenseDescription} numberOfLines={1}>
            {item.description}
          </Text>
        ) : null}
      </View>
      
      <View style={styles.expenseAmount}>
        <Text style={styles.amountText}>
          {formatCurrency(item.amount)}
        </Text>
        <Text style={styles.paymentMethod}>{item.paymentMethod}</Text>
        
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteExpense(item)}
        >
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon
        name="account-balance-wallet"
        size={80}
        color={colors.onSurfaceVariant}
        style={styles.emptyStateIcon}
      />
      <Text style={styles.emptyStateTitle}>Nothing is added yet</Text>
      <Text style={styles.emptyStateText}>
        Start tracking your expenses by adding your first expense item. 
        Tap the + button to get started!
      </Text>
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate('AddExpense')}
      >
        <Text style={styles.addButtonText}>Add Your First Expense</Text>
      </TouchableOpacity>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>Expense Summary</Text>
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{statistics.totalExpenses}</Text>
          <Text style={styles.statLabel}>Total Items</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{formatCurrency(statistics.totalAmount)}</Text>
          <Text style={styles.statLabel}>Total Amount</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{formatCurrency(statistics.averageAmount)}</Text>
          <Text style={styles.statLabel}>Average</Text>
        </View>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading your expenses...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {expenses.length > 0 && renderHeader()}
      
      <View style={styles.listContainer}>
        <FlatList
          data={expenses}
          renderItem={renderExpenseItem}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={expenses.length === 0 ? { flex: 1 } : null}
        />
      </View>

      {expenses.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('AddExpense')}
          activeOpacity={0.8}
        >
          <Icon name="add" size={28} color={colors.onPrimary} />
        </TouchableOpacity>
      )}

      {/* Debug Panel - Development Only */}
      {__DEV__ && (
        <TouchableOpacity
          style={styles.debugButton}
          onPress={() => setShowDebugPanel(true)}
          activeOpacity={0.8}
        >
          <Icon name="bug-report" size={20} color={colors.onSecondary} />
        </TouchableOpacity>
      )}

      {/* Debug Panel Modal */}
      <Modal
        visible={showDebugPanel}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <PersistenceDebugPanel onClose={() => setShowDebugPanel(false)} />
      </Modal>
    </SafeAreaView>
  );
};

export default ExpenseListScreen;
