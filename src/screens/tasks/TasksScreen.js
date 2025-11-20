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
import taskService from '../../services/TaskService';
import CustomModal from '../../components/CustomModal';

const { width } = Dimensions.get('window');

const TasksScreen = ({ navigation }) => {
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateFilter, setDateFilter] = useState('all'); // 'today', 'week', 'month', 'all'
  const [modalConfig, setModalConfig] = useState({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  
  const { user, refreshDashboard, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  const filters = ['All', 'Pending', 'Active', 'Completed'];
  const priorities = ['Low', 'Medium', 'High', 'Urgent'];

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    filterTasks();
  }, [tasks, searchQuery, selectedFilter, selectedDate, dateFilter]);

  const loadTasks = async () => {
    try {
      if (!user) return;
      
      setLoading(true);
      const result = await taskService.getAllTasks(user.id);
      if (result.success) {
        setTasks(result.tasks);
      } else {
        console.error('Error loading tasks:', result.error);
        setTasks([]);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadTasks();
    await refreshDashboard();
    setRefreshing(false);
  }, [refreshDashboard]);

  const filterTasks = () => {
    let filtered = tasks;

    // Filter by date
    if (dateFilter !== 'all') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const selectedDateNormalized = new Date(selectedDate);
      selectedDateNormalized.setHours(0, 0, 0, 0);
      
      filtered = filtered.filter(task => {
        const taskDate = new Date(task.createdAt || task.created_at);
        taskDate.setHours(0, 0, 0, 0);
        
        switch (dateFilter) {
          case 'today':
            return taskDate.getTime() === today.getTime();
          case 'week':
            const weekStart = new Date(today);
            weekStart.setDate(today.getDate() - today.getDay());
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);
            weekEnd.setHours(23, 59, 59, 999);
            return taskDate >= weekStart && taskDate <= weekEnd;
          case 'month':
            const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
            const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            monthEnd.setHours(23, 59, 59, 999);
            return taskDate >= monthStart && taskDate <= monthEnd;
          case 'selected':
            // Filter by the specific selected date
            return taskDate.getTime() === selectedDateNormalized.getTime();
          default:
            return true;
        }
      });
    }

    // Filter by status
    if (selectedFilter !== 'All') {
      filtered = filtered.filter(task => task.status === selectedFilter);
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(task => {
        const title = task.title ? task.title.toLowerCase() : '';
        const description = task.description ? task.description.toLowerCase() : '';
        const category = task.category ? task.category.toLowerCase() : '';

        return (
          title.includes(query) ||
          description.includes(query) ||
          category.includes(query)
        );
      });
    }

    setFilteredTasks(filtered);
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

  const deleteTask = async (taskId) => {
    try {
      const result = await taskService.deleteTask(taskId);
      if (result.success) {
        await loadTasks();
        await refreshDashboard();
        setShowDeleteModal(false);
        setTaskToDelete(null);
        showModal('success', 'Success', 'Task deleted successfully!');
      } else {
        showModal('error', 'Error', result.error || 'Failed to delete task');
      }
    } catch (error) {
      console.error('Error deleting task:', error);
      showModal('error', 'Error', 'Failed to delete task');
    }
  };

  const toggleTaskCompletion = async (task) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      if (task.completed_at && task.completed_at.includes(today)) {
        // Mark as incomplete
        const result = await taskService.uncompleteTask(task.id);
        if (result.success) {
          await loadTasks();
          await refreshDashboard();
        }
      } else {
        // Mark as completed
        const result = await taskService.completeTask(task.id);
        if (result.success) {
          await loadTasks();
          await refreshDashboard();
        }
      }
    } catch (error) {
      console.error('Error toggling task completion:', error);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'urgent': return colors.error;
      case 'high': return colors.warning;
      case 'medium': return colors.info;
      case 'low': return colors.success;
      default: return colors.primary;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = date - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays === -1) return 'Yesterday';
    if (diffDays > 1) return `In ${diffDays} days`;
    if (diffDays < -1) return `${Math.abs(diffDays)} days ago`;

    return date.toLocaleDateString();
  };

  const TaskItem = ({ item }) => {
    const today = new Date().toISOString().split('T')[0];
    const isCompletedToday = item.completed_at && item.completed_at.includes(today);
    
    return (
      <TouchableOpacity
        style={[styles.taskItem, { backgroundColor: colors.surface }]}
        onPress={() => navigation.navigate('EditTask', { task: item })}
        activeOpacity={0.7}
      >
        <View style={styles.taskHeader}>
          <View style={styles.taskHeaderLeft}>
            <TouchableOpacity
              style={[
                styles.checkbox,
                isCompletedToday && styles.checkboxCompleted,
                { borderColor: getPriorityColor(item.priority) }
              ]}
              onPress={() => toggleTaskCompletion(item)}
            >
              {isCompletedToday && (
                <Icon name="check" size={16} color={colors.onPrimary} />
              )}
            </TouchableOpacity>
            
            <View style={styles.taskInfo}>
              <Text style={[
                styles.taskTitle,
                { color: colors.onSurface },
                isCompletedToday && styles.completedText
              ]}>
                {item.title}
              </Text>
              {item.description && (
                <Text style={[styles.taskDescription, { color: colors.onSurfaceVariant }]}>
                  {item.description}
                </Text>
              )}
            </View>
          </View>
          
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => {
              setTaskToDelete(item);
              setShowDeleteModal(true);
            }}
          >
            <Icon name="delete-outline" size={20} color={colors.error} />
          </TouchableOpacity>
        </View>

        <View style={styles.taskFooter}>
          <View style={styles.taskMeta}>
            <View style={[
              styles.priorityBadge,
              { backgroundColor: getPriorityColor(item.priority) + '20' }
            ]}>
              <Text style={[
                styles.priorityText,
                { color: getPriorityColor(item.priority) }
              ]}>
                {item.priority}
              </Text>
            </View>
            
            <View style={[styles.categoryBadge, { backgroundColor: colors.primaryContainer }]}>
              <Text style={[styles.categoryText, { color: colors.onPrimaryContainer }]}>
                {item.category}
              </Text>
            </View>
          </View>

          <View style={styles.taskStats}>
            {item.due_date && (
              <Text style={[styles.dueDate, { color: colors.onSurfaceVariant }]}>
                Due: {formatDate(item.due_date)}
              </Text>
            )}
            <Text style={[styles.completionCount, { color: colors.onSurfaceVariant }]}>
              {item.type === 'habit' ? `Streak: ${item.current_streak || 0}` : `Status: ${item.is_completed ? 'Completed' : 'Pending'}`}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const FilterChip = ({ filter, isSelected, onPress }) => (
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
        {filter}
      </Text>
    </TouchableOpacity>
  );

  const DeleteModal = () => (
    <Modal
      visible={showDeleteModal}
      transparent
      animationType="fade"
      onRequestClose={() => setShowDeleteModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.modalHeader}>
            <Icon name="warning" size={24} color={colors.warning} />
            <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
              Delete Task
            </Text>
          </View>
          
          <Text style={[styles.modalMessage, { color: colors.onSurfaceVariant }]}>
            Are you sure you want to delete "{taskToDelete?.title}"? This action cannot be undone.
          </Text>
          
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.surfaceVariant }]}
              onPress={() => setShowDeleteModal(false)}
            >
              <Text style={[styles.modalButtonText, { color: colors.onSurfaceVariant }]}>
                Cancel
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.error }]}
              onPress={() => deleteTask(taskToDelete?.id)}
            >
              <Text style={[styles.modalButtonText, { color: colors.onError }]}>
                Delete
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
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
      <Icon name="task" size={64} color={colors.onSurfaceVariant} />
      <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
        No tasks found
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.onSurfaceVariant }]}>
        {searchQuery || selectedFilter !== 'All' || dateFilter !== 'all'
          ? 'Try adjusting your search, filter, or date range'
          : 'Start building better habits by adding your first task'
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
      marginBottom: spacing.md,
    },
    searchInput: {
      flex: 1,
      ...typography.bodyMedium,
      color: colors.onSurface,
      paddingVertical: spacing.sm,
      marginLeft: spacing.sm,
    },
    filtersContainer: {
      paddingVertical: spacing.sm,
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
    content: {
      flex: 1,
    },
    taskItem: {
      marginHorizontal: spacing.lg,
      marginVertical: spacing.xs,
      borderRadius: 12,
      padding: spacing.md,
      ...elevation.level1,
    },
    taskHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: spacing.sm,
    },
    taskHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      flex: 1,
    },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
      marginTop: 2,
    },
    checkboxCompleted: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    taskInfo: {
      flex: 1,
    },
    taskTitle: {
      ...typography.titleMedium,
      fontWeight: '600',
      marginBottom: 2,
    },
    completedText: {
      textDecorationLine: 'line-through',
      opacity: 0.7,
    },
    taskDescription: {
      ...typography.bodyMedium,
      lineHeight: 20,
    },
    deleteButton: {
      padding: spacing.xs,
    },
    taskFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
    },
    taskMeta: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    priorityBadge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: 12,
    },
    priorityText: {
      ...typography.labelSmall,
      fontWeight: '600',
    },
    categoryBadge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: 12,
    },
    categoryText: {
      ...typography.labelSmall,
      fontWeight: '500',
    },
    taskStats: {
      alignItems: 'flex-end',
    },
    dueDate: {
      ...typography.bodySmall,
      marginBottom: 2,
    },
    completionCount: {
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
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      margin: spacing.lg,
      borderRadius: 16,
      padding: spacing.xl,
      ...elevation.level3,
      minWidth: width - 64,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.lg,
    },
    modalTitle: {
      ...typography.titleLarge,
      fontWeight: '600',
      marginLeft: spacing.md,
    },
    modalMessage: {
      ...typography.bodyLarge,
      lineHeight: 24,
      marginBottom: spacing.xl,
    },
    modalButtons: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: spacing.md,
    },
    modalButton: {
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      borderRadius: 8,
      minWidth: 80,
    },
    modalButtonText: {
      ...typography.labelLarge,
      fontWeight: '600',
      textAlign: 'center',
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
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Tasks</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddTask')}
          >
            <Icon name="add" size={24} color={colors.onPrimary} />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Icon name="search" size={20} color={colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search tasks..."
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

        {/* Status Filters */}
        <FlatList
          data={filters}
          renderItem={({ item }) => (
            <FilterChip
              filter={item}
              isSelected={selectedFilter === item}
              onPress={() => setSelectedFilter(item)}
            />
          )}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersContainer}
        />
      </View>

      {/* Tasks List */}
      <View style={styles.content}>
        {loading ? (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>
              Loading tasks...
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredTasks}
            renderItem={({ item }) => <TaskItem item={item} />}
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
              filteredTasks.length === 0 ? { flex: 1 } : { paddingVertical: spacing.md }
            }
            ListEmptyComponent={EmptyState}
          />
        )}
      </View>

      <DeleteModal />
      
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

export default TasksScreen;
