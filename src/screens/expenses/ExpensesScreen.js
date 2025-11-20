import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Modal,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../../theme/theme';
import expenseService from '../../services/ExpenseService';
import { formatDisplayCurrency } from '../../utils/currency';
import CustomModal from '../../components/CustomModal';

const { width } = Dimensions.get('window');

const ExpensesScreen = ({ navigation }) => {
  const [expenses, setExpenses] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateFilter, setDateFilter] = useState('all'); // 'today', 'week', 'month', 'all'
  const [totals, setTotals] = useState({ totalSpent: 0, totalEarned: 0 });
  const [modalConfig, setModalConfig] = useState({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  
  const { user, refreshDashboard, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  useEffect(() => {
    loadExpenses();
    loadCategories();
  }, []);

  useEffect(() => {
    filterExpenses();
  }, [expenses, searchQuery, selectedCategory, selectedDate, dateFilter]);

  const loadExpenses = async () => {
    try {
      if (!user) return;
      
      setLoading(true);
      const result = await expenseService.getAllExpenses();
      if (result.success) {
        setExpenses(result.expenses);
      } else {
        console.error('Error loading expenses:', result.error);
        setExpenses([]);
        Alert.alert('Error', 'Failed to load expenses');
      }
    } catch (error) {
      console.error('Error loading expenses:', error);
      setExpenses([]);
      Alert.alert('Error', 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      // Set default categories for expenses
      const defaultCategories = [
        { name: 'All' },
        { name: 'Food', icon: '🍽️', color: '#FF6B6B' },
        { name: 'Transport', icon: '🚗', color: '#4ECDC4' },
        { name: 'Shopping', icon: '🛒', color: '#45B7D1' },
        { name: 'Bills', icon: '📄', color: '#96CEB4' },
        { name: 'Entertainment', icon: '🎬', color: '#FFEAA7' },
        { name: 'Health', icon: '🏥', color: '#DDA0DD' },
        { name: 'Education', icon: '📚', color: '#98D8C8' },
        { name: 'Other', icon: '📦', color: '#F7DC6F' }
      ];
      setCategories(defaultCategories);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadExpenses();
    await refreshDashboard();
    setRefreshing(false);
  }, [refreshDashboard]);

  const filterExpenses = () => {
    let filtered = expenses;

    // Filter by date
    if (dateFilter !== 'all') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const selectedDateNormalized = new Date(selectedDate);
      selectedDateNormalized.setHours(0, 0, 0, 0);
      
      filtered = filtered.filter(expense => {
        const expenseDate = new Date(expense.date || expense.createdAt);
        expenseDate.setHours(0, 0, 0, 0);
        
        switch (dateFilter) {
          case 'today':
            return expenseDate.getTime() === today.getTime();
          case 'week':
            const weekStart = new Date(today);
            weekStart.setDate(today.getDate() - today.getDay());
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);
            weekEnd.setHours(23, 59, 59, 999);
            return expenseDate >= weekStart && expenseDate <= weekEnd;
          case 'month':
            const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
            const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            monthEnd.setHours(23, 59, 59, 999);
            return expenseDate >= monthStart && expenseDate <= monthEnd;
          case 'selected':
            // Filter by the specific selected date
            return expenseDate.getTime() === selectedDateNormalized.getTime();
          default:
            return true;
        }
      });
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(expense =>
        expense.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        expense.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        expense.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by category
    if (selectedCategory && selectedCategory !== 'All') {
      filtered = filtered.filter(expense => expense.category === selectedCategory);
    }

    setFilteredExpenses(filtered);
    calculateTotals(filtered);
  };

  const calculateTotals = (expensesList) => {
    const totalSpent = expensesList
      .filter(expense => expense.type !== 'income')
      .reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
    
    const totalEarned = expensesList
      .filter(expense => expense.type === 'income')
      .reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
    
    setTotals({ totalSpent, totalEarned });
  };

  const onDateChange = (event, date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
      setDateFilter('selected'); // Set filter to selected when user picks a specific date
    }
  };

  const showModal = (type, title, message, onConfirm = null, showCancel = false) => {
    setModalConfig({ visible: true, type, title, message, onConfirm, showCancel });
  };

  const hideModal = () => {
    setModalConfig({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  };

  const deleteExpense = async (expenseId) => {
    showModal(
      'confirm',
      'Delete Expense',
      'Are you sure you want to delete this expense? This action cannot be undone.',
      async () => {
        try {
          const result = await expenseService.deleteExpense(expenseId);
          if (result.success) {
            await loadExpenses();
            await refreshDashboard();
            showModal('success', 'Success', 'Expense deleted successfully!');
          } else {
            showModal('error', 'Error', result.error || 'Failed to delete expense');
          }
        } catch (error) {
          console.error('Error deleting expense:', error);
          showModal('error', 'Error', 'Failed to delete expense');
        }
      },
      true
    );
  };

  const formatCurrency = (amount) => {
    return `$${parseFloat(amount).toFixed(2)}`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getCategoryColor = (category) => {
    const categoryData = categories.find(cat => cat.name === category);
    return categoryData?.color || colors.primary;
  };

  const getCategoryIcon = (category) => {
    const categoryData = categories.find(cat => cat.name === category);
    return categoryData?.icon || '📦';
  };

  const ExpenseItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.expenseItem, { backgroundColor: colors.surface }]}
      onPress={() => navigation.navigate('EditExpense', { expense: item })}
      activeOpacity={0.7}
    >
      <View style={styles.expenseContent}>
        <View style={styles.expenseLeft}>
          <View style={[
            styles.categoryIcon,
            { backgroundColor: getCategoryColor(item.category) + '20' }
          ]}>
            <Text style={styles.categoryEmoji}>{getCategoryIcon(item.category)}</Text>
          </View>
          <View style={styles.expenseDetails}>
            <Text style={[styles.expenseCategory, { color: colors.onSurface }]}>
              {item.title}
            </Text>
            <Text style={[styles.expenseNote, { color: colors.onSurfaceVariant }]}>
              {item.description || 'No description'}
            </Text>
            <View style={styles.expenseMetadata}>
              <Text style={[styles.expenseDate, { color: colors.onSurfaceVariant }]}>
                {formatDate(item.date)}
              </Text>
              <Text style={[styles.paymentMethod, { color: colors.onSurfaceVariant }]}>
                • {item.paymentMethod}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.expenseRight}>
          <Text style={[styles.expenseAmount, { color: colors.error }]}>
            {formatDisplayCurrency(item.amount)}
          </Text>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => deleteExpense(item.id)}
          >
            <Icon name="delete-outline" size={20} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const CategoryFilter = ({ category, isSelected, onPress }) => (
    <TouchableOpacity
      style={[
        styles.categoryFilter,
        {
          backgroundColor: isSelected ? colors.primaryContainer : colors.surfaceVariant,
        }
      ]}
      onPress={onPress}
    >
      <Text style={[
        styles.categoryFilterText,
        {
          color: isSelected ? colors.onPrimaryContainer : colors.onSurfaceVariant,
          fontWeight: isSelected ? '600' : '400',
        }
      ]}>
        {category.name}
      </Text>
    </TouchableOpacity>
  );

  const DateFilterChip = ({ filter, label, isSelected, onPress }) => (
    <TouchableOpacity
      style={[
        styles.filterChip,
        {
          backgroundColor: isSelected ? colors.primaryContainer : colors.surfaceVariant,
        },
      ]}
      onPress={onPress}
    >
      <Text style={[
        styles.filterText,
        {
          color: isSelected ? colors.onPrimaryContainer : colors.onSurfaceVariant,
          fontWeight: isSelected ? '600' : '400',
        },
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const TotalsCard = () => (
    <View style={[styles.totalsCard, { backgroundColor: colors.surface }]}>
      <View style={styles.totalsRow}>
        <View style={styles.totalItem}>
          <Icon name="trending-down" size={20} color={colors.error} />
          <Text style={[styles.totalLabel, { color: colors.onSurfaceVariant }]}>Spent</Text>
          <Text style={[styles.totalAmount, { color: colors.error }]}>
            {formatDisplayCurrency(totals.totalSpent)}
          </Text>
        </View>
        
        <View style={styles.totalDivider} />
        
        <View style={styles.totalItem}>
          <Icon name="trending-up" size={20} color={colors.success} />
          <Text style={[styles.totalLabel, { color: colors.onSurfaceVariant }]}>Earned</Text>
          <Text style={[styles.totalAmount, { color: colors.success }]}>
            {formatDisplayCurrency(totals.totalEarned)}
          </Text>
        </View>
        
        <View style={styles.totalDivider} />
        
        <View style={styles.totalItem}>
          <Icon name="account-balance" size={20} color={colors.primary} />
          <Text style={[styles.totalLabel, { color: colors.onSurfaceVariant }]}>Balance</Text>
          <Text style={[styles.totalAmount, { color: totals.totalEarned - totals.totalSpent >= 0 ? colors.success : colors.error }]}>
            {formatDisplayCurrency(totals.totalEarned - totals.totalSpent)}
          </Text>
        </View>
      </View>
    </View>
  );

  const EmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="receipt-long" size={64} color={colors.onSurfaceVariant} />
      <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
        No expenses found
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.onSurfaceVariant }]}>
        {searchQuery || selectedCategory !== 'All' || dateFilter !== 'all'
          ? 'Try adjusting your filters'
          : 'Start tracking your expenses by tapping the + button'
        }
      </Text>
    </View>
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      backgroundColor: colors.surface,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      ...elevation.level1,
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    title: {
      ...typography.headlineSmall,
      color: colors.onSurface,
      fontWeight: '600',
    },
    addButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    searchContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      paddingHorizontal: spacing.md,
      marginBottom: spacing.sm,
    },
    searchInput: {
      flex: 1,
      ...typography.bodyMedium,
      color: colors.onSurface,
      paddingVertical: spacing.sm,
      marginLeft: spacing.sm,
    },
    filterButton: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 8,
      backgroundColor: colors.primaryContainer,
    },
    filterButtonText: {
      ...typography.labelMedium,
      color: colors.onPrimaryContainer,
      fontWeight: '600',
    },
    categoriesContainer: {
      paddingVertical: spacing.sm,
    },
    categoryFilter: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 20,
      marginRight: spacing.sm,
    },
    categoryFilterText: {
      ...typography.labelMedium,
    },
    content: {
      flex: 1,
    },
    expenseItem: {
      marginHorizontal: spacing.lg,
      marginVertical: spacing.xs,
      borderRadius: 12,
      ...elevation.level1,
    },
    expenseContent: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: spacing.md,
    },
    expenseLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    categoryIcon: {
      width: 48,
      height: 48,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
    },
    categoryEmoji: {
      fontSize: 20,
    },
    expenseDetails: {
      flex: 1,
    },
    expenseCategory: {
      ...typography.titleMedium,
      fontWeight: '600',
      marginBottom: 2,
    },
    expenseNote: {
      ...typography.bodyMedium,
      marginBottom: 4,
    },
    expenseMetadata: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    expenseDate: {
      ...typography.bodySmall,
    },
    paymentMethod: {
      ...typography.bodySmall,
      marginLeft: spacing.xs,
    },
    expenseRight: {
      alignItems: 'flex-end',
    },
    expenseAmount: {
      ...typography.titleLarge,
      fontWeight: '700',
      marginBottom: spacing.xs,
    },
    deleteButton: {
      padding: spacing.xs,
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.xl,
    },
    emptyTitle: {
      ...typography.titleLarge,
      fontWeight: '600',
      marginTop: spacing.lg,
      marginBottom: spacing.sm,
    },
    emptySubtitle: {
      ...typography.bodyMedium,
      textAlign: 'center',
      lineHeight: 20,
    },
    filterChip: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 16,
      marginRight: spacing.sm,
    },
    filterText: {
      ...typography.labelMedium,
    },
    dateFiltersContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.sm,
      marginBottom: spacing.sm,
    },
    datePickerButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 8,
      marginLeft: spacing.sm,
    },
    datePickerText: {
      ...typography.labelMedium,
      color: colors.onPrimaryContainer,
      marginLeft: spacing.xs,
    },
    totalsCard: {
      marginHorizontal: spacing.lg,
      marginVertical: spacing.md,
      borderRadius: 12,
      padding: spacing.lg,
      ...elevation.level1,
    },
    totalsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    totalItem: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: spacing.sm,
    },
    totalLabel: {
      ...typography.bodySmall,
      marginTop: spacing.xs,
      marginBottom: spacing.xs,
      textAlign: 'center',
    },
    totalAmount: {
      ...typography.titleMedium,
      fontWeight: '700',
      textAlign: 'center',
    },
    totalDivider: {
      width: 1,
      height: 40,
      backgroundColor: colors.outline,
      marginHorizontal: spacing.sm,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Expenses</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddExpense')}
          >
            <Icon name="add" size={24} color={colors.onPrimary} />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Icon name="search" size={20} color={colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search expenses..."
            placeholderTextColor={colors.onSurfaceVariant}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="clear" size={20} color={colors.onSurfaceVariant} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Date Filters */}
        <View style={styles.dateFiltersContainer}>
          <FlatList
            data={[
              { key: 'today', label: 'Today' },
              { key: 'week', label: 'This Week' },
              { key: 'month', label: 'This Month' },
              { key: 'all', label: 'All Time' },
            ]}
            renderItem={({ item }) => (
              <DateFilterChip
                filter={item.key}
                label={item.label}
                isSelected={dateFilter === item.key}
                onPress={() => setDateFilter(item.key)}
              />
            )}
            keyExtractor={(item) => item.key}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: spacing.sm }}
          />
          <TouchableOpacity
            style={[
              styles.datePickerButton,
              dateFilter === 'selected' && { backgroundColor: colors.primary }
            ]}
            onPress={() => setShowDatePicker(true)}
          >
            <Icon 
              name="calendar-today" 
              size={16} 
              color={dateFilter === 'selected' ? colors.onPrimary : colors.onPrimaryContainer} 
            />
            <Text style={[
              styles.datePickerText,
              { color: dateFilter === 'selected' ? colors.onPrimary : colors.onPrimaryContainer }
            ]}>
              {selectedDate.toLocaleDateString()}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Category Filters */}
        <FlatList
          data={categories}
          renderItem={({ item }) => (
            <CategoryFilter
              category={item}
              isSelected={selectedCategory === item.name}
              onPress={() => setSelectedCategory(item.name)}
            />
          )}
          keyExtractor={(item, index) => `${item.name}-${index}`}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesContainer}
        />
      </View>

      {/* Totals Card */}
      {!loading && filteredExpenses.length > 0 && <TotalsCard />}

      {/* Expenses List */}
      <View style={styles.content}>
        {loading ? (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
              Loading expenses...
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredExpenses}
            renderItem={({ item }) => <ExpenseItem item={item} />}
            keyExtractor={(item) => item.id.toString()}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={
              filteredExpenses.length === 0 ? { flex: 1 } : { paddingVertical: spacing.md }
            }
            ListEmptyComponent={EmptyState}
          />
        )}
      </View>

      {/* Date Picker Modal */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}
      
      {/* Custom Modal */}
      <CustomModal
        visible={modalConfig.visible}
        type={modalConfig.type}
        title={modalConfig.title}
        message={modalConfig.message}
        onClose={hideModal}
        onConfirm={modalConfig.onConfirm}
        showCancel={modalConfig.showCancel}
      />
    </SafeAreaView>
  );
};

export default ExpensesScreen;
