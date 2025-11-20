import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../../theme/theme';
import FloatingActionButton from '../../components/common/FloatingActionButton';
import { formatDisplayCurrency, formatCompactCurrency } from '../../utils/currency';

const { width, height } = Dimensions.get('window');
const isTablet = width > 768;
const isSmallScreen = width < 360;

const DashboardScreen = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const { user, dashboardData, refreshDashboard, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshDashboard();
    setRefreshing(false);
  }, [refreshDashboard]);

  // Remove local formatCurrency as we're using the utility function

  const getCardWidth = () => {
    const padding = spacing.lg * 2; // Left and right padding
    const gap = spacing.md; // Gap between cards
    
    if (isTablet) {
      // 3 cards per row on tablets
      return (width - padding - gap * 2) / 3;
    } else if (isSmallScreen) {
      // 1 card per row on small screens
      return width - padding;
    } else {
      // 2 cards per row on normal phones
      return (width - padding - gap) / 2;
    }
  };

  const SummaryCard = ({ title, value, icon, color, onPress, subtitle }) => (
    <TouchableOpacity
      style={[styles.summaryCard, { backgroundColor: colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
          <Icon name={icon} size={24} color={color} />
        </View>
      </View>
      <Text style={[styles.cardValue, { color: colors.onSurface }]}>{value}</Text>
      <Text style={[styles.cardTitle, { color: colors.onSurfaceVariant }]}>{title}</Text>
      {subtitle && (
        <Text style={[styles.cardSubtitle, { color: colors.onSurfaceVariant }]}>
          {subtitle}
        </Text>
      )}
    </TouchableOpacity>
  );

  const QuickActionCard = ({ title, icon, color, onPress }) => (
    <TouchableOpacity
      style={[styles.quickActionCard, { backgroundColor: colors.surface }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.quickActionIcon, { backgroundColor: color }]}>
        <Icon name={icon} size={28} color={colors.onPrimary} />
      </View>
      <Text style={[styles.quickActionTitle, { color: colors.onSurface }]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      backgroundColor: colors.surface,
      ...elevation.level1,
    },
    headerLeft: {
      flex: 1,
    },
    greeting: {
      ...typography.headlineSmall,
      color: colors.onSurface,
      fontWeight: '600',
      fontSize: isSmallScreen ? 20 : 24,
    },
    subGreeting: {
      ...typography.bodyMedium,
      color: colors.onSurfaceVariant,
      marginTop: 4,
      fontSize: isSmallScreen ? 12 : 14,
    },
    profileButton: {
      width: isSmallScreen ? 36 : 40,
      height: isSmallScreen ? 36 : 40,
      borderRadius: isSmallScreen ? 18 : 20,
      backgroundColor: colors.primaryContainer,
      justifyContent: 'center',
      alignItems: 'center',
    },
    scrollContainer: {
      padding: spacing.lg,
    },
    section: {
      marginBottom: spacing.xl,
    },
    sectionTitle: {
      ...typography.titleLarge,
      color: colors.onSurface,
      fontWeight: '600',
      marginBottom: spacing.md,
      fontSize: isSmallScreen ? 18 : 22,
    },
    summaryGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: isTablet ? 'space-between' : (isSmallScreen ? 'center' : 'space-between'),
      gap: spacing.md,
    },
    summaryCard: {
      width: getCardWidth(),
      minHeight: isSmallScreen ? 100 : 120,
      padding: isSmallScreen ? spacing.sm : spacing.md,
      borderRadius: 16,
      marginBottom: spacing.md,
      ...elevation.level2,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    iconContainer: {
      width: isSmallScreen ? 40 : 48,
      height: isSmallScreen ? 40 : 48,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    cardValue: {
      ...typography.headlineMedium,
      fontWeight: '700',
      marginBottom: 4,
      fontSize: isSmallScreen ? 18 : 24,
    },
    cardTitle: {
      ...typography.bodyMedium,
      fontWeight: '500',
      fontSize: isSmallScreen ? 12 : 14,
    },
    cardSubtitle: {
      ...typography.bodySmall,
      marginTop: 2,
      fontSize: isSmallScreen ? 10 : 12,
    },
    quickActionsGrid: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    quickActionCard: {
      flex: 1,
      marginHorizontal: 4,
      padding: spacing.md,
      borderRadius: 16,
      alignItems: 'center',
      ...elevation.level1,
    },
    quickActionIcon: {
      width: 56,
      height: 56,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    quickActionTitle: {
      ...typography.labelLarge,
      fontWeight: '500',
      textAlign: 'center',
    },
    recentSection: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: spacing.md,
      ...elevation.level1,
    },
    recentHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    recentTitle: {
      ...typography.titleMedium,
      color: colors.onSurface,
      fontWeight: '600',
    },
    viewAllButton: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    viewAllText: {
      ...typography.labelMedium,
      color: colors.primary,
      fontWeight: '600',
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: spacing.xl,
    },
    emptyIcon: {
      marginBottom: spacing.md,
    },
    emptyTitle: {
      ...typography.titleMedium,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      marginBottom: spacing.xs,
    },
    emptySubtitle: {
      ...typography.bodyMedium,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
    },
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getTodayDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.greeting}>
            {getGreeting()}, {user?.name?.split(' ')[0] || 'User'}!
          </Text>
          <Text style={styles.subGreeting}>{getTodayDate()}</Text>
        </View>
        <TouchableOpacity
          style={styles.profileButton}
          onPress={() => navigation.navigate('Profile')}
        >
          <Icon name="person" size={24} color={colors.onPrimaryContainer} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Summary Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.summaryGrid}>
            <SummaryCard
              title="Today's Expenses"
              value={formatCompactCurrency(dashboardData.expenses.today)}
              icon="today"
              color={colors.error}
              onPress={() => navigation.navigate('Expenses')}
            />
            <SummaryCard
              title="This Month"
              value={formatCompactCurrency(dashboardData.expenses.month)}
              icon="calendar-month"
              color={colors.primary}
              onPress={() => navigation.navigate('Expenses')}
              subtitle={`${dashboardData.expenses.count} transactions`}
            />
            <SummaryCard
              title="Notes"
              value={dashboardData.notesCount.toString()}
              icon="note"
              color={colors.warning}
              onPress={() => navigation.navigate('Notes')}
              subtitle="Daily entries"
            />
            <SummaryCard
              title="Tasks"
              value={dashboardData.tasksCount?.toString() || '0'}
              icon="task"
              color={colors.info}
              onPress={() => navigation.navigate('Tasks')}
              subtitle={`${dashboardData.todayCompletions || 0} completed today`}
            />
            <SummaryCard
              title="Skills"
              value={dashboardData.skillsCount.toString()}
              icon="psychology"
              color={colors.success}
              onPress={() => navigation.navigate('Skills')}
              subtitle="In progress"
            />
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            <QuickActionCard
              title="Add Expense"
              icon="add-shopping-cart"
              color={colors.error}
              onPress={() => navigation.navigate('AddExpense')}
            />
            <QuickActionCard
              title="Write Note"
              icon="note-add"
              color={colors.warning}
              onPress={() => navigation.navigate('AddNote')}
            />
            <QuickActionCard
              title="New Skill"
              icon="psychology"
              color={colors.success}
              onPress={() => navigation.navigate('AddSkill')}
            />
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.recentSection}>
            <View style={styles.recentHeader}>
              <Text style={styles.recentTitle}>Recent Activity</Text>
              <TouchableOpacity
                style={styles.viewAllButton}
                onPress={() => navigation.navigate('Expenses')}
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            
            {dashboardData.expenses.count === 0 ? (
              <View style={styles.emptyState}>
                <Icon
                  name="receipt-long"
                  size={48}
                  color={colors.onSurfaceVariant}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>No expenses yet</Text>
                <Text style={styles.emptySubtitle}>
                  Start tracking your expenses by tapping the + button
                </Text>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Icon
                  name="trending-up"
                  size={48}
                  color={colors.primary}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>
                  Total: {formatDisplayCurrency(dashboardData.expenses.total)}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {dashboardData.expenses.count} transactions recorded
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Floating Action Button */}
      <FloatingActionButton navigation={navigation} />
    </SafeAreaView>
  );
};

export default DashboardScreen;
