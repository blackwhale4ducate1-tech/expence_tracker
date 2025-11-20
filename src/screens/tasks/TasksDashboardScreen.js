import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import taskService from '../../services/TaskService';
import { format } from 'date-fns';

const TasksDashboardScreen = ({ navigation }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [statistics, setStatistics] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    currentStreak: 0,
  });
  const [expandedSections, setExpandedSections] = useState({
    completed: false,
  });
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedTasks, setSelectedTasks] = useState(new Set());

  const { colors, typography, spacing, createStyles, getShadowStyle } = useTheme();
  const { user } = useAuth();

  const styles = createStyles(({ colors, typography, spacing }) => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContainer: {
      padding: spacing.lg,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.lg,
    },
    dateContainer: {
      flex: 1,
    },
    dateText: {
      ...typography.h6,
      color: colors.onBackground,
    },
    dateSubtext: {
      ...typography.body2,
      color: colors.onSurfaceVariant,
    },
    actionButtons: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    actionButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      ...getShadowStyle('small'),
    },
    progressCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      ...getShadowStyle('small'),
    },
    progressHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    progressTitle: {
      ...typography.subtitle1,
      color: colors.onSurface,
    },
    progressPercentage: {
      ...typography.h6,
      color: colors.primary,
    },
    progressBar: {
      height: 8,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 4,
      marginBottom: spacing.sm,
    },
    progressFill: {
      height: '100%',
      backgroundColor: colors.primary,
      borderRadius: 4,
    },
    progressStats: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    progressStat: {
      alignItems: 'center',
    },
    progressStatValue: {
      ...typography.subtitle2,
      color: colors.onSurface,
    },
    progressStatLabel: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
    },
    quickActionsContainer: {
      marginBottom: spacing.lg,
    },
    quickActionsTitle: {
      ...typography.subtitle1,
      color: colors.onBackground,
      marginBottom: spacing.md,
    },
    quickActionsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    quickActionCard: {
      flex: 1,
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: spacing.md,
      marginHorizontal: spacing.xs,
      alignItems: 'center',
      ...getShadowStyle('small'),
    },
    quickActionIcon: {
      marginBottom: spacing.xs,
    },
    quickActionText: {
      ...typography.caption,
      color: colors.onPrimary,
      textAlign: 'center',
      fontWeight: '600',
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
      marginTop: spacing.lg,
    },
    sectionTitle: {
      ...typography.h6,
      color: colors.onBackground,
    },
    sectionCount: {
      ...typography.body2,
      color: colors.onSurfaceVariant,
    },
    taskCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginBottom: spacing.sm,
      ...getShadowStyle('small'),
    },
    taskCardSelected: {
      borderWidth: 2,
      borderColor: colors.primary,
    },
    taskHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginBottom: spacing.sm,
    },
    taskCheckbox: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.primary,
      marginRight: spacing.md,
      justifyContent: 'center',
      alignItems: 'center',
    },
    taskCheckboxCompleted: {
      backgroundColor: colors.primary,
    },
    taskContent: {
      flex: 1,
    },
    taskTitle: {
      ...typography.subtitle1,
      color: colors.onSurface,
      marginBottom: spacing.xs,
    },
    taskTitleCompleted: {
      textDecorationLine: 'line-through',
      opacity: 0.7,
    },
    taskDescription: {
      ...typography.body2,
      color: colors.onSurfaceVariant,
      marginBottom: spacing.sm,
    },
    taskMeta: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    taskBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
    },
    taskBadgeText: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      marginLeft: spacing.xs,
      fontSize: 11,
    },
    taskMenu: {
      padding: spacing.sm,
    },
    subtaskProgress: {
      marginTop: spacing.sm,
    },
    subtaskText: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      marginBottom: spacing.xs,
    },
    subtaskBar: {
      height: 4,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 2,
    },
    subtaskFill: {
      height: '100%',
      backgroundColor: colors.secondary,
      borderRadius: 2,
    },
    emptyState: {
      alignItems: 'center',
      padding: spacing.xl,
      marginTop: spacing.xl,
    },
    emptyStateIcon: {
      marginBottom: spacing.md,
    },
    emptyStateText: {
      ...typography.body1,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      marginBottom: spacing.lg,
    },
    emptyStateButton: {
      backgroundColor: colors.primary,
      borderRadius: 8,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
    emptyStateButtonText: {
      ...typography.button,
      color: colors.onPrimary,
    },
    multiSelectBar: {
      backgroundColor: colors.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
    multiSelectText: {
      ...typography.subtitle1,
      color: colors.onPrimary,
    },
    multiSelectActions: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    multiSelectAction: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 8,
      backgroundColor: colors.onPrimary + '20',
    },
    multiSelectActionText: {
      ...typography.button,
      color: colors.onPrimary,
      fontSize: 12,
    },
    expandableSection: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      marginBottom: spacing.md,
      overflow: 'hidden',
      ...getShadowStyle('small'),
    },
    expandableHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: spacing.lg,
    },
    expandableTitle: {
      ...typography.subtitle1,
      color: colors.onSurface,
    },
    expandableContent: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
  }));

  useEffect(() => {
    loadTasksForDate();
  }, [selectedDate]);

  // Ensure data is hydrated when returning to this screen
  useFocusEffect(
    useCallback(() => {
      loadTasksForDate();
    }, [selectedDate, user?.id])
  );

  const loadTasksForDate = useCallback(async () => {
    try {
      if (!user?.id) return;
      
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const result = await taskService.getTasksForDate(user.id, dateStr);
      
      if (result.success) {
        setTasks(result.tasks);
        calculateStatistics(result.tasks);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
    }
  }, [selectedDate, user?.id]);

  const calculateStatistics = (taskList) => {
    const totalTasks = taskList.length;
    const completedTasks = taskList.filter(task => 
      task.type === 'habit' ? task.completedToday : task.is_completed
    ).length;
    const pendingTasks = totalTasks - completedTasks;
    
    // Calculate current streak (simplified - would need more complex logic)
    const currentStreak = Math.max(...taskList.map(task => task.current_streak || 0), 0);
    
    setStatistics({
      totalTasks,
      completedTasks,
      pendingTasks,
      currentStreak,
    });
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadTasksForDate();
    setRefreshing(false);
  }, [loadTasksForDate]);

  const handleTaskPress = (task) => {
    if (multiSelectMode) {
      toggleTaskSelection(task.id);
    } else {
      navigation.navigate('TaskDetail', { taskId: task.id });
    }
  };

  const handleTaskLongPress = (task) => {
    setMultiSelectMode(true);
    setSelectedTasks(new Set([task.id]));
  };

  const toggleTaskSelection = (taskId) => {
    const newSelected = new Set(selectedTasks);
    if (newSelected.has(taskId)) {
      newSelected.delete(taskId);
    } else {
      newSelected.add(taskId);
    }
    setSelectedTasks(newSelected);
    
    if (newSelected.size === 0) {
      setMultiSelectMode(false);
    }
  };

  const handleTaskComplete = async (task) => {
    try {
      const result = await taskService.completeTask(task.id, {
        completion_date: format(selectedDate, 'yyyy-MM-dd'),
        completion_time: format(new Date(), 'HH:mm'),
      });
      
      if (result.success) {
        await loadTasksForDate();
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to complete task');
    }
  };

  const handleTaskUncomplete = async (task) => {
    try {
      const result = await taskService.uncompleteTask(task.id, format(selectedDate, 'yyyy-MM-dd'));
      
      if (result.success) {
        await loadTasksForDate();
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to uncomplete task');
    }
  };

  const handleBatchComplete = async () => {
    try {
      const taskIds = Array.from(selectedTasks);
      const result = await taskService.batchCompleteTask(taskIds, {
        completion_date: format(selectedDate, 'yyyy-MM-dd'),
        completion_time: format(new Date(), 'HH:mm'),
      });
      
      if (result.success) {
        setMultiSelectMode(false);
        setSelectedTasks(new Set());
        await loadTasksForDate();
      } else {
        Alert.alert('Error', result.message || 'Failed to complete tasks');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to complete tasks');
    }
  };

  const handleQuickAction = (action) => {
    switch (action) {
      case 'addTask':
        navigation.navigate('AddTask');
        break;
      case 'addHabit':
        navigation.navigate('AddTask', { type: 'habit' });
        break;
      case 'templates':
        // TODO: Navigate to templates screen
        Alert.alert('Templates', 'Templates feature coming soon!');
        break;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High': return colors.error;
      case 'Medium': return colors.warning;
      case 'Low': return colors.success;
      default: return colors.onSurfaceVariant;
    }
  };

  const getTimeDisplay = (task) => {
    if (task.due_time) {
      return format(new Date(`2000-01-01T${task.due_time}`), 'h:mm a');
    }
    return 'Anytime';
  };

  const renderTaskCard = (task) => {
    const isCompleted = task.type === 'habit' ? task.completedToday : task.is_completed;
    const isSelected = selectedTasks.has(task.id);
    const subtaskProgress = task.total_subtasks > 0 
      ? ((task.total_subtasks - task.pending_subtasks) / task.total_subtasks) * 100 
      : 0;

    return (
      <TouchableOpacity
        key={task.id}
        style={[styles.taskCard, isSelected && styles.taskCardSelected]}
        onPress={() => handleTaskPress(task)}
        onLongPress={() => handleTaskLongPress(task)}
        activeOpacity={0.7}
      >
        <View style={styles.taskHeader}>
          <TouchableOpacity
            style={[styles.taskCheckbox, isCompleted && styles.taskCheckboxCompleted]}
            onPress={() => isCompleted ? handleTaskUncomplete(task) : handleTaskComplete(task)}
          >
            {isCompleted && (
              <Icon name="check" size={16} color={colors.onPrimary} />
            )}
          </TouchableOpacity>
          
          <View style={styles.taskContent}>
            <Text style={[styles.taskTitle, isCompleted && styles.taskTitleCompleted]}>
              {task.title}
            </Text>
            
            {task.description && (
              <Text style={styles.taskDescription} numberOfLines={2}>
                {task.description}
              </Text>
            )}
            
            <View style={styles.taskMeta}>
              <View style={styles.taskBadge}>
                <Icon 
                  name="flag" 
                  size={12} 
                  color={getPriorityColor(task.priority)} 
                />
                <Text style={styles.taskBadgeText}>{task.priority}</Text>
              </View>
              
              <View style={styles.taskBadge}>
                <Icon name="schedule" size={12} color={colors.onSurfaceVariant} />
                <Text style={styles.taskBadgeText}>{getTimeDisplay(task)}</Text>
              </View>
              
              {task.category && (
                <View style={styles.taskBadge}>
                  <Icon name="folder" size={12} color={colors.onSurfaceVariant} />
                  <Text style={styles.taskBadgeText}>{task.category}</Text>
                </View>
              )}
              
              {task.type === 'habit' && task.current_streak > 0 && (
                <View style={styles.taskBadge}>
                  <Icon name="local-fire-department" size={12} color={colors.warning} />
                  <Text style={styles.taskBadgeText}>{task.current_streak} day streak</Text>
                </View>
              )}
            </View>
            
            {task.total_subtasks > 0 && (
              <View style={styles.subtaskProgress}>
                <Text style={styles.subtaskText}>
                  Subtasks: {task.total_subtasks - task.pending_subtasks}/{task.total_subtasks} completed
                </Text>
                <View style={styles.subtaskBar}>
                  <View style={[styles.subtaskFill, { width: `${subtaskProgress}%` }]} />
                </View>
              </View>
            )}
          </View>
          
          <TouchableOpacity style={styles.taskMenu}>
            <Icon name="more-vert" size={20} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderTaskSection = (title, taskList, icon) => {
    if (taskList.length === 0) return null;
    
    return (
      <View>
        <View style={styles.sectionHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name={icon} size={20} color={colors.primary} style={{ marginRight: spacing.sm }} />
            <Text style={styles.sectionTitle}>{title}</Text>
          </View>
          <Text style={styles.sectionCount}>({taskList.length})</Text>
        </View>
        {taskList.map(renderTaskCard)}
      </View>
    );
  };

  const completionPercentage = statistics.totalTasks > 0 
    ? Math.round((statistics.completedTasks / statistics.totalTasks) * 100) 
    : 0;

  const pendingTasks = tasks.filter(task => 
    task.type === 'habit' ? !task.completedToday : !task.is_completed
  );
  const completedTasks = tasks.filter(task => 
    task.type === 'habit' ? task.completedToday : task.is_completed
  );
  const habitTasks = tasks.filter(task => task.type === 'habit');
  const scheduledTasks = tasks.filter(task => task.type !== 'habit');

  return (
    <SafeAreaView style={styles.container}>
      {multiSelectMode && (
        <View style={styles.multiSelectBar}>
          <Text style={styles.multiSelectText}>
            {selectedTasks.size} selected
          </Text>
          <View style={styles.multiSelectActions}>
            <TouchableOpacity
              style={styles.multiSelectAction}
              onPress={handleBatchComplete}
            >
              <Text style={styles.multiSelectActionText}>Complete</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.multiSelectAction}
              onPress={() => {
                setMultiSelectMode(false);
                setSelectedTasks(new Set());
              }}
            >
              <Text style={styles.multiSelectActionText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      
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
          <View style={styles.dateContainer}>
            <Text style={styles.dateText}>
              {format(selectedDate, 'EEEE, MMMM d')}
            </Text>
            <Text style={styles.dateSubtext}>
              {format(selectedDate, 'yyyy')}
            </Text>
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.actionButton}>
              <Icon name="calendar-today" size={20} color={colors.onSurface} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Icon name="filter-list" size={20} color={colors.onSurface} />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate('AddTask')}
            >
              <Icon name="add" size={20} color={colors.onSurface} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Progress Card */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Progress Today</Text>
            <Text style={styles.progressPercentage}>{completionPercentage}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${completionPercentage}%` }]} />
          </View>
          <View style={styles.progressStats}>
            <View style={styles.progressStat}>
              <Text style={styles.progressStatValue}>{statistics.completedTasks}</Text>
              <Text style={styles.progressStatLabel}>Completed</Text>
            </View>
            <View style={styles.progressStat}>
              <Text style={styles.progressStatValue}>{statistics.pendingTasks}</Text>
              <Text style={styles.progressStatLabel}>Pending</Text>
            </View>
            <View style={styles.progressStat}>
              <Text style={styles.progressStatValue}>{statistics.currentStreak}</Text>
              <Text style={styles.progressStatLabel}>Streak</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsContainer}>
          <Text style={styles.quickActionsTitle}>Quick Actions</Text>
          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => handleQuickAction('addTask')}
            >
              <Icon
                name="add-task"
                size={20}
                color={colors.onPrimary}
                style={styles.quickActionIcon}
              />
              <Text style={styles.quickActionText}>Add Task</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => handleQuickAction('addHabit')}
            >
              <Icon
                name="repeat"
                size={20}
                color={colors.onPrimary}
                style={styles.quickActionIcon}
              />
              <Text style={styles.quickActionText}>Add Habit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickActionCard}
              onPress={() => handleQuickAction('templates')}
            >
              <Icon
                name="content-copy"
                size={20}
                color={colors.onPrimary}
                style={styles.quickActionIcon}
              />
              <Text style={styles.quickActionText}>Templates</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tasks Sections */}
        {tasks.length === 0 ? (
          <View style={styles.emptyState}>
            <Icon
              name="assignment"
              size={64}
              color={colors.onSurfaceVariant}
              style={styles.emptyStateIcon}
            />
            <Text style={styles.emptyStateText}>
              No tasks for today.{'\n'}Start by adding your first task!
            </Text>
            <TouchableOpacity
              style={styles.emptyStateButton}
              onPress={() => navigation.navigate('AddTask')}
            >
              <Text style={styles.emptyStateButtonText}>Add Task</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {renderTaskSection('Today\'s Tasks', pendingTasks, 'today')}
            {renderTaskSection('Daily Habits', habitTasks, 'repeat')}
            
            {completedTasks.length > 0 && (
              <TouchableOpacity
                style={styles.expandableSection}
                onPress={() => setExpandedSections(prev => ({
                  ...prev,
                  completed: !prev.completed
                }))}
              >
                <View style={styles.expandableHeader}>
                  <Text style={styles.expandableTitle}>
                    Completed Today ({completedTasks.length})
                  </Text>
                  <Icon
                    name={expandedSections.completed ? 'expand-less' : 'expand-more'}
                    size={24}
                    color={colors.onSurface}
                  />
                </View>
                {expandedSections.completed && (
                  <View style={styles.expandableContent}>
                    {completedTasks.map(renderTaskCard)}
                  </View>
                )}
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default TasksDashboardScreen;
