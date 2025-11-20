import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../../theme/theme';
import skillsService from '../../services/SkillsService';
import CustomModal from '../../components/CustomModal';

const { width } = Dimensions.get('window');

const SkillsScreen = ({ navigation }) => {
  const [skills, setSkills] = useState([]);
  const [filteredSkills, setFilteredSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateFilter, setDateFilter] = useState('all'); // 'today', 'week', 'month', 'all'
  const [modalConfig, setModalConfig] = useState({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  
  const { user, refreshDashboard, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  useEffect(() => {
    loadSkills();
  }, []);

  useEffect(() => {
    filterSkills();
  }, [skills, searchQuery, selectedDate, dateFilter]);

  const loadSkills = async () => {
    try {
      if (!user) return;
      
      setLoading(true);
      const result = await skillsService.getAllSkills();
      if (result.success) {
        setSkills(result.skills);
      } else {
        console.error('Error loading skills:', result.error);
        setSkills([]);
        showModal('error', 'Error', 'Failed to load skills');
      }
    } catch (error) {
      console.error('Error loading skills:', error);
      setSkills([]);
      showModal('error', 'Error', 'Failed to load skills');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSkills();
    await refreshDashboard();
    setRefreshing(false);
  }, [refreshDashboard]);

  const filterSkills = () => {
    let filtered = skills;

    // Filter by date
    if (dateFilter !== 'all') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const selectedDateNormalized = new Date(selectedDate);
      selectedDateNormalized.setHours(0, 0, 0, 0);
      
      filtered = filtered.filter(skill => {
        const skillDate = new Date(skill.createdAt || skill.updatedAt);
        skillDate.setHours(0, 0, 0, 0);
        
        switch (dateFilter) {
          case 'today':
            return skillDate.getTime() === today.getTime();
          case 'week':
            const weekStart = new Date(today);
            weekStart.setDate(today.getDate() - today.getDay());
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);
            weekEnd.setHours(23, 59, 59, 999);
            return skillDate >= weekStart && skillDate <= weekEnd;
          case 'month':
            const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
            const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            monthEnd.setHours(23, 59, 59, 999);
            return skillDate >= monthStart && skillDate <= monthEnd;
          case 'selected':
            // Filter by the specific selected date
            return skillDate.getTime() === selectedDateNormalized.getTime();
          default:
            return true;
        }
      });
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(skill => {
        const name = skill.name ? skill.name.toLowerCase() : '';
        const description = skill.description ? skill.description.toLowerCase() : '';
        const category = skill.category ? skill.category.toLowerCase() : '';
        const currentLevel = skill.currentLevel ? skill.currentLevel.toLowerCase() : '';

        return (
          name.includes(query) ||
          description.includes(query) ||
          category.includes(query) ||
          currentLevel.includes(query)
        );
      });
    }

    setFilteredSkills(filtered);
  };

  const showModal = (type, title, message, onConfirm = null, showCancel = false) => {
    setModalConfig({ visible: true, type, title, message, onConfirm, showCancel });
  };

  const hideModal = () => {
    setModalConfig({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  };

  const deleteSkill = async (skillId) => {
    showModal(
      'confirm',
      'Delete Exercise',
      'Are you sure you want to delete this exercise? This action cannot be undone.',
      async () => {
        try {
          const result = await skillsService.deleteSkill(skillId);
          if (result.success) {
            await loadSkills();
            await refreshDashboard();
            showModal('success', 'Success', 'Exercise deleted successfully!');
          } else {
            showModal('error', 'Error', result.error || 'Failed to delete skill');
          }
        } catch (error) {
          console.error('Error deleting skill:', error);
          showModal('error', 'Error', 'Failed to delete skill');
        }
      },
      true
    );
  };

  const logWorkout = async (skill) => {
    // For now, we'll use a simple default duration. In a real app, you might want to create a custom input modal
    const duration = 30; // Default 30 minutes
    
    showModal(
      'confirm',
      'Log Workout',
      `Log a ${duration}-minute workout session for ${skill.title}?`,
      async () => {
        try {
          const result = await skillsService.addPracticeLog(skill.id, {
            duration: duration,
            date: new Date().toISOString().split('T')[0]
          });
          if (result.success) {
            await loadSkills();
            await refreshDashboard();
            showModal('success', 'Success', `Logged ${duration} minutes of ${skill.title} practice!`);
          } else {
            showModal('error', 'Error', result.error || 'Failed to log workout');
          }
        } catch (error) {
          console.error('Error logging workout:', error);
          showModal('error', 'Error', 'Failed to log workout');
        }
      },
      true
    );
  };

  const onDateChange = (event, date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
      setDateFilter('selected'); // Set filter to selected when user picks a specific date
    }
  };

  const getLevelColor = (level) => {
    const normalized = (level || '').toLowerCase();

    switch (normalized) {
      case 'beginner': return colors.info;
      case 'intermediate': return colors.warning;
      case 'advanced': return colors.success;
      case 'expert': return colors.error;
      default: return colors.primary;
    }
  };

  const ExerciseItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.skillItem, { backgroundColor: colors.surface }]}
      onPress={() => navigation.navigate('EditSkill', { skill: item })}
      activeOpacity={0.7}
    >
      <View style={styles.skillHeader}>
        <View style={styles.skillHeaderLeft}>
          <View style={[
            styles.skillIcon,
            { backgroundColor: (item.color || colors.primary) + '20' }
          ]}>
            <Icon 
              name="fitness-center" 
              size={24} 
              color={item.color || colors.primary} 
            />
          </View>
          <View style={styles.skillInfo}>
            <Text style={[styles.skillTitle, { color: colors.onSurface }]}>
              {item.name}
            </Text>
            <Text style={[styles.skillDescription, { color: colors.onSurfaceVariant }]}>
              {item.description || 'No description'}
            </Text>
            <View style={styles.exerciseDetails}>
              <Text style={[styles.exerciseDetailText, { color: colors.onSurfaceVariant }]}>
                {item.sets || 0} sets • {item.reps || 0} reps • {item.duration || 0} min
              </Text>
            </View>
          </View>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => deleteSkill(item.id)}
        >
          <Icon name="delete-outline" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>

      <View style={styles.skillProgress}>
        <View style={styles.progressHeader}>
          <Text style={[styles.progressLabel, { color: colors.onSurfaceVariant }]}>
            Total Time ({item.category})
          </Text>
          <TouchableOpacity
            style={styles.progressButton}
            onPress={() => logWorkout(item.id)}
          >
            <Text style={[styles.progressPercentage, { color: colors.primary }]}>
              {Math.round((item.totalPracticeTime || 0) / 60)}h {(item.totalPracticeTime || 0) % 60}m
            </Text>
          </TouchableOpacity>
        </View>
        
        <View style={[styles.progressBar, { backgroundColor: colors.surfaceVariant }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: item.color || colors.primary,
                width: `${Math.min(((item.totalPracticeTime || 0) / (item.targetHours * 60 || 6000)) * 100, 100)}%`,
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.skillFooter}>
        <View style={[
          styles.levelBadge,
          { backgroundColor: getLevelColor(item.currentLevel) + '20' }
        ]}>
          <Text style={[
            styles.levelText,
            { color: getLevelColor(item.currentLevel) }
          ]}>
            {item.currentLevel}
          </Text>
        </View>
        <View style={styles.streakBadge}>
          <Icon name="local-fire-department" size={16} color={colors.warning} />
          <Text style={[styles.streakText, { color: colors.onSurfaceVariant }]}>
            {item.currentStreak || 0} day streak
          </Text>
        </View>
      </View>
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

  const EmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="fitness-center" size={64} color={colors.onSurfaceVariant} />
      <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
        No exercises found
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.onSurfaceVariant }]}>
        {searchQuery || dateFilter !== 'all'
          ? 'Try adjusting your search or date filter'
          : 'Start your fitness journey by adding your first exercise'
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
    },
    searchInput: {
      flex: 1,
      ...typography.bodyMedium,
      color: colors.onSurface,
      paddingVertical: spacing.sm,
      marginLeft: spacing.sm,
    },
    content: {
      flex: 1,
    },
    exerciseItem: {
      marginHorizontal: spacing.lg,
      marginVertical: spacing.xs,
      borderRadius: 12,
      padding: spacing.md,
      ...elevation.level1,
    },
    skillHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: spacing.md,
    },
    skillHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    skillIcon: {
      width: 48,
      height: 48,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
    },
    skillInfo: {
      flex: 1,
    },
    skillTitle: {
      ...typography.titleMedium,
      fontWeight: '600',
      marginBottom: 2,
    },
    skillDescription: {
      ...typography.bodyMedium,
    },
    deleteButton: {
      padding: spacing.xs,
    },
    skillProgress: {
      marginBottom: spacing.md,
    },
    progressHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    progressLabel: {
      ...typography.labelMedium,
    },
    progressButton: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    progressPercentage: {
      ...typography.labelLarge,
      fontWeight: '600',
    },
    progressBar: {
      height: 8,
      borderRadius: 4,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: 4,
    },
    skillFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    levelBadge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: 12,
    },
    levelText: {
      ...typography.labelSmall,
      fontWeight: '600',
    },
    createdDate: {
      ...typography.bodySmall,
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
    exerciseDetails: {
      marginTop: spacing.xs,
    },
    exerciseDetailText: {
      ...typography.bodySmall,
      fontWeight: '500',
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
    filtersContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.sm,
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
    streakBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    streakText: {
      ...typography.bodySmall,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Exercises</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddSkill')}
          >
            <Icon name="add" size={24} color={colors.onPrimary} />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Icon name="search" size={20} color={colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search exercises..."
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
        <View style={styles.filtersContainer}>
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
      </View>

      {/* Exercises List */}
      <View style={styles.content}>
        {loading ? (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
              Loading exercises...
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredSkills}
            renderItem={({ item }) => <ExerciseItem item={item} />}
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
              filteredSkills.length === 0 ? { flex: 1 } : { paddingVertical: spacing.md }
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

export default SkillsScreen;
