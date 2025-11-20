import React, { useState } from 'react';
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
import { useTheme } from '../../context/ThemeContext';
import notesService from '../../services/NotesService';

const AddNoteScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'General',
    tags: [],
    mood: null,
    isPinned: false,
  });
  
  const [newTag, setNewTag] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const { colors, typography, spacing, createStyles, getShadowStyle } = useTheme();

  const styles = createStyles(({ colors, typography, spacing }) => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContainer: {
      padding: spacing.lg,
    },
    title: {
      ...typography.h5,
      color: colors.onBackground,
      marginBottom: spacing.xl,
      textAlign: 'center',
    },
    inputContainer: {
      marginBottom: spacing.lg,
    },
    inputLabel: {
      ...typography.inputLabel,
      color: colors.onBackground,
      marginBottom: spacing.sm,
    },
    inputLabelRequired: {
      color: colors.error,
    },
    textInput: {
      ...typography.input,
      backgroundColor: colors.inputBackground,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      color: colors.onBackground,
      fontSize: 16,
    },
    textInputError: {
      borderColor: colors.error,
    },
    textInputMultiline: {
      minHeight: 200,
      textAlignVertical: 'top',
    },
    categoryContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
    },
    categoryButton: {
      width: '48%',
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.lg,
      marginBottom: spacing.sm,
      ...getShadowStyle('small'),
    },
    categoryButtonActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primary + '20',
    },
    categoryIcon: {
      marginRight: spacing.sm,
    },
    categoryText: {
      ...typography.body2,
      color: colors.onSurface,
      flex: 1,
    },
    categoryTextActive: {
      color: colors.primary,
      fontWeight: 'bold',
    },
    moodContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
    },
    moodButton: {
      width: '18%',
      aspectRatio: 1,
      borderRadius: 25,
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.sm,
      ...getShadowStyle('small'),
    },
    moodButtonActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primary + '20',
    },
    moodEmoji: {
      fontSize: 20,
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
    tagInputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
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
    tagAddButton: {
      backgroundColor: colors.primary,
      borderRadius: 8,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
    },
    tagAddButtonText: {
      ...typography.button,
      color: colors.onPrimary,
      fontSize: 12,
    },
    switchContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      ...getShadowStyle('small'),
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
    errorText: {
      ...typography.caption,
      color: colors.error,
      marginTop: spacing.xs,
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
      fontSize: 16,
    },
    cancelButton: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      marginBottom: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelButtonText: {
      ...typography.button,
      color: colors.onSurface,
      fontSize: 16,
    },
  }));

  const categories = [
    { name: 'General', icon: 'note' },
    { name: 'Personal', icon: 'person' },
    { name: 'Work', icon: 'work' },
    { name: 'Ideas', icon: 'lightbulb' },
    { name: 'Travel', icon: 'flight' },
    { name: 'Learning', icon: 'school' },
    { name: 'Health', icon: 'favorite' },
    { name: 'Other', icon: 'category' },
  ];

  const moods = [
    { value: 'happy', emoji: '😊' },
    { value: 'sad', emoji: '😢' },
    { value: 'excited', emoji: '🤩' },
    { value: 'calm', emoji: '😌' },
    { value: 'angry', emoji: '😠' },
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null,
      }));
    }
  };

  const handleAddTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const handleRemoveTag = (tag) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    if (!formData.content.trim()) {
      newErrors.content = 'Content is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    
    try {
      console.log('Adding note:', formData);
      
      const result = await notesService.addNote({
        title: formData.title.trim(),
        content: formData.content.trim(),
        category: formData.category,
        tags: formData.tags,
        mood: formData.mood,
        isPinned: formData.isPinned,
      });
      
      if (result.success) {
        console.log('Note added successfully:', result.note);
        Alert.alert(
          'Success', 
          'Note added successfully!',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else {
        console.error('Failed to add note:', result.error);
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      console.error('Error adding note:', error);
      Alert.alert('Error', 'Failed to add note. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const isFormValid = formData.title.trim() && formData.content.trim();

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
          <Text style={styles.title}>Create New Note</Text>

          {/* Title Input */}
          <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, styles.inputLabelRequired]}>
              Title *
            </Text>
            <TextInput
              style={[
                styles.textInput,
                errors.title && styles.textInputError
              ]}
              value={formData.title}
              onChangeText={(text) => handleInputChange('title', text)}
              placeholder="Enter note title..."
              placeholderTextColor={colors.placeholder}
              maxLength={200}
            />
            {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
          </View>

          {/* Content Input */}
          <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, styles.inputLabelRequired]}>
              Content *
            </Text>
            <TextInput
              style={[
                styles.textInput,
                styles.textInputMultiline,
                errors.content && styles.textInputError
              ]}
              value={formData.content}
              onChangeText={(text) => handleInputChange('content', text)}
              placeholder="Write your note here..."
              placeholderTextColor={colors.placeholder}
              multiline
              maxLength={5000}
            />
            {errors.content && <Text style={styles.errorText}>{errors.content}</Text>}
          </View>

          {/* Category Selection */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Category</Text>
            <View style={styles.categoryContainer}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category.name}
                  style={[
                    styles.categoryButton,
                    formData.category === category.name && styles.categoryButtonActive,
                  ]}
                  onPress={() => handleInputChange('category', category.name)}
                >
                  <Icon
                    name={category.icon}
                    size={20}
                    color={
                      formData.category === category.name
                        ? colors.primary
                        : colors.onSurfaceVariant
                    }
                    style={styles.categoryIcon}
                  />
                  <Text
                    style={[
                      styles.categoryText,
                      formData.category === category.name && styles.categoryTextActive,
                    ]}
                  >
                    {category.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Mood Selection */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Mood (Optional)</Text>
            <View style={styles.moodContainer}>
              {moods.map((mood) => (
                <TouchableOpacity
                  key={mood.value}
                  style={[
                    styles.moodButton,
                    formData.mood === mood.value && styles.moodButtonActive,
                  ]}
                  onPress={() => handleInputChange('mood', 
                    formData.mood === mood.value ? null : mood.value
                  )}
                >
                  <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Tags */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Tags (Optional)</Text>
            
            {formData.tags.length > 0 && (
              <View style={styles.tagContainer}>
                {formData.tags.map((tag, index) => (
                  <View key={index} style={styles.tagChip}>
                    <Text style={styles.tagText}>{tag}</Text>
                    <TouchableOpacity
                      style={styles.tagRemoveButton}
                      onPress={() => handleRemoveTag(tag)}
                    >
                      <Icon name="close" size={14} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
            
            <View style={styles.tagInputContainer}>
              <TextInput
                style={styles.tagInput}
                value={newTag}
                onChangeText={setNewTag}
                placeholder="Add a tag..."
                placeholderTextColor={colors.placeholder}
                onSubmitEditing={handleAddTag}
              />
              <TouchableOpacity
                style={styles.tagAddButton}
                onPress={handleAddTag}
              >
                <Text style={styles.tagAddButtonText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Pin Note */}
          <View style={styles.inputContainer}>
            <TouchableOpacity
              style={styles.switchContainer}
              onPress={() => handleInputChange('isPinned', !formData.isPinned)}
            >
              <Text style={styles.switchLabel}>Pin this note</Text>
              <View style={[styles.switch, formData.isPinned && styles.switchActive]}>
                <View style={[
                  styles.switchThumb,
                  formData.isPinned && styles.switchThumbActive
                ]} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[
              styles.saveButton,
              (!isFormValid || isLoading) && styles.saveButtonDisabled,
            ]}
            onPress={handleSave}
            disabled={!isFormValid || isLoading}
          >
            <Text style={styles.saveButtonText}>
              {isLoading ? 'Saving...' : 'Save Note'}
            </Text>
          </TouchableOpacity>

          {/* Cancel Button */}
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
            disabled={isLoading}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default AddNoteScreen;
