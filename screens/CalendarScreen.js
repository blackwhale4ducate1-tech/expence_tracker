import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  RefreshControl
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import StorageService from '../services/StorageService';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import moment from 'moment';

const { width } = Dimensions.get('window');
const DAY_WIDTH = (width - 40) / 7;

const CalendarScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const [currentDate, setCurrentDate] = useState(moment());
  const [selectedDate, setSelectedDate] = useState(moment());
  const [calendarData, setCalendarData] = useState({});
  const [customers, setCustomers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, [currentDate]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      console.log('📅 Calendar screen focused - reloading data...');
      // Force reload with a small delay to ensure data is saved
      setTimeout(() => {
        loadData();
      }, 200);
    });
    return unsubscribe;
  }, [navigation, currentDate]);

  const loadData = async () => {
    try {
      const customerList = await StorageService.getAllCustomers();
      setCustomers(customerList);

      const monthStart = currentDate.clone().startOf('month').format('YYYY-MM-DD');
      const monthEnd = currentDate.clone().endOf('month').format('YYYY-MM-DD');

      const monthData = {};

      for (const customer of customerList) {
        const workouts = await StorageService.getWorkoutsInRange(customer.id, monthStart, monthEnd);
        const attendance = await StorageService.getAttendanceInRange(customer.id, monthStart, monthEnd);

        console.log(`📅 Loading data for ${customer.name} (${customer.id}):
          - Workouts found: ${workouts.length}
          - Date range: ${monthStart} to ${monthEnd}`);

        workouts.forEach(workout => {
          console.log(`  📋 Workout on ${workout.date}: ${workout.completionPercentage || 0}% complete, status: ${workout.status || 'unknown'}`);
          
          if (!monthData[workout.date]) {
            monthData[workout.date] = {
              workouts: [],
              attendance: []
            };
          }
          monthData[workout.date].workouts.push({
            ...workout,
            customerName: customer.name
          });
        });

        attendance.forEach(att => {
          if (!monthData[att.date]) {
            monthData[att.date] = {
              workouts: [],
              attendance: []
            };
          }
          monthData[att.date].attendance.push({
            ...att,
            customerName: customer.name
          });
        });
      }

      setCalendarData(monthData);
    } catch (error) {
      console.error('Load calendar data error:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [currentDate]);

  const getDayStatus = (date) => {
    const dateStr = date.format('YYYY-MM-DD');
    const dayData = calendarData[dateStr];

    if (!dayData) return null;

    const hasWorkouts = dayData.workouts.length > 0;
    const hasAttendance = dayData.attendance.length > 0;

    if (!hasWorkouts && !hasAttendance) return null;

    // Debug logging for workout status
    if (hasWorkouts) {
      console.log(`📅 Calendar Debug - Date: ${dateStr}`);
      dayData.workouts.forEach((workout, index) => {
        console.log(`  Workout ${index + 1}: ${workout.customerName} - ${workout.completionPercentage || 0}% complete, status: ${workout.status || 'unknown'}`);
      });
    }

    // Check workout completion status with better logic
    const completedWorkouts = dayData.workouts.filter(w => {
      const percentage = w.completionPercentage || 0;
      const status = w.status;
      return percentage === 100 || status === 'completed';
    });
    
    const pendingWorkouts = dayData.workouts.filter(w => {
      const percentage = w.completionPercentage || 0;
      const status = w.status;
      return (percentage > 0 && percentage < 100) || status === 'in_progress' || status === 'pending';
    });
    
    const missedWorkouts = dayData.workouts.filter(w => {
      const percentage = w.completionPercentage || 0;
      const status = w.status;
      return (percentage === 0 || status === 'missed') && date.isBefore(moment(), 'day');
    });

    // Determine overall day status
    if (completedWorkouts.length > 0 && pendingWorkouts.length === 0 && missedWorkouts.length === 0) {
      console.log(`📅 Day ${dateStr}: COMPLETED (${completedWorkouts.length} completed workouts)`);
      return 'completed'; // Green
    } else if (missedWorkouts.length > 0) {
      console.log(`📅 Day ${dateStr}: MISSED (${missedWorkouts.length} missed workouts)`);
      return 'missed'; // Red
    } else if (pendingWorkouts.length > 0 || hasWorkouts) {
      console.log(`📅 Day ${dateStr}: PENDING (${pendingWorkouts.length} pending workouts)`);
      return 'pending'; // Yellow
    }

    return null;
  };

  const renderCalendarHeader = () => {
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return (
      <View style={styles.calendarHeader}>
        {weekDays.map((day, index) => (
          <View key={index} style={[styles.weekDay, { width: DAY_WIDTH }]}>
            <Text style={[styles.weekDayText, { color: colors.text + '80' }]}>
              {day}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  const renderCalendarDays = () => {
    const startOfMonth = currentDate.clone().startOf('month');
    const endOfMonth = currentDate.clone().endOf('month');
    const startDate = startOfMonth.clone().startOf('week');
    const endDate = endOfMonth.clone().endOf('week');

    const days = [];
    let day = startDate.clone();

    while (day.isSameOrBefore(endDate)) {
      days.push(day.clone());
      day.add(1, 'day');
    }

    const weeks = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    return weeks.map((week, weekIndex) => (
      <View key={weekIndex} style={styles.week}>
        {week.map((date, dayIndex) => {
          const isCurrentMonth = date.month() === currentDate.month();
          const isToday = date.isSame(moment(), 'day');
          const isSelected = date.isSame(selectedDate, 'day');
          const status = getDayStatus(date);

          return (
            <TouchableOpacity
              key={dayIndex}
              style={[
                styles.day,
                { width: DAY_WIDTH },
                isSelected && { backgroundColor: colors.primary + '20' }
              ]}
              onPress={() => {
                setSelectedDate(date);
                navigation.navigate('DayWorkout', { date: date.format('YYYY-MM-DD'), customers });
              }}
              activeOpacity={0.7}
            >
              <View style={styles.dayContent}>
                <Text
                  style={[
                    styles.dayText,
                    { color: isCurrentMonth ? colors.text : colors.text + '40' },
                    isToday && styles.todayText,
                    isToday && { color: colors.primary }
                  ]}
                >
                  {date.date()}
                </Text>
                {status && (
                  <View style={styles.statusIndicators}>
                    {status === 'completed' && (
                      <Icon name="check-circle" size={16} color="#4FAE5A" />
                    )}
                    {status === 'pending' && (
                      <Icon name="clock" size={16} color="#ffc74f" />
                    )}
                    {status === 'missed' && (
                      <Icon name="close-circle" size={16} color="#f95f5f" />
                    )}
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    ));
  };

  const renderLegend = () => (
    <View style={[styles.legend, { backgroundColor: colors.card }]}>
      <View style={styles.legendItem}>
        <Icon name="check-circle" size={20} color="#4FAE5A" />
        <Text style={[styles.legendText, { color: colors.text }]}>Completed</Text>
      </View>
      <View style={styles.legendItem}>
        <Icon name="clock" size={20} color="#ffc74f" />
        <Text style={[styles.legendText, { color: colors.text }]}>Pending</Text>
      </View>
      <View style={styles.legendItem}>
        <Icon name="close-circle" size={20} color="#f95f5f" />
        <Text style={[styles.legendText, { color: colors.text }]}>Missed</Text>
      </View>
    </View>
  );

  const renderSelectedDaySummary = () => {
    const dateStr = selectedDate.format('YYYY-MM-DD');
    const dayData = calendarData[dateStr];

    if (!dayData || (dayData.workouts.length === 0 && dayData.attendance.length === 0)) {
      return (
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Icon name="calendar-blank" size={48} color={colors.text + '40'} />
          <Text style={[styles.summaryEmptyText, { color: colors.text + '60' }]}>
            No workouts scheduled for this day
          </Text>
          <TouchableOpacity
            style={[styles.addWorkoutButton, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate('DayWorkout', { date: dateStr, customers })}
          >
            <Icon name="plus" size={20} color="#fff" />
            <Text style={styles.addWorkoutButtonText}>Add Workout</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.summaryTitle, { color: colors.text }]}>
          {selectedDate.format('MMMM D, YYYY')}
        </Text>

        {dayData.workouts.length > 0 && (
          <View style={styles.summarySection}>
            <Text style={[styles.summarySectionTitle, { color: colors.text }]}>
              Workouts ({dayData.workouts.length})
            </Text>
            {dayData.workouts.slice(0, 3).map((workout, index) => (
              <View key={index} style={styles.summaryItem}>
                <Icon
                  name={workout.completionPercentage === 100 ? 'check-circle' : 'clock'}
                  size={20}
                  color={workout.completionPercentage === 100 ? '#4FAE5A' : '#ffc74f'}
                />
                <Text style={[styles.summaryItemText, { color: colors.text }]}>
                  {workout.customerName}
                </Text>
                <Text style={[styles.summaryItemProgress, { color: colors.text + '60' }]}>
                  {workout.completionPercentage}%
                </Text>
              </View>
            ))}
          </View>
        )}

        {dayData.attendance.length > 0 && (
          <View style={styles.summarySection}>
            <Text style={[styles.summarySectionTitle, { color: colors.text }]}>
              Attendance ({dayData.attendance.length})
            </Text>
            {dayData.attendance.slice(0, 3).map((att, index) => (
              <View key={index} style={styles.summaryItem}>
                <Icon
                  name={att.status === 'present' ? 'check' : att.status === 'late' ? 'clock-alert' : 'close'}
                  size={20}
                  color={att.status === 'present' ? '#4FAE5A' : att.status === 'late' ? '#ffc74f' : '#f95f5f'}
                />
                <Text style={[styles.summaryItemText, { color: colors.text }]}>
                  {att.customerName}
                </Text>
                <Text style={[styles.summaryItemStatus, { color: colors.text + '60' }]}>
                  {att.status}
                </Text>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={[styles.viewDetailsButton, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('DayWorkout', { date: dateStr, customers })}
        >
          <Text style={styles.viewDetailsButtonText}>View Details</Text>
          <Icon name="chevron-right" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <TouchableOpacity
          onPress={() => setCurrentDate(currentDate.clone().subtract(1, 'month'))}
          style={styles.navButton}
        >
          <Icon name="chevron-left" size={28} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {currentDate.format('MMMM YYYY')}
          </Text>
          <TouchableOpacity
            onPress={() => {
              setCurrentDate(moment());
              setSelectedDate(moment());
            }}
          >
            <Text style={[styles.todayButton, { color: colors.primary }]}>Today</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => setCurrentDate(currentDate.clone().add(1, 'month'))}
          style={styles.navButton}
        >
          <Icon name="chevron-right" size={28} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Calendar */}
        <View style={styles.calendar}>
          {renderCalendarHeader()}
          {renderCalendarDays()}
        </View>

        {/* Legend */}
        {renderLegend()}

        {/* Selected Day Summary */}
        {renderSelectedDaySummary()}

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
    paddingVertical: 16,
    paddingTop: 50,
  },
  navButton: {
    padding: 8,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  todayButton: {
    fontSize: 14,
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  calendar: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  calendarHeader: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekDay: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  weekDayText: {
    fontSize: 12,
    fontWeight: '600',
  },
  week: {
    flexDirection: 'row',
  },
  day: {
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    marginVertical: 2,
  },
  dayContent: {
    alignItems: 'center',
  },
  dayText: {
    fontSize: 16,
  },
  todayText: {
    fontWeight: 'bold',
  },
  statusIndicators: {
    marginTop: 4,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 20,
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendText: {
    fontSize: 12,
    marginLeft: 6,
  },
  summaryCard: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 12,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  summarySection: {
    marginBottom: 16,
  },
  summarySectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryItemText: {
    flex: 1,
    fontSize: 14,
    marginLeft: 12,
  },
  summaryItemProgress: {
    fontSize: 14,
  },
  summaryItemStatus: {
    fontSize: 14,
    textTransform: 'capitalize',
  },
  summaryEmptyText: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  addWorkoutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  addWorkoutButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  viewDetailsButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  viewDetailsButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  bottomPadding: {
    height: 100,
  },
});

export default CalendarScreen;
