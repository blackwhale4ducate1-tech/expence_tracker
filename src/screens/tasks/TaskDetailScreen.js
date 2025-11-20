import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import taskService from '../../services/TaskService';
import { format } from 'date-fns';

const TaskDetailScreen = ({ navigation, route }) => {
  const [task, setTask] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const { taskId } = route.params;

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
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      ...getShadowStyle('small'),
    },
    title: {
      ...typography.h5,
      color: colors.onSurface,
      marginBottom: spacing.sm,
    },
    description: {
      ...typography.body1,
      color: colors.onSurfaceVariant,
      lineHeight: 24,
    },
    metaContainer: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      ...getShadowStyle('small'),
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.sm,
    },
    metaIcon: {
      marginRight: spacing.md,
      width: 24,
    },
    metaLabel: {
      ...typography.body2,
      color: colors.onSurfaceVariant,
      flex: 1,
    },
    metaValue: {
      ...typography.subtitle2,
      color: colors.onSurface,
    },
    actionButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      marginBottom: spacing.md,
      ...getShadowStyle('small'),
    },
    actionButtonText: {
      ...typography.button,
      color: colors.onPrimary,
    },
    secondaryButton: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      marginBottom: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    secondaryButtonText: {
      ...typography.button,
      color: colors.onSurface,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      ...typography.body1,
      color: colors.onSurfaceVariant,
      marginTop: spacing.md,
    },
  }));

  useEffect(() => {
    loadTaskDetail();
  }, [taskId]);

  const loadTaskDetail = async () => {
    try {
      setIsLoading(true);
      const result = await taskService.getTask(taskId);
      
      if (result.success) {
        setTask(result.task);
      } else {
        Alert.alert('Error', result.error);
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error loading task detail:', error);
      Alert.alert('Error', 'Failed to load task details');
      navigation.goBack();
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteTask = async () => {
    try {
      const result = await taskService.completeTask(taskId, {
        completion_date: format(new Date(), 'yyyy-MM-dd'),
        completion_time: format(new Date(), 'HH:mm'),
      });
      
      if (result.success) {
        Alert.alert('Success', 'Task completed!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to complete task');
    }
  };

  const handleEditTask = () => {
    // TODO: Navigate to edit task screen
    Alert.alert('Edit Task', 'Edit functionality coming soon!');
  };

  const handleDeleteTask = () => {
    Alert.alert(
      'Delete Task',
      'Are you sure you want to delete this task?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await taskService.deleteTask(taskId);
              if (result.success) {
                navigation.goBack();
              } else {
                Alert.alert('Error', result.error);
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete task');
            }
          }
        }
      ]
    );
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High': return colors.error;
      case 'Medium': return colors.warning;
      case 'Low': return colors.success;
      default: return colors.onSurfaceVariant;
    }
  };

  const formatDateTime = (date, time) => {
    if (!date) return 'Not set';
    
    let formatted = format(new Date(date), 'MMM d, yyyy');
    if (time) {
      formatted += ` at ${format(new Date(`2000-01-01T${time}`), 'h:mm a')}`;
    }
    return formatted;
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Icon name="assignment" size={64} color={colors.onSurfaceVariant} />
          <Text style={styles.loadingText}>Loading task details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!task) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Icon name="error" size={64} color={colors.error} />
          <Text style={styles.loadingText}>Task not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{task.title}</Text>
          {task.description && (
            <Text style={styles.description}>{task.description}</Text>
          )}
        </View>

        {/* Task Details */}
        <View style={styles.metaContainer}>
          <View style={styles.metaRow}>
            <Icon name="assignment" size={20} color={colors.onSurfaceVariant} style={styles.metaIcon} />
            <Text style={styles.metaLabel}>Type</Text>
            <Text style={styles.metaValue}>
              {task.type === 'one-time' ? 'One-time Task' : 
               task.type === 'habit' ? 'Daily Habit' : 'Scheduled Task'}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Icon name="flag" size={20} color={getPriorityColor(task.priority)} style={styles.metaIcon} />
            <Text style={styles.metaLabel}>Priority</Text>
            <Text style={styles.metaValue}>{task.priority}</Text>
          </View>

          {task.category && (
            <View style={styles.metaRow}>
              <Icon name="folder" size={20} color={colors.onSurfaceVariant} style={styles.metaIcon} />
              <Text style={styles.metaLabel}>Category</Text>
              <Text style={styles.metaValue}>{task.category}</Text>
            </View>
          )}

          <View style={styles.metaRow}>
            <Icon name="schedule" size={20} color={colors.onSurfaceVariant} style={styles.metaIcon} />
            <Text style={styles.metaLabel}>Due Date</Text>
            <Text style={styles.metaValue}>
              {formatDateTime(task.due_date, task.due_time)}
            </Text>
          </View>

          {task.type === 'habit' && task.current_streak > 0 && (
            <View style={styles.metaRow}>
              <Icon name="local-fire-department" size={20} color={colors.warning} style={styles.metaIcon} />
              <Text style={styles.metaLabel}>Current Streak</Text>
              <Text style={styles.metaValue}>{task.current_streak} days</Text>
            </View>
          )}

          <View style={styles.metaRow}>
            <Icon name="info" size={20} color={colors.onSurfaceVariant} style={styles.metaIcon} />
            <Text style={styles.metaLabel}>Created</Text>
            <Text style={styles.metaValue}>
              {format(new Date(task.created_at), 'MMM d, yyyy')}
            </Text>
          </View>
        </View>

        {/* Subtasks */}
        {task.subtasks && task.subtasks.length > 0 && (
          <View style={styles.metaContainer}>
            <Text style={[styles.title, { fontSize: 18, marginBottom: spacing.md }]}>
              Subtasks ({task.subtasks.filter(st => st.is_completed).length}/{task.subtasks.length})
            </Text>
            {task.subtasks.map((subtask, index) => (
              <View key={index} style={styles.metaRow}>
                <Icon 
                  name={subtask.is_completed ? "check-circle" : "radio-button-unchecked"} 
                  size={20} 
                  color={subtask.is_completed ? colors.success : colors.onSurfaceVariant} 
                  style={styles.metaIcon} 
                />
                <Text style={[
                  styles.metaValue, 
                  { flex: 1 },
                  subtask.is_completed && { textDecorationLine: 'line-through', opacity: 0.7 }
                ]}>
                  {subtask.title}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Tags */}
        {task.tags && task.tags.length > 0 && (
          <View style={styles.metaContainer}>
            <Text style={[styles.title, { fontSize: 18, marginBottom: spacing.md }]}>Tags</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {task.tags.map((tag, index) => (
                <View
                  key={index}
                  style={{
                    backgroundColor: colors.primary + '20',
                    borderRadius: 16,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.xs,
                    marginRight: spacing.sm,
                    marginBottom: spacing.sm,
                  }}
                >
                  <Text style={{ ...typography.caption, color: colors.primary }}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Action Buttons */}
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleCompleteTask}
        >
          <Text style={styles.actionButtonText}>Mark as Complete</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={handleEditTask}
        >
          <Text style={styles.secondaryButtonText}>Edit Task</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.secondaryButton, { borderColor: colors.error }]}
          onPress={handleDeleteTask}
        >
          <Text style={[styles.secondaryButtonText, { color: colors.error }]}>Delete Task</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

export default TaskDetailScreen;
