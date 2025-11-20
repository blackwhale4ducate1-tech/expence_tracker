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
import skillsService from '../../services/SkillsService';
import CustomModal from '../../components/CustomModal';

const AddEditSkillScreen = ({ navigation, route }) => {
  const { skill } = route.params || {};
  const isEditing = !!skill;
  
  const [formData, setFormData] = useState({
    name: skill?.name || '',
    description: skill?.description || '',
    category: skill?.category || 'Strength',
    currentLevel: skill?.currentLevel || 'Beginner',
    targetLevel: skill?.targetLevel || 'Intermediate',
    sets: skill?.sets || 3,
    reps: skill?.reps || 10,
    duration: skill?.duration || 30,
    targetHours: skill?.targetHours || 100,
    color: skill?.color || '#6200EE',
  });
  
  const [loading, setLoading] = useState(false);
  const [modalConfig, setModalConfig] = useState({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  
  const { user, refreshDashboard, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  const levels = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
  const categories = ['Strength', 'Cardio', 'Flexibility', 'Balance', 'Endurance', 'Sports', 'Yoga', 'Pilates', 'CrossFit', 'Other'];
  
  const skillColors = [
    '#6200EE', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
    '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#FFB74D',
    '#81C784', '#64B5F6', '#F06292', '#BA68C8', '#4DB6AC',
  ];

  const showModal = (type, title, message, onConfirm = null, showCancel = false) => {
    setModalConfig({ visible: true, type, title, message, onConfirm, showCancel });
  };

  const hideModal = () => {
    setModalConfig({ visible: false, type: 'info', title: '', message: '', onConfirm: null, showCancel: false });
  };

  const handleSave = async () => {
    if (!formData.title.trim()) {
      showModal('error', 'Error', 'Please enter an exercise name');
      return;
    }

    try {
      setLoading(true);
      
      const exerciseData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        currentLevel: formData.currentLevel,
        targetLevel: formData.targetLevel,
        sets: parseInt(formData.sets) || 0,
        reps: parseInt(formData.reps) || 0,
        duration: parseInt(formData.duration) || 0,
        targetHours: parseInt(formData.targetHours) || 100,
        color: formData.color,
      };

      if (isEditing) {
        const result = await skillsService.updateSkill(skill.id, exerciseData);
        if (result.success) {
          showModal('success', 'Success', 'Exercise updated successfully!', () => {
            hideModal();
            navigation.goBack();
          });
        } else {
          showModal('error', 'Error', result.error || 'Failed to update exercise');
          return;
        }
      } else {
        const result = await skillsService.addSkill(exerciseData);
        if (result.success) {
          showModal('success', 'Success', 'Exercise added successfully!', () => {
            hideModal();
            navigation.goBack();
          });
        } else {
          showModal('error', 'Error', result.error || 'Failed to add exercise');
          return;
        }
      }
      
      await refreshDashboard();
    } catch (error) {
      console.error('Error saving exercise:', error);
      showModal('error', 'Error', 'Failed to save exercise');
    } finally {
      setLoading(false);
    }
  };

  const LevelSelector = () => (
    <View style={styles.selectorContainer}>
      <Text style={[styles.label, { color: colors.onSurface }]}>
        Current Level
      </Text>
      <View style={styles.levelGrid}>
        {levels.map((level) => (
          <TouchableOpacity
            key={level}
            style={[
              styles.levelItem,
              {
                backgroundColor: formData.currentLevel === level
                  ? colors.primaryContainer
                  : colors.surfaceVariant,
              },
            ]}
            onPress={() => setFormData({ ...formData, currentLevel: level })}
          >
            <Text style={[
              styles.levelText,
              {
                color: formData.currentLevel === level
                  ? colors.onPrimaryContainer
                  : colors.onSurfaceVariant,
                fontWeight: formData.currentLevel === level ? '600' : '400',
              },
            ]}>
              {level}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const CategorySelector = () => (
    <View style={styles.selectorContainer}>
      <Text style={[styles.label, { color: colors.onSurface }]}>
        Exercise Category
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

  const ColorSelector = () => (
    <View style={styles.selectorContainer}>
      <Text style={[styles.label, { color: colors.onSurface }]}>
        Color Theme
      </Text>
      <FlatList
        data={skillColors}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.colorItem,
              { backgroundColor: item },
              formData.color === item && styles.selectedColor,
            ]}
            onPress={() => setFormData({ ...formData, color: item })}
          >
            {formData.color === item && (
              <Icon name="check" size={20} color="white" />
            )}
          </TouchableOpacity>
        )}
        keyExtractor={(item) => item}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.colorList}
      />
    </View>
  );

  const ExerciseDetailsSelector = () => (
    <View style={styles.selectorContainer}>
      <Text style={[styles.label, { color: colors.onSurface }]}>
        Exercise Details
      </Text>
      <View style={styles.exerciseDetailsGrid}>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: colors.onSurfaceVariant }]}>Sets</Text>
          <TextInput
            style={[styles.detailInput, { backgroundColor: colors.surfaceVariant, color: colors.onSurface }]}
            value={formData.sets.toString()}
            onChangeText={(text) => setFormData({ ...formData, sets: parseInt(text) || 0 })}
            keyboardType="numeric"
            placeholder="3"
            placeholderTextColor={colors.onSurfaceVariant}
          />
        </View>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: colors.onSurfaceVariant }]}>Reps</Text>
          <TextInput
            style={[styles.detailInput, { backgroundColor: colors.surfaceVariant, color: colors.onSurface }]}
            value={formData.reps.toString()}
            onChangeText={(text) => setFormData({ ...formData, reps: parseInt(text) || 0 })}
            keyboardType="numeric"
            placeholder="10"
            placeholderTextColor={colors.onSurfaceVariant}
          />
        </View>
        <View style={styles.detailItem}>
          <Text style={[styles.detailLabel, { color: colors.onSurfaceVariant }]}>Duration (min)</Text>
          <TextInput
            style={[styles.detailInput, { backgroundColor: colors.surfaceVariant, color: colors.onSurface }]}
            value={formData.duration.toString()}
            onChangeText={(text) => setFormData({ ...formData, duration: parseInt(text) || 0 })}
            keyboardType="numeric"
            placeholder="30"
            placeholderTextColor={colors.onSurfaceVariant}
          />
        </View>
      </View>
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
    inputContainer: {
      marginBottom: spacing.xl,
    },
    label: {
      ...typography.labelLarge,
      fontWeight: '500',
      marginBottom: spacing.sm,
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
    multilineInput: {
      minHeight: 100,
      textAlignVertical: 'top',
    },
    selectorContainer: {
      marginBottom: spacing.xl,
    },
    levelGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    levelItem: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 20,
      minWidth: 80,
      alignItems: 'center',
    },
    levelText: {
      ...typography.labelMedium,
    },
    colorList: {
      paddingVertical: spacing.sm,
    },
    colorItem: {
      width: 40,
      height: 40,
      borderRadius: 20,
      marginRight: spacing.sm,
      justifyContent: 'center',
      alignItems: 'center',
    },
    selectedColor: {
      borderWidth: 3,
      borderColor: colors.onSurface,
    },
    progressContainer: {
      gap: spacing.md,
    },
    progressBar: {
      height: 12,
      borderRadius: 6,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: 6,
    },
    progressButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    progressButton: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: 12,
      minWidth: 50,
      alignItems: 'center',
    },
    progressButtonText: {
      ...typography.labelSmall,
      fontWeight: '500',
    },
    preview: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.md,
      marginTop: spacing.xl,
      ...elevation.level1,
    },
    previewTitle: {
      ...typography.titleMedium,
      color: colors.onSurface,
      fontWeight: '600',
      marginBottom: spacing.sm,
    },
    previewSkill: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    previewIcon: {
      width: 48,
      height: 48,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
    },
    previewInfo: {
      flex: 1,
    },
    previewSkillTitle: {
      ...typography.titleMedium,
      color: colors.onSurface,
      fontWeight: '600',
      marginBottom: 2,
    },
    previewDescription: {
      ...typography.bodyMedium,
      color: colors.onSurfaceVariant,
      marginBottom: spacing.sm,
    },
    previewProgress: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    previewProgressBar: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.surfaceVariant,
    },
    previewProgressFill: {
      height: '100%',
      borderRadius: 3,
    },
    previewProgressText: {
      ...typography.labelSmall,
      color: colors.onSurfaceVariant,
    },
    categoryList: {
      paddingVertical: spacing.sm,
    },
    categoryItem: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 20,
      marginRight: spacing.sm,
      minWidth: 80,
      alignItems: 'center',
    },
    categoryText: {
      ...typography.labelMedium,
    },
    exerciseDetailsGrid: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: spacing.md,
    },
    detailItem: {
      flex: 1,
      alignItems: 'center',
    },
    detailLabel: {
      ...typography.labelSmall,
      marginBottom: spacing.xs,
      textAlign: 'center',
    },
    detailInput: {
      borderRadius: 8,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.sm,
      ...typography.bodyMedium,
      textAlign: 'center',
      minWidth: 60,
    },
    previewExerciseDetails: {
      marginBottom: spacing.sm,
    },
    previewDetailsText: {
      ...typography.bodySmall,
      fontWeight: '500',
    },
  });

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
          {isEditing ? 'Edit Exercise' : 'Add Exercise'}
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
        {/* Exercise Name */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Exercise Name *</Text>
          <TextInput
            style={styles.input}
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
            placeholder="e.g., Push-ups, Squats, Bench Press"
            placeholderTextColor={colors.onSurfaceVariant}
          />
        </View>

        {/* Description */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={formData.description}
            onChangeText={(text) => setFormData({ ...formData, description: text })}
            placeholder="Describe the exercise technique, muscle groups, or goals..."
            placeholderTextColor={colors.onSurfaceVariant}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Category Selector */}
        <CategorySelector />

        {/* Level Selector */}
        <LevelSelector />

        {/* Exercise Details */}
        <ExerciseDetailsSelector />

        {/* Color Selector */}
        <ColorSelector />

        {/* Preview */}
        {formData.name && (
          <View style={styles.preview}>
            <Text style={styles.previewTitle}>Preview</Text>
            <View style={styles.previewSkill}>
              <View style={[
                styles.previewIcon,
                { backgroundColor: formData.color + '20' }
              ]}>
                <Icon name="fitness-center" size={24} color={formData.color} />
              </View>
              <View style={styles.previewInfo}>
                <Text style={styles.previewSkillTitle}>
                  {formData.name}
                </Text>
                {formData.description && (
                  <Text style={styles.previewDescription}>
                    {formData.description}
                  </Text>
                )}
                <View style={styles.previewExerciseDetails}>
                  <Text style={[styles.previewDetailsText, { color: colors.onSurfaceVariant }]}>
                    {formData.sets} sets • {formData.reps} reps • {formData.duration} min
                  </Text>
                </View>
                <View style={styles.previewProgress}>
                  <Text style={styles.previewProgressText}>
                    {formData.category} • {formData.currentLevel}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}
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

export default AddEditSkillScreen;
