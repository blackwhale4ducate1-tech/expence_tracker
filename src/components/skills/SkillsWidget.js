import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import databaseManager from '../../database/db';

const SkillsWidget = ({ navigation }) => {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSkill, setNewSkill] = useState({
    name: '',
    description: '',
    category: 'Technical',
    target_level: 'Intermediate',
  });
  
  const { colors, typography, spacing } = useTheme();
  const { user } = useAuth();

  const categories = ['Technical', 'Language', 'Creative', 'Fitness', 'Learning', 'Other'];
  const levels = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

  useEffect(() => {
    loadSkills();
  }, []);

  const loadSkills = async () => {
    try {
      if (!user) return;
      
      setLoading(true);
      const db = databaseManager.getDatabase();
      
      const [results] = await db.executeSql(
        'SELECT * FROM skills WHERE user_id = ? ORDER BY progress DESC, created_at DESC LIMIT 3',
        [user.id]
      );
      
      const skillsList = [];
      for (let i = 0; i < results.rows.length; i++) {
        skillsList.push(results.rows.item(i));
      }
      
      setSkills(skillsList);
    } catch (error) {
      console.error('Error loading skills:', error);
    } finally {
      setLoading(false);
    }
  };

  const addSkill = async () => {
    try {
      if (!newSkill.name.trim()) {
        Alert.alert('Error', 'Please enter a skill name');
        return;
      }
      
      const db = databaseManager.getDatabase();
      const today = new Date().toISOString().split('T')[0];
      
      await db.executeSql(
        `INSERT INTO skills (
          user_id, name, description, category, target_level, 
          current_level, start_date, progress, color
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.id,
          newSkill.name.trim(),
          newSkill.description.trim(),
          newSkill.category,
          newSkill.target_level,
          'Beginner',
          today,
          0,
          getRandomColor(),
        ]
      );
      
      setNewSkill({ name: '', description: '', category: 'Technical', target_level: 'Intermediate' });
      setShowAddModal(false);
      await loadSkills();
      Alert.alert('Success', 'Skill added successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to add skill');
      console.error('Error adding skill:', error);
    }
  };

  const logPractice = async (skillId, skillName) => {
    Alert.prompt(
      `Log Practice - ${skillName}`,
      'How many minutes did you practice?',
      async (minutes) => {
        if (minutes && !isNaN(minutes) && parseInt(minutes) > 0) {
          try {
            const db = databaseManager.getDatabase();
            const today = new Date().toISOString().split('T')[0];
            
            // Add practice log
            await db.executeSql(
              'INSERT INTO skill_practices (skill_id, practice_date, duration_minutes, status, rating) VALUES (?, ?, ?, ?, ?)',
              [skillId, today, parseInt(minutes), 'completed', 4]
            );
            
            // Update skill progress (simple increment)
            await db.executeSql(
              'UPDATE skills SET progress = MIN(progress + 2, 100), updated_at = CURRENT_TIMESTAMP WHERE id = ?',
              [skillId]
            );
            
            await loadSkills();
            Alert.alert('Success', `Logged ${minutes} minutes of practice!`);
          } catch (error) {
            Alert.alert('Error', 'Failed to log practice');
            console.error('Error logging practice:', error);
          }
        }
      },
      'plain-text',
      '',
      'numeric'
    );
  };

  const getRandomColor = () => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  const renderSkill = ({ item }) => (
    <TouchableOpacity
      style={[styles.skillItem, { borderLeftColor: item.color || colors.primary }]}
      onPress={() => logPractice(item.id, item.name)}
    >
      <View style={styles.skillHeader}>
        <Text style={[styles.skillName, { color: colors.onSurface }]}>
          {item.name}
        </Text>
        <Text style={[styles.skillCategory, { color: colors.onSurfaceVariant }]}>
          {item.category}
        </Text>
      </View>
      
      <View style={styles.progressContainer}>
        <View style={[styles.progressBar, { backgroundColor: colors.surfaceVariant }]}>
          <View
            style={[
              styles.progressFill,
              { backgroundColor: item.color || colors.primary, width: `${item.progress}%` },
            ]}
          />
        </View>
        <Text style={[styles.progressText, { color: colors.onSurfaceVariant }]}>
          {item.progress}%
        </Text>
      </View>
      
      <View style={styles.skillFooter}>
        <Text style={[styles.currentLevel, { color: colors.onSurfaceVariant }]}>
          {item.current_level} → {item.target_level}
        </Text>
        <Icon name="add-circle-outline" size={20} color={colors.primary} />
      </View>
    </TouchableOpacity>
  );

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
    skillItem: {
      borderLeftWidth: 4,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      marginBottom: spacing.sm,
      padding: spacing.sm,
    },
    skillHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.xs,
    },
    skillName: {
      fontSize: 14,
      fontWeight: '600',
      flex: 1,
    },
    skillCategory: {
      fontSize: 12,
      opacity: 0.7,
    },
    progressContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing.xs,
    },
    progressBar: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      marginRight: spacing.sm,
    },
    progressFill: {
      height: '100%',
      borderRadius: 3,
    },
    progressText: {
      fontSize: 12,
      fontWeight: '500',
      minWidth: 35,
      textAlign: 'right',
    },
    skillFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    currentLevel: {
      fontSize: 12,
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
    // Modal styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: spacing.lg,
      width: '90%',
      maxWidth: 400,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: colors.onSurface,
      marginBottom: spacing.lg,
      textAlign: 'center',
    },
    input: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      padding: spacing.md,
      marginBottom: spacing.md,
      color: colors.onSurface,
    },
    pickerContainer: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      marginBottom: spacing.md,
    },
    pickerLabel: {
      color: colors.onSurfaceVariant,
      fontSize: 12,
      marginBottom: spacing.xs,
    },
    pickerRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.xs,
    },
    pickerOption: {
      backgroundColor: colors.outline,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: 16,
      marginBottom: spacing.xs,
    },
    selectedOption: {
      backgroundColor: colors.primary,
    },
    pickerOptionText: {
      color: colors.onSurface,
      fontSize: 12,
    },
    selectedOptionText: {
      color: colors.onPrimary,
    },
    modalButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: spacing.lg,
    },
    modalButton: {
      flex: 1,
      padding: spacing.md,
      borderRadius: 8,
      alignItems: 'center',
      marginHorizontal: spacing.xs,
    },
    cancelButton: {
      backgroundColor: colors.outline,
    },
    saveButton: {
      backgroundColor: colors.primary,
    },
    modalButtonText: {
      color: colors.onPrimary,
      fontWeight: '500',
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🎯 Skills Progress</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
          <Icon name="add" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <Text style={styles.emptyText}>Loading skills...</Text>
      ) : skills.length === 0 ? (
        <Text style={styles.emptyText}>No skills yet. Tap + to add one!</Text>
      ) : (
        <>
          <FlatList
            data={skills}
            renderItem={renderSkill}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
          />
          <TouchableOpacity
            style={styles.viewAllButton}
            onPress={() => navigation.navigate('Skills')}
          >
            <Text style={styles.viewAllText}>View All Skills</Text>
          </TouchableOpacity>
        </>
      )}

      {/* Add Skill Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add New Skill</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Skill name (e.g., React Native, Guitar)"
              placeholderTextColor={colors.onSurfaceVariant}
              value={newSkill.name}
              onChangeText={(text) => setNewSkill({ ...newSkill, name: text })}
            />
            
            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              placeholderTextColor={colors.onSurfaceVariant}
              value={newSkill.description}
              onChangeText={(text) => setNewSkill({ ...newSkill, description: text })}
              multiline
            />
            
            <Text style={styles.pickerLabel}>Category:</Text>
            <View style={styles.pickerRow}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.pickerOption,
                    newSkill.category === category && styles.selectedOption,
                  ]}
                  onPress={() => setNewSkill({ ...newSkill, category })}
                >
                  <Text
                    style={[
                      styles.pickerOptionText,
                      newSkill.category === category && styles.selectedOptionText,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <Text style={styles.pickerLabel}>Target Level:</Text>
            <View style={styles.pickerRow}>
              {levels.map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.pickerOption,
                    newSkill.target_level === level && styles.selectedOption,
                  ]}
                  onPress={() => setNewSkill({ ...newSkill, target_level: level })}
                >
                  <Text
                    style={[
                      styles.pickerOptionText,
                      newSkill.target_level === level && styles.selectedOptionText,
                    ]}
                  >
                    {level}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={addSkill}
              >
                <Text style={styles.modalButtonText}>Add Skill</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default SkillsWidget;
