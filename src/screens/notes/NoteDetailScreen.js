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
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';
import notesService from '../../services/NotesService';
import { format } from 'date-fns';

const NoteDetailScreen = ({ navigation, route }) => {
  const { noteId, mode = 'view' } = route.params;
  
  const [note, setNote] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(mode === 'edit');
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'General',
    tags: [],
    mood: null,
    isPinned: false,
  });
  const [newTag, setNewTag] = useState('');
  const [errors, setErrors] = useState({});

  const { colors, typography, spacing, createStyles, getShadowStyle } = useTheme();

  const styles = createStyles(({ colors, typography, spacing }) => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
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
    scrollContainer: {
      padding: spacing.lg,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.lg,
    },
    headerTitle: {
      ...typography.h6,
      color: colors.onBackground,
      flex: 1,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    actionButton: {
      padding: spacing.sm,
      marginLeft: spacing.sm,
    },
    noteCard: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      ...getShadowStyle('small'),
    },
    noteTitle: {
      ...typography.h5,
      color: colors.onSurface,
      marginBottom: spacing.md,
    },
    noteContent: {
      ...typography.body1,
      color: colors.onSurface,
      lineHeight: 24,
      marginBottom: spacing.lg,
    },
    noteMeta: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    metaItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      marginRight: spacing.sm,
      marginBottom: spacing.sm,
    },
    metaIcon: {
      marginRight: spacing.xs,
    },
    metaText: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
    },
    moodEmoji: {
      fontSize: 16,
      marginRight: spacing.xs,
    },
    tagsContainer: {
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
    },
    tagText: {
      ...typography.caption,
      color: colors.primary,
    },
    pinnedIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.warning + '20',
      borderRadius: 12,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      marginBottom: spacing.md,
    },
    pinnedText: {
      ...typography.caption,
      color: colors.warning,
      marginLeft: spacing.xs,
    },
    // Edit mode styles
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
    tagChipEditable: {
      backgroundColor: colors.primary + '20',
      borderRadius: 16,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      marginRight: spacing.sm,
      marginBottom: spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
    },
    tagRemoveButton: {
      padding: 2,
      marginLeft: spacing.xs,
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
    buttonContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: spacing.xl,
      marginBottom: spacing.xl,
    },
    saveButton: {
      flex: 1,
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      marginRight: spacing.sm,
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
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      marginLeft: spacing.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelButtonText: {
      ...typography.button,
      color: colors.onSurface,
      fontSize: 16,
    },
    errorText: {
      ...typography.caption,
      color: colors.error,
      marginTop: spacing.xs,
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

  useEffect(() => {
    loadNote();
  }, [noteId]);

  const loadNote = async () => {
    try {
      setIsLoading(true);
      console.log('Loading note with ID:', noteId);
      
      const result = await notesService.getNoteById(noteId);
      
      if (result.success) {
        const noteData = result.note;
        console.log('Loaded note:', noteData);
        
        setNote(noteData);
        setFormData({
          title: noteData.title,
          content: noteData.content,
          category: noteData.category,
          tags: noteData.tags || [],
          mood: noteData.mood,
          isPinned: noteData.isPinned,
        });
      } else {
        console.error('Failed to load note:', result.error);
        Alert.alert('Error', result.error, [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      }
    } catch (error) {
      console.error('Error loading note:', error);
      Alert.alert('Error', 'Failed to load note details', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
    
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

    setIsSaving(true);
    
    try {
      console.log('Updating note:', formData);
      
      const result = await notesService.updateNote(noteId, {
        title: formData.title.trim(),
        content: formData.content.trim(),
        category: formData.category,
        tags: formData.tags,
        mood: formData.mood,
        isPinned: formData.isPinned,
      });
      
      if (result.success) {
        console.log('Note updated successfully:', result.note);
        setNote(result.note);
        setIsEditing(false);
        Alert.alert('Success', 'Note updated successfully!');
      } else {
        console.error('Failed to update note:', result.error);
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      console.error('Error updating note:', error);
      Alert.alert('Error', 'Failed to update note. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Note',
      'Are you sure you want to delete this note? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsSaving(true);
              const result = await notesService.deleteNote(noteId);
              
              if (result.success) {
                Alert.alert(
                  'Success',
                  'Note deleted successfully!',
                  [
                    {
                      text: 'OK',
                      onPress: () => navigation.goBack()
                    }
                  ]
                );
              } else {
                Alert.alert('Error', result.error);
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete note');
            } finally {
              setIsSaving(false);
            }
          }
        }
      ]
    );
  };

  const handleTogglePin = async () => {
    try {
      const result = await notesService.togglePin(noteId);
      if (result.success) {
        setNote(result.note);
        setFormData(prev => ({ ...prev, isPinned: result.note.isPinned }));
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update note');
    }
  };

  const formatDate = (dateString) => {
    try {
      return format(new Date(dateString), 'MMM d, yyyy \'at\' h:mm a');
    } catch (error) {
      return dateString;
    }
  };

  const getMoodEmoji = (mood) => {
    const moodObj = moods.find(m => m.value === mood);
    return moodObj ? moodObj.emoji : '';
  };

  const isFormValid = formData.title.trim() && formData.content.trim();

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading note...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!note) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Icon name="error" size={64} color={colors.error} />
          <Text style={styles.loadingText}>Note not found</Text>
        </View>
      </SafeAreaView>
    );
  }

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
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {isEditing ? 'Edit Note' : 'Note Details'}
            </Text>
            <View style={styles.headerActions}>
              {!isEditing && (
                <>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={handleTogglePin}
                  >
                    <Icon
                      name="push-pin"
                      size={20}
                      color={note.isPinned ? colors.warning : colors.onSurfaceVariant}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => setIsEditing(true)}
                  >
                    <Icon name="edit" size={20} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={handleDelete}
                  >
                    <Icon name="delete" size={20} color={colors.error} />
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>

          {isEditing ? (
            // Edit Mode
            <>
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
                  <View style={styles.tagsContainer}>
                    {formData.tags.map((tag, index) => (
                      <View key={index} style={styles.tagChipEditable}>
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

              {/* Action Buttons */}
              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[
                    styles.saveButton,
                    (!isFormValid || isSaving) && styles.saveButtonDisabled,
                  ]}
                  onPress={handleSave}
                  disabled={!isFormValid || isSaving}
                >
                  <Text style={styles.saveButtonText}>
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setIsEditing(false);
                    // Reset form data to original note data
                    setFormData({
                      title: note.title,
                      content: note.content,
                      category: note.category,
                      tags: note.tags || [],
                      mood: note.mood,
                      isPinned: note.isPinned,
                    });
                  }}
                  disabled={isSaving}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            // View Mode
            <View style={styles.noteCard}>
              {note.isPinned && (
                <View style={styles.pinnedIndicator}>
                  <Icon name="push-pin" size={16} color={colors.warning} />
                  <Text style={styles.pinnedText}>Pinned</Text>
                </View>
              )}

              <Text style={styles.noteTitle}>{note.title}</Text>
              
              <Text style={styles.noteContent}>{note.content}</Text>

              <View style={styles.noteMeta}>
                <View style={styles.metaItem}>
                  <Icon name="folder" size={14} color={colors.onSurfaceVariant} style={styles.metaIcon} />
                  <Text style={styles.metaText}>{note.category}</Text>
                </View>

                {note.mood && (
                  <View style={styles.metaItem}>
                    <Text style={styles.moodEmoji}>{getMoodEmoji(note.mood)}</Text>
                    <Text style={styles.metaText}>{note.mood}</Text>
                  </View>
                )}

                <View style={styles.metaItem}>
                  <Icon name="access-time" size={14} color={colors.onSurfaceVariant} style={styles.metaIcon} />
                  <Text style={styles.metaText}>Updated {formatDate(note.updatedAt)}</Text>
                </View>
              </View>

              {note.tags && note.tags.length > 0 && (
                <View style={styles.tagsContainer}>
                  {note.tags.map((tag, index) => (
                    <View key={index} style={styles.tagChip}>
                      <Text style={styles.tagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default NoteDetailScreen;
