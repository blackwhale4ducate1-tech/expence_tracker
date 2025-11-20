import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import StorageService from '../services/StorageService';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import moment from 'moment';

const CustomerDetailsScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const { customer } = route.params;
  const [stats, setStats] = useState({
    totalWorkouts: 0,
    completedWorkouts: 0,
    attendanceRate: 0,
    totalFines: 0
  });

  useEffect(() => {
    loadCustomerStats();
  }, []);

  const loadCustomerStats = async () => {
    try {
      const monthStart = moment().startOf('month').format('YYYY-MM-DD');
      const monthEnd = moment().endOf('month').format('YYYY-MM-DD');

      const workouts = await StorageService.getWorkoutsInRange(customer.id, monthStart, monthEnd);
      const attendance = await StorageService.getAttendanceInRange(customer.id, monthStart, monthEnd);
      const fines = await StorageService.getCustomerFines(customer.id);

      const completed = workouts.filter(w => w.completionPercentage === 100).length;
      const present = attendance.filter(a => a.status === 'present').length;
      const attendanceRate = attendance.length > 0 ? Math.round((present / attendance.length) * 100) : 0;
      const totalFines = fines.reduce((sum, f) => sum + (f.amount || 0), 0);

      setStats({
        totalWorkouts: workouts.length,
        completedWorkouts: completed,
        attendanceRate,
        totalFines
      });
    } catch (error) {
      console.error('Load customer stats error:', error);
    }
  };

  const InfoRow = ({ label, value, icon }) => (
    <View style={styles.infoRow}>
      <Icon name={icon} size={20} color={colors.text + '60'} />
      <View style={styles.infoContent}>
        <Text style={[styles.infoLabel, { color: colors.text + '80' }]}>{label}</Text>
        <Text style={[styles.infoValue, { color: colors.text }]}>{value}</Text>
      </View>
    </View>
  );

  const StatCard = ({ title, value, icon, color }) => (
    <View style={[styles.statCard, { backgroundColor: colors.card }]}>
      <Icon name={icon} size={32} color={color} />
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statTitle, { color: colors.text + '80' }]}>{title}</Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Customer Details</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('EditCustomer', { customer })}
          style={styles.editButton}
        >
          <Icon name="pencil" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <View style={[styles.profileSection, { backgroundColor: colors.card }]}>
          {customer.photo ? (
            <Image source={{ uri: customer.photo }} style={styles.profilePhoto} />
          ) : (
            <View style={[styles.profilePhotoPlaceholder, { backgroundColor: colors.primary + '20' }]}>
              <Text style={[styles.profileInitial, { color: colors.primary }]}>
                {customer.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={[styles.customerName, { color: colors.text }]}>{customer.name}</Text>
          <View style={[styles.statusBadge, {
            backgroundColor: customer.status === 'active' ? '#4FAE5A20' : '#f95f5f20'
          }]}>
            <Text style={[styles.statusText, {
              color: customer.status === 'active' ? '#4FAE5A' : '#f95f5f'
            }]}>
              {customer.status === 'active' ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>

        {/* Info Section */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Information</Text>
          <InfoRow label="Contact" value={customer.contact} icon="phone" />
          {customer.email && <InfoRow label="Email" value={customer.email} icon="email" />}
          <InfoRow label="Membership" value={customer.membershipType} icon="card-account-details" />
          <InfoRow
            label="Join Date"
            value={moment(customer.joinDate).format('MMM D, YYYY')}
            icon="calendar"
          />
        </View>

        {/* Stats Section */}
        <View style={styles.statsSection}>
          <Text style={[styles.sectionTitle, { color: colors.text, paddingHorizontal: 20 }]}>
            This Month's Stats
          </Text>
          <View style={styles.statsGrid}>
            <StatCard
              title="Workouts"
              value={`${stats.completedWorkouts}/${stats.totalWorkouts}`}
              icon="dumbbell"
              color="#3b82f6"
            />
            <StatCard
              title="Attendance"
              value={`${stats.attendanceRate}%`}
              icon="calendar-check"
              color="#4FAE5A"
            />
            <StatCard
              title="Fines"
              value={`₹${stats.totalFines}`}
              icon="cash"
              color="#f95f5f"
            />
          </View>
        </View>

        {/* Quick Actions */}
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
          
          <TouchableOpacity 
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('AddEditCustomer', { customer })}
        >
          <Icon name="pencil" size={20} color="#fff" />
          <Text style={styles.actionButtonText}>Edit Customer</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionButton, { backgroundColor: '#f59e0b' }]}
          onPress={() => navigation.navigate('FineManagement')}
        >
          <Icon name="cash-plus" size={20} color="#fff" />
          <Text style={styles.actionButtonText}>Add Fine</Text>
        </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('DayWorkout', {
              date: moment().format('YYYY-MM-DD'),
              customers: [customer]
            })}
          >
            <Icon name="plus-circle" size={24} color={colors.primary} />
            <Text style={[styles.actionButtonText, { color: colors.text }]}>
              Add Today's Workout
            </Text>
            <Icon name="chevron-right" size={24} color={colors.text + '60'} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              // Navigate to calendar with this customer pre-selected
              navigation.navigate('Calendar');
            }}
          >
            <Icon name="calendar" size={24} color={colors.primary} />
            <Text style={[styles.actionButtonText, { color: colors.text }]}>
              View Workout History
            </Text>
            <Icon name="chevron-right" size={24} color={colors.text + '60'} />
          </TouchableOpacity>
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
    paddingVertical: 16,
    paddingTop: 50,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  editButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 32,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
  },
  profilePhoto: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  profilePhotoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitial: {
    fontSize: 40,
    fontWeight: 'bold',
  },
  customerName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoContent: {
    marginLeft: 16,
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
  },
  statsSection: {
    marginTop: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginTop: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statTitle: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 12,
  },
  actionButtonText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 16,
  },
  bottomPadding: {
    height: 100,
  },
});

export default CustomerDetailsScreen;
