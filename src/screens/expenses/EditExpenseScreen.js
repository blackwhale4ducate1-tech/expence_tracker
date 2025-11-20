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
import DatePicker from 'react-native-date-picker';
import { useTheme } from '../../context/ThemeContext';
import expenseService from '../../services/ExpenseService';
import { format } from 'date-fns';

const EditExpenseScreen = ({ navigation, route }) => {
  const { expenseId } = route.params;
  
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    category: 'Other',
    description: '',
    paymentMethod: 'Cash',
  });
  
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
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
    textInputFocused: {
      borderColor: colors.inputFocused,
      backgroundColor: colors.surface,
    },
    textInputError: {
      borderColor: colors.error,
    },
    textInputMultiline: {
      minHeight: 80,
      textAlignVertical: 'top',
    },
    dateButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.inputBackground,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.inputBorder,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
    },
    dateButtonActive: {
      borderColor: colors.inputFocused,
      backgroundColor: colors.surface,
    },
    dateIcon: {
      marginRight: spacing.md,
    },
    dateText: {
      ...typography.input,
      color: colors.onBackground,
      flex: 1,
      fontSize: 16,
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
    paymentMethodContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    paymentMethodButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border,
      paddingVertical: spacing.lg,
      marginHorizontal: spacing.xs,
    },
    paymentMethodButtonActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primary + '20',
    },
    paymentMethodIcon: {
      marginRight: spacing.sm,
    },
    paymentMethodText: {
      ...typography.body2,
      color: colors.onSurface,
    },
    paymentMethodTextActive: {
      color: colors.primary,
      fontWeight: 'bold',
    },
    errorText: {
      ...typography.caption,
      color: colors.error,
      marginTop: spacing.xs,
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
    deleteButton: {
      flex: 1,
      backgroundColor: colors.error,
      borderRadius: 12,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      marginLeft: spacing.sm,
      ...getShadowStyle('small'),
    },
    deleteButtonText: {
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
    { name: 'Food', icon: 'restaurant' },
    { name: 'Transport', icon: 'directions-car' },
    { name: 'Shopping', icon: 'shopping-bag' },
    { name: 'Bills', icon: 'receipt' },
    { name: 'Entertainment', icon: 'movie' },
    { name: 'Health', icon: 'local-hospital' },
    { name: 'Education', icon: 'school' },
    { name: 'Other', icon: 'category' },
  ];

  const paymentMethods = [
    { name: 'Cash', icon: 'money' },
    { name: 'Card', icon: 'credit-card' },
    { name: 'Digital', icon: 'smartphone' },
  ];

  useEffect(() => {
    loadExpense();
  }, [expenseId]);

  const loadExpense = async () => {
    try {
      setIsLoading(true);
      console.log('Loading expense with ID:', expenseId);
      
      const result = await expenseService.getExpenseById(expenseId);
      
      if (result.success) {
        const expense = result.expense;
        console.log('Loaded expense:', expense);
        
        setFormData({
          title: expense.title,
          amount: expense.amount.toString(),
          date: expense.date,
          category: expense.category,
          description: expense.description || '',
          paymentMethod: expense.paymentMethod,
        });
      } else {
        console.error('Failed to load expense:', result.error);
        Alert.alert('Error', result.error, [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
      }
    } catch (error) {
      console.error('Error loading expense:', error);
      Alert.alert('Error', 'Failed to load expense details', [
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
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null,
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    if (!formData.amount.trim()) {
      newErrors.amount = 'Amount is required';
    } else if (isNaN(parseFloat(formData.amount)) || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Please enter a valid amount';
    }
    
    if (!formData.date) {
      newErrors.date = 'Date is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fill in all required fields correctly');
      return;
    }

    setIsSaving(true);
    
    try {
      console.log('Updating expense:', formData);
      
      const result = await expenseService.updateExpense(expenseId, {
        title: formData.title.trim(),
        amount: parseFloat(formData.amount),
        date: formData.date,
        category: formData.category,
        description: formData.description.trim(),
        paymentMethod: formData.paymentMethod,
      });
      
      if (result.success) {
        console.log('Expense updated successfully:', result.expense);
        Alert.alert(
          'Success', 
          'Expense updated successfully!',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else {
        console.error('Failed to update expense:', result.error);
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      console.error('Error updating expense:', error);
      Alert.alert('Error', 'Failed to update expense. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsSaving(true);
              const result = await expenseService.deleteExpense(expenseId);
              
              if (result.success) {
                Alert.alert(
                  'Success',
                  'Expense deleted successfully!',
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
              Alert.alert('Error', 'Failed to delete expense');
            } finally {
              setIsSaving(false);
            }
          }
        }
      ]
    );
  };

  const handleDateSelect = (date) => {
    handleInputChange('date', format(date, 'yyyy-MM-dd'));
    setShowDatePicker(false);
  };

  const formatDateDisplay = (dateString) => {
    try {
      return format(new Date(dateString), 'MMMM d, yyyy');
    } catch (error) {
      return dateString;
    }
  };

  const isFormValid = formData.title.trim() && 
                     formData.amount.trim() && 
                     !isNaN(parseFloat(formData.amount)) && 
                     parseFloat(formData.amount) > 0 &&
                     formData.date;

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading expense details...</Text>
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
          <Text style={styles.title}>Edit Expense</Text>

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
              placeholder="Enter expense title..."
              placeholderTextColor={colors.placeholder}
              maxLength={100}
            />
            {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
          </View>

          {/* Amount Input */}
          <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, styles.inputLabelRequired]}>
              Amount *
            </Text>
            <TextInput
              style={[
                styles.textInput,
                errors.amount && styles.textInputError
              ]}
              value={formData.amount}
              onChangeText={(text) => handleInputChange('amount', text)}
              placeholder="0.00"
              placeholderTextColor={colors.placeholder}
              keyboardType="decimal-pad"
              maxLength={10}
            />
            {errors.amount && <Text style={styles.errorText}>{errors.amount}</Text>}
          </View>

          {/* Date Input */}
          <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, styles.inputLabelRequired]}>
              Date *
            </Text>
            <TouchableOpacity
              style={[
                styles.dateButton,
                errors.date && styles.textInputError
              ]}
              onPress={() => setShowDatePicker(true)}
            >
              <Icon
                name="calendar-today"
                size={20}
                color={colors.onSurfaceVariant}
                style={styles.dateIcon}
              />
              <Text style={styles.dateText}>
                {formatDateDisplay(formData.date)}
              </Text>
            </TouchableOpacity>
            {errors.date && <Text style={styles.errorText}>{errors.date}</Text>}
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

          {/* Payment Method */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Payment Method</Text>
            <View style={styles.paymentMethodContainer}>
              {paymentMethods.map((method) => (
                <TouchableOpacity
                  key={method.name}
                  style={[
                    styles.paymentMethodButton,
                    formData.paymentMethod === method.name && styles.paymentMethodButtonActive,
                  ]}
                  onPress={() => handleInputChange('paymentMethod', method.name)}
                >
                  <Icon
                    name={method.icon}
                    size={18}
                    color={
                      formData.paymentMethod === method.name
                        ? colors.primary
                        : colors.onSurfaceVariant
                    }
                    style={styles.paymentMethodIcon}
                  />
                  <Text
                    style={[
                      styles.paymentMethodText,
                      formData.paymentMethod === method.name && styles.paymentMethodTextActive,
                    ]}
                  >
                    {method.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Description Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Description (Optional)</Text>
            <TextInput
              style={[styles.textInput, styles.textInputMultiline]}
              value={formData.description}
              onChangeText={(text) => handleInputChange('description', text)}
              placeholder="Add notes about this expense..."
              placeholderTextColor={colors.placeholder}
              multiline
              maxLength={200}
            />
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
              style={styles.deleteButton}
              onPress={handleDelete}
              disabled={isSaving}
            >
              <Text style={styles.deleteButtonText}>Delete</Text>
            </TouchableOpacity>
          </View>

          {/* Cancel Button */}
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
            disabled={isSaving}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Date Picker Modal */}
        <DatePicker
          modal
          open={showDatePicker}
          date={new Date(formData.date)}
          mode="date"
          onConfirm={handleDateSelect}
          onCancel={() => setShowDatePicker(false)}
          maximumDate={new Date()}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default EditExpenseScreen;
