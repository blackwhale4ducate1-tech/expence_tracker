import React, { useState, useEffect } from 'react';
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

const { width } = Dimensions.get('window');

const DashboardScreen = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const { user, dashboardData, refreshDashboard, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  const styles = createStyles(({ colors, typography, spacing }) => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContainer: {
      padding: spacing.lg,
    },
    header: {
      marginBottom: spacing.xl,
    },
    welcomeText: {
      ...typography.h5,
      color: colors.onBackground,
      marginBottom: spacing.sm,
    },
    dateText: {
      ...typography.body2,
      color: colors.onSurfaceVariant,
    },
    statsContainer: {
      marginBottom: spacing.xl,
    },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginHorizontal: spacing.xs,
      alignItems: 'center',
      ...getShadowStyle('small'),
    },
    statValue: {
      ...typography.h6,
      color: colors.onSurface,
      marginBottom: spacing.xs,
    },
    statLabel: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
    },
    sectionTitle: {
      ...typography.h6,
      color: colors.onBackground,
      marginBottom: spacing.md,
      marginTop: spacing.lg,
    },
    quickActionsContainer: {
      marginBottom: spacing.xl,
    },
    quickActionsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    quickActionCard: {
      flex: 1,
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: spacing.lg,
      marginHorizontal: spacing.xs,
      alignItems: 'center',
      ...getShadowStyle('small'),
    },
    quickActionIcon: {
      marginBottom: spacing.sm,
    },
    quickActionText: {
      ...typography.button,
      color: colors.onPrimary,
      textAlign: 'center',
    },
    summaryCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginBottom: spacing.md,
      ...getShadowStyle('small'),
    },
    summaryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    summaryTitle: {
      ...typography.subtitle1,
      color: colors.onSurface,
    },
    summaryValue: {
      ...typography.h6,
      color: colors.primary,
    },
    progressBar: {
      height: 8,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 4,
      marginTop: spacing.sm,
    },
    progressFill: {
      height: '100%',
      backgroundColor: colors.primary,
      borderRadius: 4,
    },
    progressText: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      marginTop: spacing.xs,
    },
    emptyState: {
      alignItems: 'center',
      padding: spacing.xl,
    },
    emptyStateIcon: {
      marginBottom: spacing.md,
    },
    emptyStateText: {
      ...typography.body1,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
    },
  }));

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // TODO: Implement actual data loading from database
      // For now, using mock data
      setDashboardData({
        todayExpenses: 85.50,
        weekExpenses: 425.75,
        monthExpenses: 1250.30,
        tasksCompleted: 8,
        totalTasks: 12,
        currentStreak: 15,
        pendingTasks: 4,
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const handleQuickAction = (action) => {
    switch (action) {
      case 'addExpense':
        navigation.navigate('Expenses', { screen: 'AddExpense' });
        break;
      case 'addTask':
        navigation.navigate('More', { screen: 'AddTask' });
        break;
      case 'addNote':
        navigation.navigate('Notes', { screen: 'AddNote' });
        break;
      default:
        break;
    }
  };

  const formatCurrency = (amount) => {
    return `$${amount.toFixed(2)}`;
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getCurrentDate = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const completionPercentage = dashboardData.totalTasks > 0 
    ? (dashboardData.tasksCompleted / dashboardData.totalTasks) * 100 
    : 0;

  return (
    <SafeAreaView style={styles.container}>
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
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.welcomeText}>
            {getGreeting()}, {user?.name || 'User'}!
          </Text>
          <Text style={styles.dateText}>{getCurrentDate()}</Text>
        </View>

        {/* Stats Overview */}
        <View style={styles.statsContainer}>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {formatCurrency(dashboardData.todayExpenses)}
              </Text>
              <Text style={styles.statLabel}>Today's Expenses</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {formatCurrency(dashboardData.weekExpenses)}
              </Text>
              <Text style={styles.statLabel}>This Week</Text>
            </View>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {dashboardData.currentStreak}
              </Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {dashboardData.pendingTasks}
              </Text>
              <Text style={styles.statLabel}>Pending Tasks</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActionsContainer}>
          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => handleQuickAction('addExpense')}
            >
              <Icon
                name="add-circle"
                size={24}
                color={colors.onPrimary}
                style={styles.quickActionIcon}
              />
              <Text style={styles.quickActionText}>Add Expense</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => handleQuickAction('addTask')}
            >
              <Icon
                name="assignment"
                size={24}
                color={colors.onPrimary}
                style={styles.quickActionIcon}
              />
              <Text style={styles.quickActionText}>Add Task</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => handleQuickAction('addNote')}
            >
              <Icon
                name="note-add"
                size={24}
                color={colors.onPrimary}
                style={styles.quickActionIcon}
              />
              <Text style={styles.quickActionText}>Add Note</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Today's Progress */}
        <Text style={styles.sectionTitle}>Today's Progress</Text>
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>Tasks Completed</Text>
            <Text style={styles.summaryValue}>
              {dashboardData.tasksCompleted}/{dashboardData.totalTasks}
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${completionPercentage}%` }
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {completionPercentage.toFixed(0)}% completed
          </Text>
        </View>

        {/* Monthly Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>This Month</Text>
            <Text style={styles.summaryValue}>
              {formatCurrency(dashboardData.monthExpenses)}
            </Text>
          </View>
          <Text style={styles.progressText}>
            Total expenses this month
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default DashboardScreen;
