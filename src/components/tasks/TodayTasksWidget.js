import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import taskService from '../../services/TaskService';

const TodayTasksWidget = ({ navigation }) => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const { colors, typography, spacing } = useTheme();
  const { user } = useAuth();

  useEffect(() => {
    loadTodayTasks();
  }, []);

  const loadTodayTasks = async () => {
    try {
      if (!user) return;
      
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];
      const todayTasks = await taskService.getTasksByDate(user.id, today);
      setTasks(todayTasks.slice(0, 5)); // Show only first 5 tasks
    } catch (error) {
      console.error('Error loading today tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleTaskCompletion = async (task) => {
    try {
      if (task.is_completed) {
        // Mark as incomplete
        await taskService.markTaskIncomplete(task.id);
      } else {
        // Mark as complete
        await taskService.completeTask(task.id, {
          completion_date: new Date().toISOString().split('T')[0],
          completion_time: new Date().toTimeString().split(' ')[0],
          status: 'completed',
          completion_percentage: 100,
        });
      }
      
      // Reload tasks
      await loadTodayTasks();
    } catch (error) {
      Alert.alert('Error', 'Failed to update task status');
      console.error('Error toggling task:', error);
    }
  };

  const addQuickTask = () => {
    Alert.prompt(
      'Quick Task',
      'Enter task title:',
      async (title) => {
        if (title && title.trim()) {
          try {
            await taskService.createTask(user.id, {
              title: title.trim(),
              type: 'one-time',
              due_date: new Date().toISOString().split('T')[0],
              priority: 'Medium',
            });
            await loadTodayTasks();
          } catch (error) {
            Alert.alert('Error', 'Failed to create task');
          }
        }
      }
    );
  };

  const renderTask = ({ item }) => (
    <TouchableOpacity
      style={[styles.taskItem, { borderLeftColor: item.color || colors.primary }]}
      onPress={() => toggleTaskCompletion(item)}
    >
      <View style={styles.taskContent}>
        <Icon
          name={item.is_completed ? 'check-circle' : 'radio-button-unchecked'}
          size={24}
          color={item.is_completed ? colors.success : colors.outline}
        />
        <View style={styles.taskText}>
          <Text
            style={[
              styles.taskTitle,
              { color: colors.onSurface },
              item.is_completed && styles.completedTask,
            ]}
          >
            {item.title}
          </Text>
          {item.due_time && (
            <Text style={[styles.taskTime, { color: colors.onSurfaceVariant }]}>
              {item.due_time}
            </Text>
          )}
        </View>
        <View style={[styles.priorityDot, { backgroundColor: getPriorityColor(item.priority) }]} />
      </View>
    </TouchableOpacity>
  );

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High': return '#FF5252';
      case 'Medium': return '#FF9800';
      case 'Low': return '#4CAF50';
      default: return colors.outline;
    }
  };

  const styles = StyleSheet.create({
    container: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.md,
      marginVertical: spacing.sm,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    title: {
      fontSize: 18,
      fontWeight: 'bold',
      color: colors.onSurface,
    },
    addButton: {
      padding: spacing.xs,
    },
    taskItem: {
      borderLeftWidth: 4,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      marginBottom: spacing.sm,
      padding: spacing.sm,
    },
    taskContent: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    taskText: {
      flex: 1,
      marginLeft: spacing.sm,
    },
    taskTitle: {
      fontSize: 14,
      fontWeight: '500',
    },
    taskTime: {
      fontSize: 12,
      marginTop: 2,
    },
    completedTask: {
      textDecorationLine: 'line-through',
      opacity: 0.6,
    },
    priorityDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginLeft: spacing.sm,
    },
    emptyText: {
      textAlign: 'center',
      color: colors.onSurfaceVariant,
      fontStyle: 'italic',
      padding: spacing.lg,
    },
    viewAllButton: {
      marginTop: spacing.sm,
      padding: spacing.sm,
      backgroundColor: colors.primaryContainer,
      borderRadius: 8,
      alignItems: 'center',
    },
    viewAllText: {
      color: colors.onPrimaryContainer,
      fontWeight: '500',
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📋 Today's Tasks</Text>
        <TouchableOpacity style={styles.addButton} onPress={addQuickTask}>
          <Icon name="add" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <Text style={styles.emptyText}>Loading tasks...</Text>
      ) : tasks.length === 0 ? (
        <Text style={styles.emptyText}>No tasks for today. Tap + to add one!</Text>
      ) : (
        <>
          <FlatList
            data={tasks}
            renderItem={renderTask}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
          />
          <TouchableOpacity
            style={styles.viewAllButton}
            onPress={() => navigation.navigate('Tasks')}
          >
            <Text style={styles.viewAllText}>View All Tasks</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
};

export default TodayTasksWidget;
