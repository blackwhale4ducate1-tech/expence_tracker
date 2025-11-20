import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  FlatList,
  Dimensions,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../../theme/theme';
import taskService from '../../services/TaskService';
import { scheduleNotification, cancelNotification } from '../../services/NotificationService';
import CustomModal from '../../components/CustomModal';

const { width } = Dimensions.get('window');

const AddEditTaskScreen = ({ navigation, route }) => {
  const { task } = route.params || {};
  const isEditing = !!task;
  
  const [formData, setFormData] = useState({
    title: task?.title || '',
    description: task?.description || '',
    category: task?.category || 'General',
    priority: task?.priority || 'Medium',
    due_date: task?.due_date || '',
    reminder_enabled: task?.reminder_enabled || false,
    reminder_time: task?.reminder_time || new Date(),
    reminder_date: task?.reminder_date || new Date().toISOString().split('T')[0],
    repeat_type: task?.repeat_type || 'none', // 'none', 'daily', 'weekly', 'monthly'
  });
  
  const [loading, setLoading] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showPriorityModal, setShowPriorityModal] = useState(false);
  const [showDateModal, setShowDateModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showReminderDatePicker, setShowReminderDatePicker] = useState(false);
  const [showRepeatModal, setShowRepeatModal] = useState(false);
  const [modalConfig, setModalConfig] = useState({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  
  const { user, refreshDashboard, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  const categories = [
    'General', 'Work', 'Personal', 'Health', 'Fitness', 'Learning',
    'Finance', 'Family', 'Social', 'Hobbies', 'Travel', 'Home'
  ];
  
  const priorities = [
    { name: 'Low', color: colors.success, icon: 'keyboard-arrow-down' },
    { name: 'Medium', color: colors.info, icon: 'remove' },
    { name: 'High', color: colors.warning, icon: 'keyboard-arrow-up' },
    { name: 'Urgent', color: colors.error, icon: 'priority-high' },
  ];

  const repeatOptions = [
    { name: 'None', value: 'none', icon: 'block' },
    { name: 'Daily', value: 'daily', icon: 'today' },
    { name: 'Weekly', value: 'weekly', icon: 'date-range' },
    { name: 'Monthly', value: 'monthly', icon: 'calendar-month' },
  ];

  const calculatePriorityFromDueDate = (dueDate) => {
    if (!dueDate) return formData.priority || 'Medium';
    
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 0) return 'Urgent'; // Overdue or due today
    if (diffDays <= 1) return 'High';   // Due tomorrow
    if (diffDays <= 3) return 'Medium'; // Due in 2-3 days
    return 'Low'; // Due later
  };

  const showModal = (type, title, message, onConfirm = null, showCancel = false) => {
    setModalConfig({ visible: true, type, title, message, onConfirm, showCancel });
  };

  const hideModal = () => {
    setModalConfig({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  };

  const handleSave = async () => {
    if (!formData.title.trim()) {
      showModal('error', 'Error', 'Please enter a task title');
      return;
    }

    try {
      setLoading(true);
      
      // Auto-calculate priority based on due date if due date is set
      const finalData = {
        ...formData,
        priority: formData.due_date ? calculatePriorityFromDueDate(formData.due_date) : formData.priority
      };
      
      let taskId;
      if (isEditing) {
        const result = await taskService.updateTask(task.id, finalData);
        if (!result.success) {
          Alert.alert('Error', result.error || 'Failed to update task');
          return;
        }
        taskId = task.id;
      } else {
        const result = await taskService.createTask(user.id, finalData);
        if (!result.success) {
          Alert.alert('Error', result.error || 'Failed to create task');
          return;
        }
        taskId = result.task?.id;
      }
      
      // Handle notification scheduling
      if (formData.reminder_enabled && taskId) {
        try {
          // Cancel existing notification if editing
          if (isEditing && task.notification_id) {
            await cancelNotification(task.notification_id);
          }
          
          // Schedule new notification
          const reminderDateTime = new Date(`${formData.reminder_date}T${formData.reminder_time.toTimeString().split(' ')[0]}`);
          const notificationId = await scheduleNotification({
            title: 'Task Reminder',
            body: `Don't forget: ${formData.title}`,
            date: reminderDateTime,
            repeatType: formData.repeat_type,
            taskId: taskId
          });
          
          // Update task with notification ID
          await taskService.updateTask(taskId, { notification_id: notificationId });
        } catch (notificationError) {
          console.error('Error scheduling notification:', notificationError);
          showModal('warning', 'Warning', 'Task saved but reminder notification could not be set');
        }
      } else if (isEditing && task.notification_id) {
        // Cancel notification if reminder is disabled
        await cancelNotification(task.notification_id);
        await taskService.updateTask(taskId, { notification_id: null });
      }
      
      await refreshDashboard();
      setShowSuccessModal(true);
      
      setTimeout(() => {
        setShowSuccessModal(false);
        navigation.goBack();
      }, 1500);
      
    } catch (error) {
      console.error('Error saving task:', error);
      showModal('error', 'Error', 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No due date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatTime = (time) => {
    return time.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const onTimeChange = (event, selectedTime) => {
    setShowTimePicker(false);
    if (selectedTime) {
      setFormData({ ...formData, reminder_time: selectedTime });
    }
  };

  const onReminderDateChange = (event, selectedDate) => {
    setShowReminderDatePicker(false);
    if (selectedDate) {
      setFormData({ ...formData, reminder_date: selectedDate.toISOString().split('T')[0] });
    }
  };

  const getPriorityColor = (priority) => {
    const priorityObj = priorities.find(p => p.name === priority);
    return priorityObj ? priorityObj.color : colors.primary;
  };

  const CategoryModal = () => (
    <Modal
      visible={showCategoryModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowCategoryModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
              Select Category
            </Text>
            <TouchableOpacity
              onPress={() => setShowCategoryModal(false)}
              style={styles.closeButton}
            >
              <Icon name="close" size={24} color={colors.onSurface} />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={categories}
            keyExtractor={(item) => item}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.modalItem,
                  formData.category === item && { backgroundColor: colors.primaryContainer }
                ]}
                onPress={() => {
                  setFormData({ ...formData, category: item });
                  setShowCategoryModal(false);
                }}
              >
                <Text style={[
                  styles.modalItemText,
                  { 
                    color: formData.category === item 
                      ? colors.onPrimaryContainer 
                      : colors.onSurface 
                  }
                ]}>
                  {item}
                </Text>
                {formData.category === item && (
                  <Icon name="check" size={20} color={colors.onPrimaryContainer} />
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );

  const PriorityModal = () => (
    <Modal
      visible={showPriorityModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowPriorityModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
              Select Priority
            </Text>
            <TouchableOpacity
              onPress={() => setShowPriorityModal(false)}
              style={styles.closeButton}
            >
              <Icon name="close" size={24} color={colors.onSurface} />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={priorities}
            keyExtractor={(item) => item.name}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.modalItem,
                  formData.priority === item.name && { backgroundColor: colors.primaryContainer }
                ]}
                onPress={() => {
                  setFormData({ ...formData, priority: item.name });
                  setShowPriorityModal(false);
                }}
              >
                <View style={styles.priorityItem}>
                  <Icon name={item.icon} size={20} color={item.color} />
                  <Text style={[
                    styles.modalItemText,
                    { 
                      color: formData.priority === item.name 
                        ? colors.onPrimaryContainer 
                        : colors.onSurface,
                      marginLeft: spacing.sm
                    }
                  ]}>
                    {item.name}
                  </Text>
                </View>
                {formData.priority === item.name && (
                  <Icon name="check" size={20} color={colors.onPrimaryContainer} />
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );

  const DateModal = () => {
    const getDateOptions = () => {
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      const dayAfter = new Date(today);
      dayAfter.setDate(today.getDate() + 2);
      const nextWeek = new Date(today);
      nextWeek.setDate(today.getDate() + 7);
      
      return [
        { label: 'Today', date: today.toISOString().split('T')[0], priority: 'Urgent' },
        { label: 'Tomorrow', date: tomorrow.toISOString().split('T')[0], priority: 'High' },
        { label: 'Day After Tomorrow', date: dayAfter.toISOString().split('T')[0], priority: 'Medium' },
        { label: 'Next Week', date: nextWeek.toISOString().split('T')[0], priority: 'Low' },
      ];
    };

    return (
      <Modal
        visible={showDateModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
                Select Due Date
              </Text>
              <TouchableOpacity
                onPress={() => setShowDateModal(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={24} color={colors.onSurface} />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={getDateOptions()}
              keyExtractor={(item) => item.date}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    formData.due_date === item.date && { backgroundColor: colors.primaryContainer }
                  ]}
                  onPress={() => {
                    setFormData({ 
                      ...formData, 
                      due_date: item.date,
                      priority: item.priority // Auto-set priority based on due date
                    });
                    setShowDateModal(false);
                  }}
                >
                  <View>
                    <Text style={[
                      styles.modalItemText,
                      { 
                        color: formData.due_date === item.date 
                          ? colors.onPrimaryContainer 
                          : colors.onSurface 
                      }
                    ]}>
                      {item.label}
                    </Text>
                    <Text style={[
                      styles.dateSubtext,
                      { 
                        color: formData.due_date === item.date 
                          ? colors.onPrimaryContainer 
                          : colors.onSurfaceVariant 
                      }
                    ]}>
                      {new Date(item.date).toLocaleDateString('en-IN', {
                        weekday: 'long',
                        day: '2-digit',
                        month: 'short'
                      })} • Priority: {item.priority}
                    </Text>
                  </View>
                  {formData.due_date === item.date && (
                    <Icon name="check" size={20} color={colors.onPrimaryContainer} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    );
  };

  const RepeatModal = () => (
    <Modal
      visible={showRepeatModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowRepeatModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
              Repeat Frequency
            </Text>
            <TouchableOpacity
              onPress={() => setShowRepeatModal(false)}
              style={styles.closeButton}
            >
              <Icon name="close" size={24} color={colors.onSurface} />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={repeatOptions}
            keyExtractor={(item) => item.value}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.modalItem,
                  formData.repeat_type === item.value && { backgroundColor: colors.primaryContainer }
                ]}
                onPress={() => {
                  setFormData({ ...formData, repeat_type: item.value });
                  setShowRepeatModal(false);
                }}
              >
                <View style={styles.priorityItem}>
                  <Icon name={item.icon} size={20} color={colors.primary} />
                  <Text style={[
                    styles.modalItemText,
                    { 
                      color: formData.repeat_type === item.value 
                        ? colors.onPrimaryContainer 
                        : colors.onSurface,
                      marginLeft: spacing.sm
                    }
                  ]}>
                    {item.name}
                  </Text>
                </View>
                {formData.repeat_type === item.value && (
                  <Icon name="check" size={20} color={colors.onPrimaryContainer} />
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );

  const SuccessModal = () => (
    <Modal
      visible={showSuccessModal}
      transparent
      animationType="fade"
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.successModal, { backgroundColor: colors.surface }]}>
          <Icon name="check-circle" size={48} color={colors.success} />
          <Text style={[styles.successText, { color: colors.onSurface }]}>
            Task {isEditing ? 'Updated' : 'Created'} Successfully!
          </Text>
        </View>
      </View>
    </Modal>
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      backgroundColor: colors.surface,
      ...elevation.level1,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    backButton: {
      marginRight: spacing.md,
    },
    headerTitle: {
      ...typography.titleLarge,
      color: colors.onSurface,
      fontWeight: '600',
    },
    saveButton: {
      backgroundColor: colors.primary,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      borderRadius: 20,
    },
    saveButtonDisabled: {
      backgroundColor: colors.outline,
    },
    saveButtonText: {
      ...typography.labelMedium,
      color: colors.onPrimary,
      fontWeight: '600',
    },
    content: {
      flex: 1,
      padding: spacing.lg,
    },
    section: {
      marginBottom: spacing.xl,
    },
    sectionTitle: {
      ...typography.titleMedium,
      color: colors.onSurface,
      fontWeight: '600',
      marginBottom: spacing.md,
    },
    inputContainer: {
      marginBottom: spacing.lg,
    },
    inputLabel: {
      ...typography.labelLarge,
      color: colors.onSurface,
      marginBottom: spacing.sm,
    },
    textInput: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      padding: spacing.md,
      ...typography.bodyLarge,
      color: colors.onSurface,
      borderWidth: 1,
      borderColor: colors.outline,
    },
    textInputFocused: {
      borderColor: colors.primary,
    },
    textArea: {
      minHeight: 100,
      textAlignVertical: 'top',
    },
    selectorButton: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: colors.outline,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    selectorText: {
      ...typography.bodyLarge,
      color: colors.onSurface,
    },
    prioritySelector: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    priorityDot: {
      width: 12,
      height: 12,
      borderRadius: 6,
      marginRight: spacing.sm,
    },
    dateContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    clearDateButton: {
      padding: spacing.xs,
    },
    previewSection: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: spacing.lg,
      ...elevation.level1,
    },
    previewTitle: {
      ...typography.titleMedium,
      color: colors.onSurface,
      fontWeight: '600',
      marginBottom: spacing.sm,
    },
    previewTask: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    previewCheckbox: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.outline,
      marginRight: spacing.md,
      marginTop: 2,
    },
    previewContent: {
      flex: 1,
    },
    previewTaskTitle: {
      ...typography.titleMedium,
      color: colors.onSurface,
      fontWeight: '600',
      marginBottom: 4,
    },
    previewTaskDescription: {
      ...typography.bodyMedium,
      color: colors.onSurfaceVariant,
      marginBottom: spacing.sm,
    },
    previewMeta: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    previewBadge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: 12,
    },
    previewBadgeText: {
      ...typography.labelSmall,
      fontWeight: '600',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      width: width - 32,
      maxHeight: '70%',
      borderRadius: 16,
      ...elevation.level3,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: colors.outline,
    },
    modalTitle: {
      ...typography.titleLarge,
      fontWeight: '600',
    },
    closeButton: {
      padding: spacing.xs,
    },
    modalItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: spacing.md,
      marginHorizontal: spacing.sm,
      borderRadius: 8,
    },
    modalItemText: {
      ...typography.bodyLarge,
    },
    dateSubtext: {
      ...typography.bodySmall,
      marginTop: 4,
    },
    priorityItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    successModal: {
      padding: spacing.xl,
      borderRadius: 16,
      alignItems: 'center',
      ...elevation.level3,
    },
    successText: {
      ...typography.titleMedium,
      fontWeight: '600',
      marginTop: spacing.md,
    },
    switchContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    switchLabel: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color={colors.onSurface} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isEditing ? 'Edit Task' : 'Add Task'}
          </Text>
        </View>
        
        <TouchableOpacity
          style={[
            styles.saveButton,
            (!formData.title.trim() || loading) && styles.saveButtonDisabled
          ]}
          onPress={handleSave}
          disabled={!formData.title.trim() || loading}
        >
          <Text style={styles.saveButtonText}>
            {loading ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Basic Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Task Details</Text>
          
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Title *</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter task title..."
              placeholderTextColor={colors.onSurfaceVariant}
              value={formData.title}
              onChangeText={(text) => setFormData({ ...formData, title: text })}
              maxLength={100}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              placeholder="Add task description..."
              placeholderTextColor={colors.onSurfaceVariant}
              value={formData.description}
              onChangeText={(text) => setFormData({ ...formData, description: text })}
              multiline
              numberOfLines={4}
              maxLength={500}
            />
          </View>
        </View>

        {/* Category & Priority */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Organization</Text>
          
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Category</Text>
            <TouchableOpacity
              style={styles.selectorButton}
              onPress={() => setShowCategoryModal(true)}
            >
              <Text style={styles.selectorText}>{formData.category}</Text>
              <Icon name="keyboard-arrow-down" size={24} color={colors.onSurface} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Priority</Text>
            <TouchableOpacity
              style={styles.selectorButton}
              onPress={() => setShowPriorityModal(true)}
            >
              <View style={styles.prioritySelector}>
                <View style={[
                  styles.priorityDot,
                  { backgroundColor: getPriorityColor(formData.priority) }
                ]} />
                <Text style={styles.selectorText}>{formData.priority}</Text>
              </View>
              <Icon name="keyboard-arrow-down" size={24} color={colors.onSurface} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Due Date */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Due Date</Text>
          
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Due Date (Optional)</Text>
            <View style={styles.dateContainer}>
              <TouchableOpacity
                style={[styles.selectorButton, { flex: 1 }]}
                onPress={() => setShowDateModal(true)}
              >
                <Text style={styles.selectorText}>
                  {formatDate(formData.due_date)}
                </Text>
                <Icon name="calendar-today" size={24} color={colors.onSurface} />
              </TouchableOpacity>
              
              {formData.due_date && (
                <TouchableOpacity
                  style={styles.clearDateButton}
                  onPress={() => setFormData({ ...formData, due_date: '' })}
                >
                  <Icon name="clear" size={20} color={colors.error} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        {/* Reminder Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reminder & Notifications</Text>
          
          <View style={styles.inputContainer}>
            <View style={styles.switchContainer}>
              <View style={styles.switchLabel}>
                <Icon name="notifications" size={24} color={colors.primary} />
                <Text style={[styles.inputLabel, { marginLeft: spacing.sm, marginBottom: 0 }]}>Enable Reminder</Text>
              </View>
              <Switch
                value={formData.reminder_enabled}
                onValueChange={(value) => setFormData({ ...formData, reminder_enabled: value })}
                trackColor={{ false: colors.outline, true: colors.primaryContainer }}
                thumbColor={formData.reminder_enabled ? colors.primary : colors.onSurfaceVariant}
              />
            </View>
          </View>

          {formData.reminder_enabled && (
            <>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Reminder Date</Text>
                <TouchableOpacity
                  style={styles.selectorButton}
                  onPress={() => setShowReminderDatePicker(true)}
                >
                  <Text style={styles.selectorText}>
                    {new Date(formData.reminder_date).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </Text>
                  <Icon name="calendar-today" size={24} color={colors.onSurface} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Reminder Time</Text>
                <TouchableOpacity
                  style={styles.selectorButton}
                  onPress={() => setShowTimePicker(true)}
                >
                  <Text style={styles.selectorText}>
                    {formatTime(formData.reminder_time)}
                  </Text>
                  <Icon name="access-time" size={24} color={colors.onSurface} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Repeat</Text>
                <TouchableOpacity
                  style={styles.selectorButton}
                  onPress={() => setShowRepeatModal(true)}
                >
                  <View style={styles.prioritySelector}>
                    <Icon 
                      name={repeatOptions.find(r => r.value === formData.repeat_type)?.icon || 'block'} 
                      size={20} 
                      color={colors.primary} 
                    />
                    <Text style={[styles.selectorText, { marginLeft: spacing.sm }]}>
                      {repeatOptions.find(r => r.value === formData.repeat_type)?.name || 'None'}
                    </Text>
                  </View>
                  <Icon name="keyboard-arrow-down" size={24} color={colors.onSurface} />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Preview */}
        {formData.title.trim() && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Preview</Text>
            <View style={styles.previewSection}>
              <Text style={styles.previewTitle}>How it will look:</Text>
              
              <View style={styles.previewTask}>
                <View style={[
                  styles.previewCheckbox,
                  { borderColor: getPriorityColor(formData.priority) }
                ]} />
                
                <View style={styles.previewContent}>
                  <Text style={styles.previewTaskTitle}>
                    {formData.title}
                  </Text>
                  
                  {formData.description && (
                    <Text style={styles.previewTaskDescription}>
                      {formData.description}
                    </Text>
                  )}
                  
                  <View style={styles.previewMeta}>
                    <View style={[
                      styles.previewBadge,
                      { backgroundColor: getPriorityColor(formData.priority) + '20' }
                    ]}>
                      <Text style={[
                        styles.previewBadgeText,
                        { color: getPriorityColor(formData.priority) }
                      ]}>
                        {formData.priority}
                      </Text>
                    </View>
                    
                    <View style={[
                      styles.previewBadge,
                      { backgroundColor: colors.primaryContainer }
                    ]}>
                      <Text style={[
                        styles.previewBadgeText,
                        { color: colors.onPrimaryContainer }
                      ]}>
                        {formData.category}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <CategoryModal />
      <PriorityModal />
      <DateModal />
      <RepeatModal />
      <SuccessModal />
      
      {/* Time Picker */}
      {showTimePicker && (
        <DateTimePicker
          value={formData.reminder_time}
          mode="time"
          display="default"
          onChange={onTimeChange}
        />
      )}
      
      {/* Reminder Date Picker */}
      {showReminderDatePicker && (
        <DateTimePicker
          value={new Date(formData.reminder_date)}
          mode="date"
          display="default"
          onChange={onReminderDateChange}
          minimumDate={new Date()}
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

export default AddEditTaskScreen;
