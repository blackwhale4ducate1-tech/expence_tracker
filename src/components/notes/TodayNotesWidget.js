import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import databaseManager from '../../database/db';

const TodayNotesWidget = ({ navigation }) => {
  const [note, setNote] = useState('');
  const [mood, setMood] = useState('😐');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const { colors, typography, spacing } = useTheme();
  const { user } = useAuth();

  const moods = ['😄', '😊', '😐', '😔', '😢'];

  useEffect(() => {
    loadTodayNote();
  }, []);

  const loadTodayNote = async () => {
    try {
      if (!user) return;
      
      setLoading(true);
      const db = databaseManager.getDatabase();
      const today = new Date().toISOString().split('T')[0];
      
      const [results] = await db.executeSql(
        'SELECT content, mood FROM notes WHERE user_id = ? AND date = ?',
        [user.id, today]
      );
      
      if (results.rows.length > 0) {
        const todayNote = results.rows.item(0);
        setNote(todayNote.content || '');
        setMood(todayNote.mood || '😐');
      } else {
        setNote('');
        setMood('😐');
      }
    } catch (error) {
      console.error('Error loading today note:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveNote = async () => {
    try {
      if (!user) return;
      
      const db = databaseManager.getDatabase();
      const today = new Date().toISOString().split('T')[0];
      
      // Check if note exists
      const [existing] = await db.executeSql(
        'SELECT id FROM notes WHERE user_id = ? AND date = ?',
        [user.id, today]
      );
      
      if (existing.rows.length > 0) {
        // Update existing note
        await db.executeSql(
          'UPDATE notes SET content = ?, mood = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND date = ?',
          [note, mood, user.id, today]
        );
      } else {
        // Create new note
        await db.executeSql(
          'INSERT INTO notes (user_id, date, content, mood) VALUES (?, ?, ?, ?)',
          [user.id, today, note, mood]
        );
      }
      
      setIsEditing(false);
      Alert.alert('Success', 'Note saved successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save note');
      console.error('Error saving note:', error);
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
    editButton: {
      padding: spacing.xs,
    },
    moodContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginBottom: spacing.md,
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      padding: spacing.sm,
    },
    moodButton: {
      padding: spacing.sm,
      borderRadius: 20,
    },
    selectedMood: {
      backgroundColor: colors.primaryContainer,
    },
    moodText: {
      fontSize: 24,
    },
    noteInput: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      padding: spacing.md,
      minHeight: 100,
      textAlignVertical: 'top',
      color: colors.onSurface,
      fontSize: 14,
      lineHeight: 20,
    },
    noteDisplay: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 8,
      padding: spacing.md,
      minHeight: 100,
    },
    noteText: {
      color: colors.onSurface,
      fontSize: 14,
      lineHeight: 20,
    },
    emptyText: {
      color: colors.onSurfaceVariant,
      fontStyle: 'italic',
      textAlign: 'center',
    },
    buttonContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: spacing.md,
    },
    button: {
      flex: 1,
      padding: spacing.sm,
      borderRadius: 8,
      alignItems: 'center',
      marginHorizontal: spacing.xs,
    },
    saveButton: {
      backgroundColor: colors.primary,
    },
    cancelButton: {
      backgroundColor: colors.outline,
    },
    buttonText: {
      color: colors.onPrimary,
      fontWeight: '500',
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

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Loading note...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📝 Today's Note</Text>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => setIsEditing(!isEditing)}
        >
          <Icon
            name={isEditing ? 'close' : 'edit'}
            size={24}
            color={colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Mood Selector */}
      <View style={styles.moodContainer}>
        {moods.map((moodOption) => (
          <TouchableOpacity
            key={moodOption}
            style={[
              styles.moodButton,
              mood === moodOption && styles.selectedMood,
            ]}
            onPress={() => setMood(moodOption)}
            disabled={!isEditing}
          >
            <Text style={styles.moodText}>{moodOption}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Note Content */}
      {isEditing ? (
        <TextInput
          style={styles.noteInput}
          value={note}
          onChangeText={setNote}
          placeholder="How was your day? What did you accomplish?"
          placeholderTextColor={colors.onSurfaceVariant}
          multiline
          maxLength={500}
        />
      ) : (
        <View style={styles.noteDisplay}>
          {note ? (
            <Text style={styles.noteText}>{note}</Text>
          ) : (
            <Text style={styles.emptyText}>
              No note for today. Tap the edit icon to add one!
            </Text>
          )}
        </View>
      )}

      {/* Action Buttons */}
      {isEditing && (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={() => {
              setIsEditing(false);
              loadTodayNote(); // Reset to original content
            }}
          >
            <Text style={styles.buttonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.saveButton]}
            onPress={saveNote}
          >
            <Text style={styles.buttonText}>Save</Text>
          </TouchableOpacity>
        </View>
      )}

      {!isEditing && (
        <TouchableOpacity
          style={styles.viewAllButton}
          onPress={() => navigation.navigate('Notes')}
        >
          <Text style={styles.viewAllText}>View All Notes</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default TodayNotesWidget;
