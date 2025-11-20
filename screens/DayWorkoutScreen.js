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
import moment from 'moment';
import { Picker } from '@react-native-picker/picker';

const DayWorkoutScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const { date, customers } = route.params;
  const [selectedCustomer, setSelectedCustomer] = useState(customers[0]?.id || null);
  const [workout, setWorkout] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [newExercise, setNewExercise] = useState({ name: '', sets: '', reps: '', weight: '', isCommon: false });
  const [availableExercises, setAvailableExercises] = useState([]);
  const [exerciseStatuses, setExerciseStatuses] = useState({});

  useEffect(() => {
    if (selectedCustomer) {
      loadWorkoutData();
      loadAvailableExercises();
    }
  }, [selectedCustomer]);

  const loadWorkoutData = async () => {
    try {
      const workoutData = await StorageService.getWorkout(selectedCustomer, date);
      const attendanceData = await StorageService.getAttendance(selectedCustomer, date);

      setWorkout(workoutData || {
        customerId: selectedCustomer,
        date,
        exercises: [],
        notes: '',
        completionPercentage: 0
      });

      setAttendance(attendanceData);
      
      // Load exercise statuses for this customer and date
      await loadExerciseStatuses();
    } catch (error) {
      console.error('Load workout data error:', error);
    }
  };

  const loadAvailableExercises = async () => {
    try {
      const exercises = await StorageService.getAllExercisesForCustomer(selectedCustomer);
      setAvailableExercises(exercises);
    } catch (error) {
      console.error('Load available exercises error:', error);
    }
  };

  const loadExerciseStatuses = async () => {
    try {
      const exercises = await StorageService.getAllExercisesForCustomer(selectedCustomer);
      const statuses = {};
      
      for (const exercise of exercises) {
        const status = await StorageService.getExerciseStatus(selectedCustomer, exercise.id, date);
        statuses[exercise.id] = status;
      }
      
      setExerciseStatuses(statuses);
    } catch (error) {
      console.error('Load exercise statuses error:', error);
    }
  };

  const handleSaveWorkout = async () => {
    try {
      const completionPercentage = workout.exercises.length > 0
        ? Math.round((workout.exercises.filter(e => e.status === 'completed').length / workout.exercises.length) * 100)
        : 0;

      const result = await StorageService.saveWorkout(selectedCustomer, date, {
        ...workout,
        completionPercentage
      });

      if (result.success) {
        Toast.show({
          type: 'success',
          text1: 'Success',
          text2: 'Workout saved successfully'
        });
      }
    } catch (error) {
      console.error('Save workout error:', error);
    }
  };

  const handleToggleExerciseStatus = async (exerciseId, newStatus) => {
    try {
      console.log(`🏋️ Updating exercise status: ${exerciseId} -> ${newStatus} for customer ${selectedCustomer} on ${date}`);
      
      // Save status for this specific user and date
      const statusResult = await StorageService.saveExerciseStatus(selectedCustomer, exerciseId, date, newStatus);
      
      if (!statusResult.success) {
        throw new Error('Failed to save exercise status');
      }
      
      console.log('✅ Exercise status saved successfully:', statusResult.statusData);
      
      // Update local state first
      const updatedStatuses = {
        ...exerciseStatuses,
        [exerciseId]: {
          ...exerciseStatuses[exerciseId],
          status: newStatus,
          completedAt: newStatus === 'completed' ? new Date().toISOString() : null
        }
      };
      
      setExerciseStatuses(updatedStatuses);
      console.log('📊 Updated exercise statuses:', updatedStatuses);

      // Update workout completion immediately with the new statuses
      console.log('⏰ Triggering workout completion update with updated statuses...');
      await updateWorkoutCompletionStatus(updatedStatuses);

      Toast.show({
        type: 'success',
        text1: 'Status Updated',
        text2: `Exercise marked as ${newStatus}`
      });
    } catch (error) {
      console.error('Toggle exercise status error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to update exercise status'
      });
    }
  };

  const verifyWorkoutSaved = async () => {
    try {
      console.log('🔍 Verifying workout data in storage...');
      const savedWorkout = await StorageService.getWorkout(selectedCustomer, date);
      console.log('💾 Saved workout data:', savedWorkout);
      
      if (savedWorkout) {
        console.log(`✅ Workout found with ${savedWorkout.completionPercentage || 0}% completion`);
        console.log(`📊 Workout status: ${savedWorkout.status || 'unknown'}`);
        console.log(`🏋️ Exercises count: ${savedWorkout.exercises?.length || 0}`);
      } else {
        console.log('❌ No workout found in storage');
      }
    } catch (error) {
      console.error('❌ Error verifying workout:', error);
    }
  };

  const updateWorkoutCompletionStatus = async (updatedStatuses = null) => {
    try {
      // Use provided statuses or current state
      const currentStatuses = updatedStatuses || exerciseStatuses;
      
      // Reload exercises to ensure we have the latest data
      const currentExercises = await StorageService.getAllExercisesForCustomer(selectedCustomer);
      const activeExercises = currentExercises.filter(e => currentStatuses[e.id]?.status !== 'removed');
      const completedExercises = activeExercises.filter(e => currentStatuses[e.id]?.status === 'completed');
      
      console.log(`📊 Workout completion calculation:
        - Total active exercises: ${activeExercises.length}
        - Completed exercises: ${completedExercises.length}
        - Exercise statuses:`, currentStatuses);
      
      const completionPercentage = activeExercises.length > 0 
        ? Math.round((completedExercises.length / activeExercises.length) * 100) 
        : 0;

      const workoutStatus = completionPercentage === 100 ? 'completed' : 
                           completionPercentage > 0 ? 'in_progress' : 'pending';

      // Create a comprehensive workout object with all necessary data
      const updatedWorkout = {
        customerId: selectedCustomer,
        date: date,
        exercises: activeExercises.map(exercise => ({
          ...exercise,
          status: currentStatuses[exercise.id]?.status || 'pending',
          completedAt: currentStatuses[exercise.id]?.completedAt || null
        })),
        completionPercentage: completionPercentage,
        status: workoutStatus,
        notes: workout?.notes || '',
        createdAt: workout?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      console.log(`💾 Saving workout with ${completionPercentage}% completion, status: ${workoutStatus}`);

      // Save to storage with explicit success check
      const result = await StorageService.saveWorkout(selectedCustomer, date, updatedWorkout);
      
      if (result.success) {
        setWorkout(updatedWorkout);
        console.log(`✅ Workout saved successfully to storage with key: workout:${selectedCustomer}:${date}`);
        
        // Verify the workout was actually saved
        setTimeout(() => {
          verifyWorkoutSaved();
        }, 100);
        
        // Show user feedback for completion milestones
        if (completionPercentage === 100) {
          Toast.show({
            type: 'success',
            text1: '🎉 Workout Complete!',
            text2: 'All exercises completed successfully'
          });
        } else if (completionPercentage > 0) {
          Toast.show({
            type: 'info',
            text1: 'Progress Updated',
            text2: `${completionPercentage}% of workout completed`
          });
        }
      } else {
        console.error('❌ Failed to save workout:', result.error);
        Toast.show({
          type: 'error',
          text1: 'Save Error',
          text2: 'Failed to update workout status'
        });
      }
    } catch (error) {
      console.error('Update workout completion error:', error);
      Toast.show({
        type: 'error',
        text1: 'Update Error',
        text2: 'Failed to calculate workout completion'
      });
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

      // Save to appropriate storage (common or user-specific)
      if (newExercise.isCommon) {
        await StorageService.saveCommonExercise(exercise);
      } else {
        await StorageService.saveUserExercise(selectedCustomer, exercise);
      }

      // Set initial status as pending for this user and date
      await StorageService.saveExerciseStatus(selectedCustomer, exercise.id, date, 'pending');

      // Reload exercises and statuses
      await loadAvailableExercises();
      await loadExerciseStatuses();
      
      // Update workout completion status
      setTimeout(() => {
        updateWorkoutCompletionStatus();
      }, 100);

      setNewExercise({ name: '', sets: '', reps: '', weight: '', isCommon: false });
      setShowAddExercise(false);

      Toast.show({
        type: 'success',
        text1: 'Exercise Added',
        text2: `${exercise.name} added to ${newExercise.isCommon ? 'common' : 'personal'} exercises`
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
    const exercise = availableExercises.find(e => e.id === exerciseId);
    if (!exercise) return;

    Alert.alert(
      'Delete Exercise',
      `Are you sure you want to delete "${exercise.name}"? This will remove it from ${exercise.type === 'common' ? 'common exercises' : 'your personal exercises'}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Note: In a real app, you might want to keep the exercise but just remove it from this workout
              // For now, we'll just remove the status for this user/date
              await StorageService.saveExerciseStatus(selectedCustomer, exerciseId, date, 'removed');
              await loadExerciseStatuses();
              
              Toast.show({
                type: 'success',
                text1: 'Exercise Removed',
                text2: 'Exercise removed from today\'s workout'
              });
            } catch (error) {
              console.error('Delete exercise error:', error);
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to remove exercise'
              });
            }
          }
        }
      ]
    );
  };

  if (!selectedCustomer) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.emptyText, { color: colors.text }]}>No customers available</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {moment(date).format('MMM D, YYYY')}
          </Text>
        </View>
        <TouchableOpacity onPress={handleSaveWorkout} style={styles.saveButton}>
          <Icon name="content-save" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Customer</Text>
          <View style={[styles.pickerContainer, { backgroundColor: colors.background }]}>
            <Picker
              selectedValue={selectedCustomer}
              onValueChange={setSelectedCustomer}
              style={[styles.picker, { color: colors.text }]}
              dropdownIconColor={colors.text}
            >
              {customers.map((c) => (
                <Picker.Item key={c.id} label={c.name} value={c.id} />
              ))}
            </Picker>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Exercises ({availableExercises.filter(e => exerciseStatuses[e.id]?.status !== 'removed').length})
            </Text>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: colors.primary }]}
              onPress={() => setShowAddExercise(true)}
            >
              <Icon name="plus" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          {availableExercises.filter(e => exerciseStatuses[e.id]?.status !== 'removed').length > 0 ? (
            availableExercises
              .filter(e => exerciseStatuses[e.id]?.status !== 'removed')
              .map((exercise) => {
                const status = exerciseStatuses[exercise.id]?.status || 'pending';
                return (
                  <View key={exercise.id} style={[styles.exerciseCard, { backgroundColor: colors.background }]}>
                    <View style={styles.exerciseHeader}>
                      <View style={styles.exerciseInfo}>
                        <View style={styles.exerciseNameRow}>
                          <Text style={[styles.exerciseName, { color: colors.text }]}>{exercise.name}</Text>
                          <View style={[styles.exerciseTypeBadge, { 
                            backgroundColor: exercise.type === 'common' ? '#3b82f620' : '#8b5cf620' 
                          }]}>
                            <Text style={[styles.exerciseTypeText, { 
                              color: exercise.type === 'common' ? '#3b82f6' : '#8b5cf6' 
                            }]}>
                              {exercise.type === 'common' ? 'Common' : 'Personal'}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.exerciseDetails, { color: colors.text + '80' }]}>
                          {exercise.sets} sets × {exercise.reps} reps
                          {exercise.weight > 0 && ` @ ${exercise.weight}kg`}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDeleteExercise(exercise.id)}
                      >
                        <Icon name="delete" size={20} color="#f95f5f" />
                      </TouchableOpacity>
                    </View>
                    <View style={styles.exerciseStatusButtons}>
                      {['pending', 'completed', 'skipped'].map((statusOption) => (
                        <TouchableOpacity
                          key={statusOption}
                          style={[
                            styles.statusChip,
                            {
                              backgroundColor: status === statusOption
                                ? (statusOption === 'completed' ? '#4FAE5A' : statusOption === 'pending' ? '#ffc74f' : '#f95f5f')
                                : colors.background
                            }
                          ]}
                          onPress={() => handleToggleExerciseStatus(exercise.id, statusOption)}
                        >
                          <Text
                            style={[
                              styles.statusChipText,
                              { color: status === statusOption ? '#fff' : colors.text }
                            ]}
                          >
                            {statusOption.charAt(0).toUpperCase() + statusOption.slice(1)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                );
              })
          ) : (
            <View style={styles.emptyExercises}>
              <Icon name="dumbbell" size={48} color={colors.text + '40'} />
              <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
                No exercises added yet
              </Text>
            </View>
          )}
        </View>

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

              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setNewExercise({ ...newExercise, isCommon: !newExercise.isCommon })}
              >
                <View style={[styles.checkbox, { 
                  backgroundColor: newExercise.isCommon ? colors.primary : colors.background,
                  borderColor: colors.primary 
                }]}>
                  {newExercise.isCommon && <Icon name="check" size={16} color="#fff" />}
                </View>
                <Text style={[styles.checkboxLabel, { color: colors.text }]}>
                  Add as common exercise (available for all customers)
                </Text>
              </TouchableOpacity>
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
  saveButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  section: {
    marginHorizontal: 20,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerContainer: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  exerciseCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  exerciseTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  exerciseTypeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  exerciseDetails: {
    fontSize: 14,
    marginBottom: 8,
  },
  deleteButton: {
    padding: 4,
  },
  exerciseStatusButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyExercises: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 12,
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
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkboxLabel: {
    fontSize: 14,
    flex: 1,
  },
});

export default DayWorkoutScreen;
