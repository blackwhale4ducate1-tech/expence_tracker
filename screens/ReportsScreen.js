import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions
} from 'react-native';
import { useTheme, useFocusEffect } from '@react-navigation/native';
import StorageService from '../services/StorageService';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';
import moment from 'moment';

const { width } = Dimensions.get('window');

const ReportsScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const [selectedReport, setSelectedReport] = useState('exercise');
  const [selectedMonth, setSelectedMonth] = useState(moment().format('YYYY-MM'));
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadReportData();
  }, [selectedReport, selectedMonth]);

  // Reload data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadReportData();
    }, [selectedReport, selectedMonth])
  );

  const loadReportData = async () => {
    setLoading(true);
    try {
      // Reset report data first to prevent stale state
      setReportData(null);
      
      const customers = await StorageService.getAllCustomers();
      
      if (!customers || !Array.isArray(customers)) {
        console.log('No customers found or invalid data');
        setReportData({
          totalWorkouts: 0,
          completedWorkouts: 0,
          completionRate: 0,
          exercises: [],
          customerStats: []
        });
        return;
      }
      
      if (selectedReport === 'exercise') {
        await loadExerciseReport(customers);
      } else if (selectedReport === 'attendance') {
        await loadAttendanceReport(customers);
      } else if (selectedReport === 'financial') {
        await loadFinancialReport(customers);
      }
    } catch (error) {
      console.error('Load report data error:', error);
      
      // Set empty data instead of leaving null
      setReportData({
        totalWorkouts: 0,
        completedWorkouts: 0,
        completionRate: 0,
        exercises: [],
        customerStats: []
      });
      
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load report data'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadExerciseReport = async (customers) => {
    try {
      const startDate = `${selectedMonth}-01`;
      const endDate = moment(selectedMonth).endOf('month').format('YYYY-MM-DD');
      
      let totalWorkouts = 0;
      let completedWorkouts = 0;
      const exerciseMap = new Map();
      const customerStats = [];

      if (!customers || !Array.isArray(customers)) {
        setReportData({
          totalWorkouts: 0,
          completedWorkouts: 0,
          completionRate: 0,
          exercises: [],
          customerStats: []
        });
        return;
      }

      for (const customer of customers) {
        if (!customer || !customer.id || !customer.name) continue;
        
        try {
          const workouts = await StorageService.getWorkoutsInRange(customer.id, startDate, endDate);
          const workoutsArray = Array.isArray(workouts) ? workouts : [];
          
          const customerCompleted = workoutsArray.filter(w => {
            const percentage = w && typeof w.completionPercentage === 'number' ? w.completionPercentage : 0;
            const status = w && w.status;
            return percentage === 100 || status === 'completed';
          }).length;
          
          totalWorkouts += workoutsArray.length;
          completedWorkouts += customerCompleted;

          customerStats.push({
            name: customer.name,
            total: workoutsArray.length,
            completed: customerCompleted,
            percentage: workoutsArray.length > 0 ? Math.round((customerCompleted / workoutsArray.length) * 100) : 0
          });

          // Collect exercise data safely
          workoutsArray.forEach(workout => {
            if (workout && workout.exercises && Array.isArray(workout.exercises)) {
              workout.exercises.forEach(exercise => {
                if (exercise && exercise.name) {
                  if (!exerciseMap.has(exercise.name)) {
                    exerciseMap.set(exercise.name, { count: 0, completed: 0 });
                  }
                  const exerciseData = exerciseMap.get(exercise.name);
                  exerciseData.count++;
                  if (exercise.status === 'completed') {
                    exerciseData.completed++;
                  }
                }
              });
            }
          });
        } catch (customerError) {
          console.error(`Error loading exercise data for customer ${customer.name}:`, customerError);
        }
      }

      const exercises = Array.from(exerciseMap.entries()).map(([name, data]) => ({
        name,
        count: data.count || 0,
        completed: data.completed || 0,
        percentage: (data.count || 0) > 0 ? Math.round(((data.completed || 0) / (data.count || 0)) * 100) : 0
      }));

      const sortedExercises = exercises.sort((a, b) => (b.count || 0) - (a.count || 0));

      setReportData({
        totalWorkouts,
        completedWorkouts,
        completionRate: totalWorkouts > 0 ? Math.round((completedWorkouts / totalWorkouts) * 100) : 0,
        exercises: sortedExercises,
        customerStats: customerStats.sort((a, b) => (b.percentage || 0) - (a.percentage || 0))
      });
    } catch (error) {
      console.error('Load exercise report error:', error);
      setReportData({
        totalWorkouts: 0,
        completedWorkouts: 0,
        completionRate: 0,
        exercises: [],
        customerStats: []
      });
    }
  };

  const loadAttendanceReport = async (customers) => {
    try {
      const startDate = `${selectedMonth}-01`;
      const endDate = moment(selectedMonth).endOf('month').format('YYYY-MM-DD');
      
      let totalPresent = 0;
      let totalLate = 0;
      let totalAbsent = 0;
      const customerStats = [];

      if (!customers || !Array.isArray(customers)) {
        setReportData({
          totalPresent: 0,
          totalLate: 0,
          totalAbsent: 0,
          totalDays: 0,
          attendanceRate: 0,
          customerStats: []
        });
        return;
      }

      for (const customer of customers) {
        if (!customer || !customer.id || !customer.name) continue;
        
        try {
          console.log(`📊 Loading attendance for customer: ${customer.name}`);
          
          const attendance = await StorageService.getAttendanceInRange(customer.id, startDate, endDate);
          const attendanceArray = Array.isArray(attendance) ? attendance : [];
          
          console.log(`📊 Found ${attendanceArray.length} attendance records for ${customer.name}`);
          
          const present = attendanceArray.filter(a => a && a.status === 'present').length;
          const late = attendanceArray.filter(a => a && a.status === 'late').length;
          const absent = attendanceArray.filter(a => a && a.status === 'absent').length;
          
          totalPresent += present;
          totalLate += late;
          totalAbsent += absent;

          customerStats.push({
            name: customer.name,
            present: present || 0,
            late: late || 0,
            absent: absent || 0,
            total: attendanceArray.length || 0
          });
          
          console.log(`📊 ${customer.name}: Present ${present}, Late ${late}, Absent ${absent}`);
        } catch (customerError) {
          console.error(`Error loading attendance for customer ${customer.name}:`, customerError);
        }
      }

      const totalRecords = totalPresent + totalLate + totalAbsent;
      const attendanceRate = totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;
      
      console.log(`📊 Attendance Summary: Present ${totalPresent}, Late ${totalLate}, Absent ${totalAbsent}, Rate ${attendanceRate}%`);

      setReportData({
        totalPresent,
        totalLate,
        totalAbsent,
        attendanceRate,
        customerStats: customerStats.sort((a, b) => (b.present || 0) - (a.present || 0))
      });
    } catch (error) {
      console.error('Load attendance report error:', error);
      setReportData({
        totalPresent: 0,
        totalLate: 0,
        totalAbsent: 0,
        attendanceRate: 0,
        customerStats: []
      });
    }
  };

  const loadFinancialReport = async (customers) => {
    try {
      const startDate = `${selectedMonth}-01`;
      const endDate = moment(selectedMonth).endOf('month').format('YYYY-MM-DD');
      
      console.log(`💰 Loading financial report for ${selectedMonth}`);
      console.log(`📅 Date range: ${startDate} to ${endDate}`);
      
      let totalFines = 0;
      let paidFines = 0;
      let unpaidFines = 0;
      const customerStats = [];

      if (!customers || !Array.isArray(customers)) {
        console.log('❌ No customers provided for financial report');
        setReportData({
          totalFines: 0,
          paidFines: 0,
          unpaidFines: 0,
          collectionRate: 0,
          customerStats: []
        });
        return;
      }

      for (const customer of customers) {
        if (!customer || !customer.id || !customer.name) continue;
        
        try {
          console.log(`💰 Loading fines for customer: ${customer.name}`);
          
          // Use the new method that gets fines in date range
          const monthlyFines = await StorageService.getCustomerFinesInRange(customer.id, startDate, endDate);
          console.log(`💰 Found ${monthlyFines.length} fines for ${customer.name}`);
          
          const customerTotal = monthlyFines.reduce((sum, f) => {
            const amount = f && typeof f.amount === 'number' ? f.amount : 0;
            return sum + amount;
          }, 0);
          
          const customerPaid = monthlyFines.filter(f => f && f.isPaid === true).reduce((sum, f) => {
            const amount = f && typeof f.amount === 'number' ? f.amount : 0;
            return sum + amount;
          }, 0);
          
          const customerUnpaid = customerTotal - customerPaid;
          
          totalFines += customerTotal;
          paidFines += customerPaid;
          unpaidFines += customerUnpaid;

          if (monthlyFines.length > 0) {
            customerStats.push({
              name: customer.name,
              total: customerTotal,
              paid: customerPaid,
              unpaid: customerUnpaid,
              fineCount: monthlyFines.length
            });
            
            console.log(`💰 ${customer.name}: Total ₹${customerTotal}, Paid ₹${customerPaid}, Unpaid ₹${customerUnpaid}`);
          }
        } catch (customerError) {
          console.error(`Error loading fines for customer ${customer.name}:`, customerError);
        }
      }

      const collectionRate = totalFines > 0 ? Math.round((paidFines / totalFines) * 100) : 0;
      
      console.log(`💰 Financial Summary: Total ₹${totalFines}, Paid ₹${paidFines}, Unpaid ₹${unpaidFines}, Rate ${collectionRate}%`);

      setReportData({
        totalFines,
        paidFines,
        unpaidFines,
        collectionRate,
        customerStats: customerStats.sort((a, b) => (b.total || 0) - (a.total || 0))
      });
    } catch (error) {
      console.error('Load financial report error:', error);
      setReportData({
        totalFines: 0,
        paidFines: 0,
        unpaidFines: 0,
        collectionRate: 0,
        customerStats: []
      });
    }
  };

  const ReportTab = ({ title, icon, type }) => (
    <TouchableOpacity
      style={[
        styles.tab,
        { backgroundColor: selectedReport === type ? colors.primary : colors.card }
      ]}
      onPress={() => setSelectedReport(type)}
    >
      <Icon 
        name={icon} 
        size={24} 
        color={selectedReport === type ? '#fff' : colors.text} 
      />
      <Text style={[
        styles.tabText,
        { color: selectedReport === type ? '#fff' : colors.text }
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  const ExerciseReport = () => (
    <View>
      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.card }]}>
          <Text style={[styles.statValue, { color: colors.text }]}>{reportData.totalWorkouts}</Text>
          <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Total Workouts</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.card }]}>
          <Text style={[styles.statValue, { color: colors.text }]}>{reportData.completedWorkouts}</Text>
          <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Completed</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.card }]}>
          <Text style={[styles.statValue, { color: colors.text }]}>{reportData.completionRate}%</Text>
          <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Completion Rate</Text>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Top Exercises</Text>
        {reportData.exercises.slice(0, 10).map((exercise, index) => (
          <View key={index} style={styles.listItem}>
            <View style={styles.listItemLeft}>
              <Text style={[styles.listItemRank, { color: colors.text + '60' }]}>#{index + 1}</Text>
              <Text style={[styles.listItemName, { color: colors.text }]}>{exercise.name}</Text>
            </View>
            <View style={styles.listItemRight}>
              <Text style={[styles.listItemValue, { color: '#4FAE5A' }]}>{exercise.completed}</Text>
              <Text style={[styles.listItemSubtext, { color: colors.text + '60' }]}>/ {exercise.count}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Customer Performance</Text>
        {reportData.customerStats.map((customer, index) => (
          <View key={index} style={styles.listItem}>
            <Text style={[styles.listItemName, { color: colors.text }]}>{customer.name}</Text>
            <View style={styles.listItemRight}>
              <Text style={[styles.listItemValue, { color: colors.text }]}>{customer.percentage}%</Text>
              <Text style={[styles.listItemSubtext, { color: colors.text + '60' }]}>
                ({customer.completed}/{customer.total})
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const AttendanceReport = () => {
    if (!reportData || typeof reportData !== 'object') {
      return (
        <View style={styles.errorContainer}>
          <Icon name="alert-circle" size={48} color={colors.text + '40'} />
          <Text style={[styles.errorText, { color: colors.text }]}>No attendance data available</Text>
        </View>
      );
    }

    const {
      totalPresent = 0,
      totalLate = 0,
      totalAbsent = 0,
      attendanceRate = 0,
      customerStats = []
    } = reportData;

    return (
      <View>
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, { backgroundColor: colors.card }]}>
            <Icon name="check-circle" size={32} color="#4FAE5A" />
            <Text style={[styles.statValue, { color: colors.text }]}>{totalPresent}</Text>
            <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Present</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.card }]}>
            <Icon name="clock-alert" size={32} color="#ffc74f" />
            <Text style={[styles.statValue, { color: colors.text }]}>{totalLate}</Text>
            <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Late</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.card }]}>
            <Icon name="close-circle" size={32} color="#f95f5f" />
            <Text style={[styles.statValue, { color: colors.text }]}>{totalAbsent}</Text>
            <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Absent</Text>
          </View>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.summaryTitle, { color: colors.text }]}>Attendance Rate</Text>
          <Text style={[styles.summaryValue, { color: colors.primary }]}>{attendanceRate}%</Text>
          <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
            <View style={[styles.progressFill, { 
              backgroundColor: colors.primary,
              width: `${Math.max(0, Math.min(100, attendanceRate))}%`
            }]} />
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Customer Attendance</Text>
          {customerStats && customerStats.length > 0 ? (
            customerStats.map((customer, index) => {
              if (!customer || typeof customer !== 'object') return null;
              
              return (
                <View key={index} style={styles.listItem}>
                  <Text style={[styles.listItemName, { color: colors.text }]}>
                    {customer.name || 'Unknown Customer'}
                  </Text>
                  <View style={styles.attendanceStats}>
                    <View style={styles.attendanceBadge}>
                      <Icon name="check" size={14} color="#4FAE5A" />
                      <Text style={[styles.attendanceBadgeText, { color: colors.text }]}>
                        {customer.present || 0}
                      </Text>
                    </View>
                    <View style={styles.attendanceBadge}>
                      <Icon name="clock" size={14} color="#ffc74f" />
                      <Text style={[styles.attendanceBadgeText, { color: colors.text }]}>
                        {customer.late || 0}
                      </Text>
                    </View>
                    <View style={styles.attendanceBadge}>
                      <Icon name="close" size={14} color="#f95f5f" />
                      <Text style={[styles.attendanceBadgeText, { color: colors.text }]}>
                        {customer.absent || 0}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: colors.text + '60' }]}>No attendance records found</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const FinancialReport = () => {
    if (!reportData || typeof reportData !== 'object') {
      return (
        <View style={styles.errorContainer}>
          <Icon name="alert-circle" size={48} color={colors.text + '40'} />
          <Text style={[styles.errorText, { color: colors.text }]}>No financial data available</Text>
        </View>
      );
    }

    const {
      totalFines = 0,
      paidFines = 0,
      unpaidFines = 0,
      collectionRate = 0,
      customerStats = []
    } = reportData;

    return (
      <View>
        <View style={styles.statsGrid}>
          <View style={[styles.statBox, { backgroundColor: colors.card }]}>
            <Icon name="cash" size={32} color="#4FAE5A" />
            <Text style={[styles.statValue, { color: colors.text }]}>₹{totalFines}</Text>
            <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Total Fines</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.card }]}>
            <Icon name="check-circle" size={32} color="#4FAE5A" />
            <Text style={[styles.statValue, { color: colors.text }]}>₹{paidFines}</Text>
            <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Paid</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.card }]}>
            <Icon name="alert-circle" size={32} color="#f95f5f" />
            <Text style={[styles.statValue, { color: colors.text }]}>₹{unpaidFines}</Text>
            <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Unpaid</Text>
          </View>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.summaryTitle, { color: colors.text }]}>Collection Rate</Text>
          <Text style={[styles.summaryValue, { color: colors.primary }]}>{collectionRate}%</Text>
          <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
            <View style={[styles.progressFill, { 
              backgroundColor: colors.primary,
              width: `${Math.max(0, Math.min(100, collectionRate))}%`
            }]} />
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Customer Fines</Text>
          {customerStats && customerStats.length > 0 ? (
            customerStats.map((customer, index) => {
              if (!customer || typeof customer !== 'object') return null;
              
              return (
                <View key={index} style={styles.listItem}>
                  <View>
                    <Text style={[styles.listItemName, { color: colors.text }]}>
                      {customer.name || 'Unknown Customer'}
                    </Text>
                    <Text style={[styles.listItemSubtext, { color: colors.text + '60' }]}>
                      {customer.fineCount || 0} fines
                    </Text>
                  </View>
                  <View style={styles.financeStats}>
                    <Text style={[styles.totalAmount, { color: colors.text }]}>₹{customer.total || 0}</Text>
                    <Text style={[styles.paidAmount, { color: '#4FAE5A' }]}>₹{customer.paid || 0}</Text>
                    <Text style={[styles.unpaidAmount, { color: '#f95f5f' }]}>₹{customer.unpaid || 0}</Text>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: colors.text + '60' }]}>No financial records found</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Reports</Text>
      </View>

      <View style={styles.monthSelector}>
        <TouchableOpacity
          onPress={() => setSelectedMonth(moment(selectedMonth).subtract(1, 'month').format('YYYY-MM'))}
          style={styles.monthButton}
        >
          <Icon name="chevron-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.monthText, { color: colors.text }]}>
          {moment(selectedMonth).format('MMMM YYYY')}
        </Text>
        <TouchableOpacity
          onPress={() => setSelectedMonth(moment(selectedMonth).add(1, 'month').format('YYYY-MM'))}
          style={styles.monthButton}
        >
          <Icon name="chevron-right" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        <ReportTab title="Exercise" icon="dumbbell" type="exercise" />
        <ReportTab title="Attendance" icon="calendar-check" type="attendance" />
        <ReportTab title="Financial" icon="cash" type="financial" />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: colors.text }]}>Loading report...</Text>
          </View>
        ) : reportData ? (
          <>
            {selectedReport === 'exercise' && <ExerciseReport />}
            {selectedReport === 'attendance' && <AttendanceReport />}
            {selectedReport === 'financial' && <FinancialReport />}
          </>
        ) : null}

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
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 50,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  monthButton: {
    padding: 8,
  },
  monthText: {
    fontSize: 18,
    fontWeight: '600',
  },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  summaryCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: 'center',
  },
  summaryTitle: {
    fontSize: 16,
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  progressBar: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  section: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  listItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  listItemRank: {
    fontSize: 14,
    marginRight: 12,
    width: 30,
  },
  listItemName: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  listItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listItemValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  listItemSubtext: {
    fontSize: 12,
    marginLeft: 4,
  },
  attendanceStats: {
    flexDirection: 'row',
    gap: 8,
  },
  attendanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  attendanceBadgeText: {
    fontSize: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  bottomPadding: {
    height: 100,
  },
});

export default ReportsScreen;
