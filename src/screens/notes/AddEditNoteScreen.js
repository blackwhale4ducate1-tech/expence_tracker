import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../../theme/theme';
import notesService from '../../services/NotesService';
import CustomModal from '../../components/CustomModal';

const AddEditNoteScreen = ({ navigation, route }) => {
  const { note } = route.params || {};
  const isEditing = !!note;
  
  const [formData, setFormData] = useState({
    title: note?.title || '',
    content: note?.content || '',
    mood: note?.mood || '😐',
    category: note?.category || 'Personal',
    date: note?.date || new Date().toISOString().split('T')[0],
  });
  
  const [loading, setLoading] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [modalConfig, setModalConfig] = useState({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  
  const { user, refreshDashboard, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  const moods = [
    { emoji: '😄', label: 'Excellent' },
    { emoji: '😊', label: 'Good' },
    { emoji: '😐', label: 'Neutral' },
    { emoji: '😔', label: 'Sad' },
    { emoji: '😢', label: 'Terrible' },
    { emoji: '😴', label: 'Tired' },
    { emoji: '😤', label: 'Frustrated' },
    { emoji: '🤔', label: 'Thoughtful' },
    { emoji: '😎', label: 'Cool' },
    { emoji: '🥳', label: 'Excited' },
  ];

  const categories = ['Personal', 'Work', 'Health', 'Travel', 'Goals', 'Gratitude', 'Ideas', 'Dreams', 'Other'];

  useEffect(() => {
    updateWordCount(formData.content);
  }, [formData.content]);

  const updateWordCount = (text) => {
    const words = text.trim().split(/\s+/).filter(word => word.length > 0);
    setWordCount(words.length);
  };

  const showModal = (type, title, message, onConfirm = null, showCancel = false) => {
    setModalConfig({ visible: true, type, title, message, onConfirm, showCancel });
  };

  const hideModal = () => {
    setModalConfig({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  };

  const handleSave = async () => {
    // More flexible validation - either title or content is required
    if (!formData.title.trim() && !formData.content.trim()) {
      showModal('error', 'Error', 'Please enter a title or write some content for your note');
      return;
    }

    try {
      setLoading(true);
      
      const noteData = {
        title: formData.title.trim(),
        content: formData.content.trim(),
        mood: formData.mood,
        category: formData.category,
        date: formData.date,
      };

      if (isEditing) {
        const result = await notesService.updateNote(note.id, noteData);
        if (result.success) {
          showModal('success', 'Success', 'Note updated successfully!', () => {
            hideModal();
            navigation.goBack();
          });
        } else {
          showModal('error', 'Error', result.error || 'Failed to update note');
          return;
        }
      } else {
        const result = await notesService.addNote(noteData);
        if (result.success) {
          showModal('success', 'Success', 'Note saved successfully!', () => {
            hideModal();
            navigation.goBack();
          });
        } else {
          showModal('error', 'Error', result.error || 'Failed to save note');
          return;
        }
      }
      
      await refreshDashboard();
    } catch (error) {
      console.error('Error saving note:', error);
      showModal('error', 'Error', 'Failed to save note');
    } finally {
      setLoading(false);
    }
  };

  const MoodSelector = () => (
    <View style={styles.moodContainer}>
      <Text style={[styles.label, { color: colors.onSurface }]}>
        How are you feeling?
      </Text>
      <FlatList
        data={moods}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.moodItem,
              {
                backgroundColor: formData.mood === item.emoji
                  ? colors.primaryContainer
                  : colors.surfaceVariant,
              },
            ]}
            onPress={() => setFormData({ ...formData, mood: item.emoji })}
          >
            <Text style={styles.moodEmoji}>{item.emoji}</Text>
            <Text style={[
              styles.moodLabel,
              {
                color: formData.mood === item.emoji
                  ? colors.onPrimaryContainer
                  : colors.onSurfaceVariant,
              },
            ]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
        keyExtractor={(item) => item.emoji}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.moodList}
      />
    </View>
  );

  const CategorySelector = () => (
    <View style={styles.categoryContainer}>
      <Text style={[styles.label, { color: colors.onSurface }]}>
        Category
      </Text>
      <FlatList
        data={categories}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.categoryItem,
              {
                backgroundColor: formData.category === item
                  ? colors.primaryContainer
                  : colors.surfaceVariant,
              },
            ]}
            onPress={() => setFormData({ ...formData, category: item })}
          >
            <Text style={[
              styles.categoryText,
              {
                color: formData.category === item
                  ? colors.onPrimaryContainer
                  : colors.onSurfaceVariant,
                fontWeight: formData.category === item ? '600' : '400',
              },
            ]}>
              {item}
            </Text>
          </TouchableOpacity>
        )}
        keyExtractor={(item) => item}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryList}
      />
    </View>
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      backgroundColor: colors.surface,
      ...elevation.level1,
    },
    title: {
      ...typography.headlineSmall,
      color: colors.onSurface,
      fontWeight: '600',
    },
    headerButton: {
      padding: spacing.sm,
    },
    saveButton: {
      backgroundColor: colors.primary,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 8,
    },
    saveButtonDisabled: {
      backgroundColor: colors.outline,
    },
    saveButtonText: {
      ...typography.labelLarge,
      color: colors.onPrimary,
      fontWeight: '600',
    },
    content: {
      flex: 1,
      padding: spacing.lg,
    },
    dateContainer: {
      marginBottom: spacing.xl,
    },
    label: {
      ...typography.labelLarge,
      fontWeight: '500',
      marginBottom: spacing.sm,
    },
    dateInput: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      ...typography.bodyLarge,
      color: colors.onSurface,
    },
    moodContainer: {
      marginBottom: spacing.xl,
    },
    moodList: {
      paddingVertical: spacing.sm,
    },
    moodItem: {
      alignItems: 'center',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 12,
      marginRight: spacing.sm,
      minWidth: 80,
    },
    moodEmoji: {
      fontSize: 24,
      marginBottom: spacing.xs,
    },
    moodLabel: {
      ...typography.bodySmall,
      textAlign: 'center',
    },
    noteContainer: {
      flex: 1,
    },
    noteInput: {
      flex: 1,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      padding: spacing.md,
      ...typography.bodyLarge,
      color: colors.onSurface,
      textAlignVertical: 'top',
      minHeight: 200,
    },
    noteFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: spacing.md,
    },
    wordCount: {
      ...typography.bodySmall,
      color: colors.onSurfaceVariant,
    },
    tip: {
      backgroundColor: colors.primaryContainer,
      borderRadius: 8,
      padding: spacing.md,
      marginTop: spacing.lg,
    },
    tipText: {
      ...typography.bodySmall,
      color: colors.onPrimaryContainer,
      textAlign: 'center',
      lineHeight: 18,
    },
    inputContainer: {
      marginBottom: spacing.xl,
    },
    input: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      ...typography.bodyLarge,
      color: colors.onSurface,
      minHeight: 48,
    },
    categoryContainer: {
      marginBottom: spacing.xl,
    },
    categoryList: {
      paddingVertical: spacing.sm,
    },
    categoryItem: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 20,
      marginRight: spacing.sm,
      minWidth: 70,
      alignItems: 'center',
    },
    categoryText: {
      ...typography.labelMedium,
    },
  });

  const getTodayFormatted = () => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.title}>
          {isEditing ? 'Edit Note' : 'Write Note'}
        </Text>
        <TouchableOpacity
          style={[
            styles.saveButton,
            loading && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={loading}
        >
          <Text style={styles.saveButtonText}>
            {loading ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Title */}
        <View style={styles.inputContainer}>
          <Text style={[styles.label, { color: colors.onSurface }]}>
            Title (Optional)
          </Text>
          <TextInput
            style={styles.input}
            value={formData.title}
            onChangeText={(text) => setFormData({ ...formData, title: text })}
            placeholder="Give your note a title..."
            placeholderTextColor={colors.onSurfaceVariant}
          />
        </View>

        {/* Date */}
        <View style={styles.dateContainer}>
          <Text style={[styles.label, { color: colors.onSurface }]}>
            Date
          </Text>
          <TextInput
            style={styles.dateInput}
            value={formData.date}
            onChangeText={(text) => setFormData({ ...formData, date: text })}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.onSurfaceVariant}
          />
        </View>

        {/* Category Selector */}
        <CategorySelector />

        {/* Mood Selector */}
        <MoodSelector />

        {/* Note Content */}
        <View style={styles.noteContainer}>
          <Text style={[styles.label, { color: colors.onSurface }]}>
            What's on your mind?
          </Text>
          <TextInput
            style={styles.noteInput}
            value={formData.content}
            onChangeText={(text) => {
              setFormData({ ...formData, content: text });
              updateWordCount(text);
            }}
            placeholder={`Write about your day...\n\nWhat did you accomplish?\nHow did you feel?\nWhat are you grateful for?`}
            placeholderTextColor={colors.onSurfaceVariant}
            multiline
            textAlignVertical="top"
          />
          
          <View style={styles.noteFooter}>
            <Text style={styles.wordCount}>
              {wordCount} words
            </Text>
            <Text style={[styles.wordCount, { color: colors.primary }]}>
              {getTodayFormatted()}
            </Text>
          </View>
        </View>

        {/* Tip */}
        <View style={styles.tip}>
          <Text style={styles.tipText}>
            💡 Tip: Regular journaling can improve mental health, boost creativity, and help you track your personal growth over time. You can add just a title, just content, or both!
          </Text>
        </View>
      </ScrollView>
      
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

export default AddEditNoteScreen;
