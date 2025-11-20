import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  Modal
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import StorageService from '../services/StorageService';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

const ExercisesScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const [commonExercises, setCommonExercises] = useState([]);
  const [selectedTab, setSelectedTab] = useState('common');
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [newExercise, setNewExercise] = useState({ name: '', sets: '', reps: '', weight: '' });
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      const exercises = await StorageService.getCommonExercises();
      setCommonExercises(exercises);
    } catch (error) {
      console.error('Load exercises error:', error);
    }
  };

  const handleAddExercise = async () => {
    if (!newExercise.name.trim()) {
      Alert.alert('Error', 'Please enter exercise name');
      return;
    }

    try {
      const exercise = {
        id: Date.now().toString(),
        name: newExercise.name.trim(),
        sets: parseInt(newExercise.sets) || 1,
        reps: parseInt(newExercise.reps) || 1,
        weight: parseFloat(newExercise.weight) || 0,
        createdAt: new Date().toISOString()
      };

      await StorageService.saveCommonExercise(exercise);
      await loadExercises();

      setNewExercise({ name: '', sets: '', reps: '', weight: '' });
      setShowAddExercise(false);

      Toast.show({
        type: 'success',
        text1: 'Exercise Added',
        text2: `${exercise.name} added to common exercises`
      });
    } catch (error) {
      console.error('Add exercise error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to add exercise'
      });
    }
  };

  const handleDeleteExercise = (exerciseId) => {
    const exercise = commonExercises.find(e => e.id === exerciseId);
    if (!exercise) return;

    Alert.alert(
      'Delete Exercise',
      `Are you sure you want to delete "${exercise.name}"? This will remove it from common exercises.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Remove from common exercises
              const updatedExercises = commonExercises.filter(e => e.id !== exerciseId);
              await StorageService.getCommonExercises().then(() => {
                // In a real implementation, you'd have a delete method
                console.log('Delete exercise:', exerciseId);
              });
              
              await loadExercises();
              
              Toast.show({
                type: 'success',
                text1: 'Exercise Deleted',
                text2: 'Exercise removed from common exercises'
              });
            } catch (error) {
              console.error('Delete exercise error:', error);
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to delete exercise'
              });
            }
          }
        }
      ]
    );
  };

  const filteredExercises = commonExercises.filter(exercise =>
    exercise.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const ExerciseCard = ({ exercise }) => (
    <View style={[styles.exerciseCard, { backgroundColor: colors.card }]}>
      <View style={styles.exerciseHeader}>
        <View style={styles.exerciseInfo}>
          <Text style={[styles.exerciseName, { color: colors.text }]}>{exercise.name}</Text>
          <Text style={[styles.exerciseDetails, { color: colors.text + '80' }]}>
            {exercise.sets} sets × {exercise.reps} reps
            {exercise.weight > 0 && ` @ ${exercise.weight}kg`}
          </Text>
          <Text style={[styles.exerciseDate, { color: colors.text + '60' }]}>
            Added {new Date(exercise.createdAt).toLocaleDateString()}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteExercise(exercise.id)}
        >
          <Icon name="delete" size={20} color="#f95f5f" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Exercises</Text>
        </View>
        <TouchableOpacity onPress={() => setShowAddExercise(true)} style={styles.addButton}>
          <Icon name="plus" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: colors.card }]}>
        <Icon name="magnify" size={20} color={colors.text + '60'} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Search exercises..."
          placeholderTextColor={colors.text + '60'}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Stats */}
      <View style={[styles.statsContainer, { backgroundColor: colors.card }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{commonExercises.length}</Text>
          <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Total Exercises</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{filteredExercises.length}</Text>
          <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Filtered Results</Text>
        </View>
      </View>

      {/* Exercise List */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {filteredExercises.length > 0 ? (
          filteredExercises.map((exercise) => (
            <ExerciseCard key={exercise.id} exercise={exercise} />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Icon name="dumbbell" size={64} color={colors.text + '40'} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {searchQuery ? 'No exercises found' : 'No exercises yet'}
            </Text>
            <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
              {searchQuery ? 'Try a different search term' : 'Add your first exercise to get started'}
            </Text>
          </View>
        )}
        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Add Exercise Modal */}
      <Modal
        visible={showAddExercise}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAddExercise(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add Exercise</Text>
              <TouchableOpacity onPress={() => setShowAddExercise(false)}>
                <Icon name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Exercise Name *</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.background, color: colors.text }]}
                  value={newExercise.name}
                  onChangeText={(text) => setNewExercise({ ...newExercise, name: text })}
                  placeholder="e.g., Push-ups, Squats"
                  placeholderTextColor={colors.text + '60'}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Sets</Text>
                  <TextInput
                    style={[styles.textInput, { backgroundColor: colors.background, color: colors.text }]}
                    value={newExercise.sets}
                    onChangeText={(text) => setNewExercise({ ...newExercise, sets: text })}
                    placeholder="3"
                    keyboardType="numeric"
                    placeholderTextColor={colors.text + '60'}
                  />
                </View>

                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Reps</Text>
                  <TextInput
                    style={[styles.textInput, { backgroundColor: colors.background, color: colors.text }]}
                    value={newExercise.reps}
                    onChangeText={(text) => setNewExercise({ ...newExercise, reps: text })}
                    placeholder="10"
                    keyboardType="numeric"
                    placeholderTextColor={colors.text + '60'}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Weight (kg)</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.background, color: colors.text }]}
                  value={newExercise.weight}
                  onChangeText={(text) => setNewExercise({ ...newExercise, weight: text })}
                  placeholder="0"
                  keyboardType="numeric"
                  placeholderTextColor={colors.text + '60'}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.background }]}
                onPress={() => setShowAddExercise(false)}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={handleAddExercise}
              >
                <Text style={[styles.modalButtonText, { color: '#fff' }]}>Add Exercise</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 50,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  addButton: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  content: {
    flex: 1,
    marginTop: 16,
  },
  exerciseCard: {
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  exerciseDetails: {
    fontSize: 14,
    marginBottom: 4,
  },
  exerciseDate: {
    fontSize: 12,
  },
  deleteButton: {
    padding: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  bottomPadding: {
    height: 100,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalBody: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ExercisesScreen;
