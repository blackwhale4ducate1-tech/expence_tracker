import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DatePicker from 'react-native-date-picker';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import taskService from '../../services/TaskService';
import { format } from 'date-fns';

const AddTaskScreen = ({ navigation, route }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: route?.params?.type || 'one-time',
    priority: 'Medium',
    category: '',
    color: '#6200EE',
    icon: '',
    due_date: format(new Date(), 'yyyy-MM-dd'),
    due_time: null,
    start_date: null,
    end_date: null,
    is_recurring: 0,
    recurrence_pattern: null,
    recurrence_days: null,
    recurrence_interval: 1,
    reminder_enabled: 0,
    reminder_time: null,
    reminder_before_minutes: 30,
    target_streak: null,
  });
  
  const [subtasks, setSubtasks] = useState([]);
  const [tags, setTags] = useState([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [newTag, setNewTag] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState('due_date');
  const [isLoading, setIsLoading] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    basic: true,
    schedule: false,
    recurrence: false,
    reminders: false,
    subtasks: false,
    advanced: false,
  });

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
    section: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      marginBottom: spacing.md,
      overflow: 'hidden',
      ...getShadowStyle('small'),
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: spacing.lg,
      backgroundColor: colors.surfaceVariant,
    },
    sectionTitle: {
      ...typography.subtitle1,
      color: colors.onSurface,
    },
    sectionContent: {
      padding: spacing.lg,
    },
    inputContainer: {
      marginBottom: spacing.lg,
    },
    inputLabel: {
      ...typography.inputLabel,
      color: colors.onSurface,
      marginBottom: spacing.sm,
    },
    inputLabelRequired: {
      color: colors.error,
    },
    textInput: {
      ...typography.input,
      backgroundColor: colors.inputBackground,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      color: colors.onBackground,
      minHeight: 48,
    },
    textInputFocused: {
      borderColor: colors.inputFocused,
    },
    textInputMultiline: {
      minHeight: 80,
      textAlignVertical: 'top',
    },
    typeSelector: {
      flexDirection: 'row',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      padding: spacing.xs,
    },
    typeOption: {
      flex: 1,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: 6,
      alignItems: 'center',
    },
    typeOptionActive: {
      backgroundColor: colors.primary,
    },
    typeOptionText: {
      ...typography.button,
      color: colors.onSurfaceVariant,
      fontSize: 12,
    },
    typeOptionTextActive: {
      color: colors.onPrimary,
    },
    prioritySelector: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    priorityOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: colors.border,
      marginHorizontal: spacing.xs,
    },
    priorityOptionActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primary + '20',
    },
    priorityIcon: {
      marginRight: spacing.sm,
    },
    priorityText: {
      ...typography.button,
      color: colors.onSurface,
      fontSize: 12,
    },
    dateTimeContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    dateTimeButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.inputBackground,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      marginHorizontal: spacing.xs,
      minHeight: 48,
    },
    dateTimeButtonActive: {
      borderColor: colors.primary,
    },
    dateTimeIcon: {
      marginRight: spacing.sm,
    },
    dateTimeText: {
      ...typography.input,
      color: colors.onBackground,
      flex: 1,
    },
    dateTimePlaceholder: {
      color: colors.placeholder,
    },
    switchContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: spacing.md,
    },
    switchLabel: {
      ...typography.body1,
      color: colors.onSurface,
      flex: 1,
    },
    switch: {
      width: 50,
      height: 30,
      borderRadius: 15,
      backgroundColor: colors.surfaceVariant,
      justifyContent: 'center',
      paddingHorizontal: 2,
    },
    switchActive: {
      backgroundColor: colors.primary,
    },
    switchThumb: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.onPrimary,
      ...getShadowStyle('small'),
    },
    switchThumbActive: {
      alignSelf: 'flex-end',
    },
    subtaskContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.sm,
    },
    subtaskInput: {
      flex: 1,
      ...typography.input,
      backgroundColor: colors.inputBackground,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      color: colors.onBackground,
      marginRight: spacing.sm,
    },
    subtaskAddButton: {
      backgroundColor: colors.primary,
      borderRadius: 8,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
    },
    subtaskAddButtonText: {
      ...typography.button,
      color: colors.onPrimary,
      fontSize: 12,
    },
    subtaskItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      marginBottom: spacing.sm,
    },
    subtaskText: {
      ...typography.body2,
      color: colors.onSurface,
      flex: 1,
    },
    subtaskRemoveButton: {
      padding: spacing.xs,
    },
    tagContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginBottom: spacing.md,
    },
    tagChip: {
      backgroundColor: colors.primary + '20',
      borderRadius: 16,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      marginRight: spacing.sm,
      marginBottom: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
    },
    tagText: {
      ...typography.caption,
      color: colors.primary,
      marginRight: spacing.xs,
    },
    tagRemoveButton: {
      padding: 2,
    },
    tagInput: {
      flex: 1,
      ...typography.input,
      backgroundColor: colors.inputBackground,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      color: colors.onBackground,
      marginRight: spacing.sm,
    },
    colorPicker: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
    },
    colorOption: {
      width: 40,
      height: 40,
      borderRadius: 20,
      marginBottom: spacing.sm,
      borderWidth: 3,
      borderColor: 'transparent',
    },
    colorOptionActive: {
      borderColor: colors.onSurface,
    },
    saveButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      marginTop: spacing.xl,
      marginBottom: spacing.xl,
      ...getShadowStyle('small'),
    },
    saveButtonDisabled: {
      backgroundColor: colors.disabled,
    },
    saveButtonText: {
      ...typography.button,
      color: colors.onPrimary,
    },
    errorText: {
      ...typography.caption,
      color: colors.error,
      marginTop: spacing.xs,
    },
  }));

  const taskTypes = [
    { value: 'one-time', label: 'Task', icon: 'assignment' },
    { value: 'habit', label: 'Habit', icon: 'repeat' },
    { value: 'scheduled', label: 'Scheduled', icon: 'schedule' },
  ];

  const priorities = [
    { value: 'Low', label: 'Low', color: colors.success, icon: 'keyboard-arrow-down' },
    { value: 'Medium', label: 'Medium', color: colors.warning, icon: 'remove' },
    { value: 'High', label: 'High', color: colors.error, icon: 'keyboard-arrow-up' },
  ];

  const colorOptions = [
    '#6200EE', '#03DAC6', '#FF6B6B', '#4ECDC4', '#45B7D1',
    '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  ];

  const categories = [
    'Work', 'Personal', 'Health & Fitness', 'Learning', 'Errands', 'Other'
  ];

  useEffect(() => {
    // Set default values based on task type
    if (formData.type === 'habit') {
      setFormData(prev => ({
        ...prev,
        due_date: null,
        is_recurring: 1,
        recurrence_pattern: 'daily',
      }));
    } else if (formData.type === 'one-time') {
      setFormData(prev => ({
        ...prev,
        is_recurring: 0,
        recurrence_pattern: null,
      }));
    }
  }, [formData.type]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleAddSubtask = () => {
    if (newSubtask.trim()) {
      setSubtasks(prev => [...prev, { title: newSubtask.trim() }]);
      setNewSubtask('');
    }
  };

  const handleRemoveSubtask = (index) => {
    setSubtasks(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags(prev => [...prev, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tag) => {
    setTags(prev => prev.filter(t => t !== tag));
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleDateTimeSelect = (date) => {
    if (datePickerMode === 'due_date') {
      handleInputChange('due_date', format(date, 'yyyy-MM-dd'));
    } else if (datePickerMode === 'due_time') {
      handleInputChange('due_time', format(date, 'HH:mm'));
    } else if (datePickerMode === 'start_date') {
      handleInputChange('start_date', format(date, 'yyyy-MM-dd'));
    } else if (datePickerMode === 'end_date') {
      handleInputChange('end_date', format(date, 'yyyy-MM-dd'));
    }
    setShowDatePicker(false);
    setShowTimePicker(false);
  };

  const validateForm = () => {
    const errors = [];
    
    if (!formData.title.trim()) {
      errors.push('Title is required');
    }
    
    if (formData.type === 'one-time' && !formData.due_date) {
      errors.push('Due date is required for one-time tasks');
    }
    
    return errors;
  };

  const handleSave = async () => {
    const errors = validateForm();
    if (errors.length > 0) {
      Alert.alert('Validation Error', errors.join('\n'));
      return;
    }

    setIsLoading(true);
    
    try {
      const taskData = {
        ...formData,
        subtasks,
        tags,
      };
      
      const result = await taskService.createTask(user.id, taskData);
      
      if (result.success) {
        Alert.alert('Success', 'Task created successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to create task');
    } finally {
      setIsLoading(false);
    }
  };

  const renderSection = (key, title, content) => {
    const isExpanded = expandedSections[key];
    
    return (
      <View style={styles.section}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection(key)}
        >
          <Text style={styles.sectionTitle}>{title}</Text>
          <Icon
            name={isExpanded ? 'expand-less' : 'expand-more'}
            size={24}
            color={colors.onSurface}
          />
        </TouchableOpacity>
        {isExpanded && (
          <View style={styles.sectionContent}>
            {content}
          </View>
        )}
      </View>
    );
  };

  const renderBasicSection = () => (
    <>
      <View style={styles.inputContainer}>
        <Text style={[styles.inputLabel, styles.inputLabelRequired]}>
          Task Title *
        </Text>
        <TextInput
          style={styles.textInput}
          value={formData.title}
          onChangeText={(text) => handleInputChange('title', text)}
          placeholder="Enter task title..."
          placeholderTextColor={colors.placeholder}
          maxLength={200}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Task Type</Text>
        <View style={styles.typeSelector}>
          {taskTypes.map((type) => (
            <TouchableOpacity
              key={type.value}
              style={[
                styles.typeOption,
                formData.type === type.value && styles.typeOptionActive,
              ]}
              onPress={() => handleInputChange('type', type.value)}
            >
              <Icon
                name={type.icon}
                size={16}
                color={
                  formData.type === type.value
                    ? colors.onPrimary
                    : colors.onSurfaceVariant
                }
              />
              <Text
                style={[
                  styles.typeOptionText,
                  formData.type === type.value && styles.typeOptionTextActive,
                ]}
              >
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Description</Text>
        <TextInput
          style={[styles.textInput, styles.textInputMultiline]}
          value={formData.description}
          onChangeText={(text) => handleInputChange('description', text)}
          placeholder="Add details about this task..."
          placeholderTextColor={colors.placeholder}
          multiline
          maxLength={500}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Priority</Text>
        <View style={styles.prioritySelector}>
          {priorities.map((priority) => (
            <TouchableOpacity
              key={priority.value}
              style={[
                styles.priorityOption,
                formData.priority === priority.value && styles.priorityOptionActive,
              ]}
              onPress={() => handleInputChange('priority', priority.value)}
            >
              <Icon
                name={priority.icon}
                size={16}
                color={priority.color}
                style={styles.priorityIcon}
              />
              <Text style={styles.priorityText}>{priority.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Category</Text>
        <TextInput
          style={styles.textInput}
          value={formData.category}
          onChangeText={(text) => handleInputChange('category', text)}
          placeholder="Select or enter category..."
          placeholderTextColor={colors.placeholder}
        />
      </View>
    </>
  );

  const renderScheduleSection = () => (
    <>
      {formData.type !== 'habit' && (
        <View style={styles.inputContainer}>
          <Text style={[styles.inputLabel, formData.type === 'one-time' && styles.inputLabelRequired]}>
            Due Date {formData.type === 'one-time' && '*'}
          </Text>
          <View style={styles.dateTimeContainer}>
            <TouchableOpacity
              style={[
                styles.dateTimeButton,
                formData.due_date && styles.dateTimeButtonActive,
              ]}
              onPress={() => {
                setDatePickerMode('due_date');
                setShowDatePicker(true);
              }}
            >
              <Icon
                name="calendar-today"
                size={20}
                color={colors.onSurfaceVariant}
                style={styles.dateTimeIcon}
              />
              <Text
                style={[
                  styles.dateTimeText,
                  !formData.due_date && styles.dateTimePlaceholder,
                ]}
              >
                {formData.due_date
                  ? format(new Date(formData.due_date), 'MMM d, yyyy')
                  : 'Select date'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Time</Text>
        <TouchableOpacity
          style={[
            styles.dateTimeButton,
            formData.due_time && styles.dateTimeButtonActive,
          ]}
          onPress={() => {
            setDatePickerMode('due_time');
            setShowTimePicker(true);
          }}
        >
          <Icon
            name="schedule"
            size={20}
            color={colors.onSurfaceVariant}
            style={styles.dateTimeIcon}
          />
          <Text
            style={[
              styles.dateTimeText,
              !formData.due_time && styles.dateTimePlaceholder,
            ]}
          >
            {formData.due_time
              ? format(new Date(`2000-01-01T${formData.due_time}`), 'h:mm a')
              : 'Anytime'}
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderSubtasksSection = () => (
    <>
      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Add Subtask</Text>
        <View style={styles.subtaskContainer}>
          <TextInput
            style={styles.subtaskInput}
            value={newSubtask}
            onChangeText={setNewSubtask}
            placeholder="Enter subtask..."
            placeholderTextColor={colors.placeholder}
            onSubmitEditing={handleAddSubtask}
          />
          <TouchableOpacity
            style={styles.subtaskAddButton}
            onPress={handleAddSubtask}
          >
            <Text style={styles.subtaskAddButtonText}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      {subtasks.map((subtask, index) => (
        <View key={index} style={styles.subtaskItem}>
          <Text style={styles.subtaskText}>{subtask.title}</Text>
          <TouchableOpacity
            style={styles.subtaskRemoveButton}
            onPress={() => handleRemoveSubtask(index)}
          >
            <Icon name="close" size={16} color={colors.error} />
          </TouchableOpacity>
        </View>
      ))}
    </>
  );

  const isFormValid = formData.title.trim() && 
    (formData.type !== 'one-time' || formData.due_date);

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          {renderSection('basic', 'Basic Information', renderBasicSection())}
          {renderSection('schedule', 'Schedule & Timing', renderScheduleSection())}
          {renderSection('subtasks', 'Subtasks (Optional)', renderSubtasksSection())}

          <TouchableOpacity
            style={[
              styles.saveButton,
              (!isFormValid || isLoading) && styles.saveButtonDisabled,
            ]}
            onPress={handleSave}
            disabled={!isFormValid || isLoading}
          >
            <Text style={styles.saveButtonText}>
              {isLoading ? 'Creating Task...' : 'Create Task'}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Date Picker */}
        <DatePicker
          modal
          open={showDatePicker}
          date={new Date()}
          mode="date"
          onConfirm={handleDateTimeSelect}
          onCancel={() => setShowDatePicker(false)}
        />

        {/* Time Picker */}
        <DatePicker
          modal
          open={showTimePicker}
          date={new Date()}
          mode="time"
          onConfirm={handleDateTimeSelect}
          onCancel={() => setShowTimePicker(false)}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default AddTaskScreen;
