import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Dimensions
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import StorageService from '../services/StorageService';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import moment from 'moment';

const { width } = Dimensions.get('window');

const DashboardScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalCustomers: 0,
    todayAttendance: 0,
    weekCompletion: 0,
    monthlyRevenue: 0,
    pendingWorkouts: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const customers = await StorageService.getAllCustomers();
      const today = moment().format('YYYY-MM-DD');
      const weekStart = moment().startOf('week').format('YYYY-MM-DD');
      const weekEnd = moment().endOf('week').format('YYYY-MM-DD');
      const monthStart = moment().startOf('month').format('YYYY-MM-DD');
      const monthEnd = moment().endOf('month').format('YYYY-MM-DD');

      let todayAttendanceCount = 0;
      let weekWorkouts = [];
      let monthFines = 0;
      let activities = [];

      for (const customer of customers) {
        // Today's attendance
        const todayAttendance = await StorageService.getAttendance(customer.id, today);
        if (todayAttendance && todayAttendance.status === 'present') {
          todayAttendanceCount++;
        }

        // Week's workouts
        const customerWeekWorkouts = await StorageService.getWorkoutsInRange(
          customer.id,
          weekStart,
          weekEnd
        );
        weekWorkouts = [...weekWorkouts, ...customerWeekWorkouts];

        // Month's fines
        const customerFines = await StorageService.getCustomerFines(customer.id);
        const monthlyFines = customerFines.filter(f => 
          f.date >= monthStart && f.date <= monthEnd && f.isPaid
        );
        monthFines += monthlyFines.reduce((sum, f) => sum + (f.amount || 0), 0);

        // Recent activity
        if (todayAttendance) {
          activities.push({
            type: 'attendance',
            customer: customer.name,
            status: todayAttendance.status,
            time: todayAttendance.markedAt,
            icon: todayAttendance.status === 'present' ? 'check-circle' : 
                  todayAttendance.status === 'late' ? 'clock-alert' : 'close-circle',
            color: todayAttendance.status === 'present' ? '#4FAE5A' : 
                   todayAttendance.status === 'late' ? '#ffc74f' : '#f95f5f'
          });
        }
      }

      const completedWorkouts = weekWorkouts.filter(w => w.completionPercentage === 100).length;
      const weekCompletionRate = weekWorkouts.length > 0 
        ? Math.round((completedWorkouts / weekWorkouts.length) * 100) 
        : 0;

      const pendingWorkouts = weekWorkouts.filter(w => 
        w.completionPercentage < 100 && w.date <= today
      ).length;

      setStats({
        totalCustomers: customers.length,
        todayAttendance: todayAttendanceCount,
        weekCompletion: weekCompletionRate,
        monthlyRevenue: monthFines,
        pendingWorkouts
      });

      // Sort activities by time
      activities.sort((a, b) => new Date(b.time) - new Date(a.time));
      setRecentActivity(activities.slice(0, 10));

    } catch (error) {
      console.error('Load dashboard data error:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  }, []);

  const StatCard = ({ title, value, icon, color, onPress }) => (
    <TouchableOpacity
      style={[styles.statCard, { backgroundColor: colors.card }]}
      onPress={() => {
        try {
          if (onPress && typeof onPress === 'function') {
            onPress();
          }
        } catch (error) {
          console.error('Navigation error:', error);
        }
      }}
      activeOpacity={0.7}
    >
      <View style={[styles.statIconContainer, { backgroundColor: color + '20' }]}>
        <Icon name={icon} size={28} color={color} />
      </View>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statTitle, { color: colors.text + '80' }]}>{title}</Text>
    </TouchableOpacity>
  );

  const ActivityItem = ({ activity }) => (
    <View style={[styles.activityItem, { backgroundColor: colors.card }]}>
      <View style={[styles.activityIcon, { backgroundColor: activity.color + '20' }]}>
        <Icon name={activity.icon} size={20} color={activity.color} />
      </View>
      <View style={styles.activityContent}>
        <Text style={[styles.activityCustomer, { color: colors.text }]}>
          {activity.customer}
        </Text>
        <Text style={[styles.activityStatus, { color: colors.text + '60' }]}>
          {activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}
        </Text>
      </View>
      <Text style={[styles.activityTime, { color: colors.text + '60' }]}>
        {moment(activity.time).format('HH:mm')}
      </Text>
    </View>
  );

  const QuickAction = ({ title, icon, color, onPress }) => (
    <TouchableOpacity
      style={[styles.quickAction, { backgroundColor: colors.card }]}
      onPress={() => {
        try {
          if (onPress && typeof onPress === 'function') {
            onPress();
          }
        } catch (error) {
          console.error('Navigation error:', error);
          Toast.show({
            type: 'error',
            text1: 'Navigation Error',
            text2: 'Unable to navigate to this screen'
          });
        }
      }}
      activeOpacity={0.7}
    >
      <Icon name={icon} size={32} color={color} />
      <Text style={[styles.quickActionText, { color: colors.text }]}>{title}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <View>
          <Text style={[styles.greeting, { color: colors.text }]}>
            Welcome Back!
          </Text>
          <Text style={[styles.date, { color: colors.text + '80' }]}>
            {moment().format('dddd, MMMM D, YYYY')}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            try {
              navigation.navigate('Settings');
            } catch (error) {
              console.error('Settings navigation error:', error);
            }
          }}
          style={styles.settingsButton}
        >
          <Icon name="cog" size={28} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <StatCard
            title="Total Customers"
            value={stats.totalCustomers}
            icon="account-group"
            color="#3b82f6"
            onPress={() => navigation.navigate('Customers')}
          />
          <StatCard
            title="Today's Attendance"
            value={stats.todayAttendance}
            icon="account-check"
            color="#4FAE5A"
            onPress={() => navigation.navigate('Calendar')}
          />
          <StatCard
            title="Week Completion"
            value={`${stats.weekCompletion}%`}
            icon="chart-line"
            color="#ffc74f"
            onPress={() => navigation.navigate('Reports')}
          />
          <StatCard
            title="Monthly Revenue"
            value={`₹${stats.monthlyRevenue}`}
            icon="cash"
            color="#8b5cf6"
            onPress={() => navigation.navigate('Reports')}
          />
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Quick Actions
          </Text>
          <View style={styles.quickActionsGrid}>
            <QuickAction
              title="Add Customer"
              icon="account-plus"
              color="#3b82f6"
              onPress={() => navigation.navigate('AddCustomer')}
            />
            <QuickAction
              title="Mark Attendance"
              icon="calendar-check"
              color="#4FAE5A"
              onPress={() => navigation.navigate('Calendar')}
            />
            <QuickAction
              title="Start Timer"
              icon="timer"
              color="#f95f5f"
              onPress={() => navigation.navigate('Timer')}
            />
            <QuickAction
              title="Reports"
              icon="chart-line"
              color="#8b5cf6"
              onPress={() => navigation.navigate('Reports')}
            />
            <QuickAction
              title="Exercises"
              icon="dumbbell"
              color="#10b981"
              onPress={() => navigation.navigate('Exercises')}
            />
            <QuickAction
              title="Fine Management"
              icon="cash-multiple"
              color="#f59e0b"
              onPress={() => navigation.navigate('FineManagement')}
            />
          </View>
        </View>

        {/* Pending Workouts Alert */}
        {stats.pendingWorkouts > 0 && (
          <TouchableOpacity
            style={[styles.alertCard, { backgroundColor: '#ffc74f20', borderColor: '#ffc74f' }]}
            onPress={() => {
              try {
                navigation.navigate('Calendar');
              } catch (error) {
                console.error('Calendar navigation error:', error);
              }
            }}
          >
            <Icon name="alert" size={24} color="#ffc74f" />
            <View style={styles.alertContent}>
              <Text style={[styles.alertTitle, { color: colors.text }]}>
                Pending Workouts
              </Text>
              <Text style={[styles.alertText, { color: colors.text + '80' }]}>
                {stats.pendingWorkouts} workout{stats.pendingWorkouts > 1 ? 's' : ''} need attention
              </Text>
            </View>
            <Icon name="chevron-right" size={24} color={colors.text + '60'} />
          </TouchableOpacity>
        )}

        {/* Recent Activity */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Recent Activity
          </Text>
          {recentActivity.length > 0 ? (
            recentActivity.map((activity, index) => (
              <ActivityItem key={index} activity={activity} />
            ))
          ) : (
            <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
              <Icon name="information" size={48} color={colors.text + '40'} />
              <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
                No recent activity
              </Text>
            </View>
          )}
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingTop: 50,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  date: {
    fontSize: 14,
    marginTop: 4,
  },
  settingsButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 20,
    justifyContent: 'space-between',
  },
  statCard: {
    width: (width - 48) / 2,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statTitle: {
    fontSize: 12,
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickAction: {
    width: (width - 56) / 2,
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 12,
    textAlign: 'center',
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  alertContent: {
    flex: 1,
    marginLeft: 12,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  alertText: {
    fontSize: 14,
    marginTop: 2,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityContent: {
    flex: 1,
    marginLeft: 12,
  },
  activityCustomer: {
    fontSize: 16,
    fontWeight: '600',
  },
  activityStatus: {
    fontSize: 14,
    marginTop: 2,
  },
  activityTime: {
    fontSize: 12,
  },
  emptyState: {
    padding: 40,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    marginTop: 12,
  },
  bottomPadding: {
    height: 100,
  },
});

export default DashboardScreen;
