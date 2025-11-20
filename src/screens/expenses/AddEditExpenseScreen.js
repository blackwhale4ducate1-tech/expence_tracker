import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../../theme/theme';
import expenseService from '../../services/ExpenseService';

const AddEditExpenseScreen = ({ navigation, route }) => {
  const { expense } = route.params || {};
  const isEditing = !!expense;
  
  const [formData, setFormData] = useState({
    amount: expense?.amount?.toString() || '',
    category: expense?.category || '',
    payment_method: expense?.payment_method || '',
    note: expense?.note || '',
    date: expense?.date || new Date().toISOString().split('T')[0],
  });
  
  const [categories, setCategories] = useState([
    { id: 1, name: 'Food', icon: '🍔' },
    { id: 2, name: 'Transport', icon: '🚌' },
    { id: 3, name: 'Shopping', icon: '🛍️' },
    { id: 4, name: 'Bills', icon: '🧾' },
    { id: 5, name: 'Entertainment', icon: '🎬' },
    { id: 6, name: 'Health', icon: '💊' },
    { id: 7, name: 'Education', icon: '🎓' },
    { id: 8, name: 'Other', icon: '📦' },
  ]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const { user, refreshDashboard, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  const paymentMethods = [
    { name: 'Cash', icon: 'payments' },
    { name: 'Credit Card', icon: 'credit-card' },
    { name: 'Debit Card', icon: 'credit-card' },
    { name: 'UPI', icon: 'qr-code-scanner' },
    { name: 'Net Banking', icon: 'account-balance' },
    { name: 'Wallet', icon: 'account-balance-wallet' },
    { name: 'Other', icon: 'more-horiz' },
  ];

  useEffect(() => {
    // categories are static for now to ensure reliability across sessions
  }, []);

  const handleSave = async () => {
    // Validation
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }
    
    if (!formData.category) {
      Alert.alert('Error', 'Please select a category');
      return;
    }
    
    if (!formData.payment_method) {
      Alert.alert('Error', 'Please select a payment method');
      return;
    }

    try {
      setLoading(true);

      // Map form fields to ExpenseService schema
      const mapped = {
        title: (formData.note && formData.note.trim()) || `${formData.category || 'General'} expense`,
        amount: parseFloat(formData.amount),
        date: formData.date,
        category: formData.category || 'Other',
        description: formData.note || '',
        paymentMethod: formData.payment_method || 'Cash',
      };

      if (isEditing && expense?.id) {
        const result = await expenseService.updateExpense(expense.id, mapped);
        if (!result.success) throw new Error(result.error || 'Failed to update');
        Alert.alert('Success', 'Expense updated successfully');
      } else {
        const result = await expenseService.addExpense(mapped);
        if (!result.success) throw new Error(result.error || 'Failed to add');
        Alert.alert('Success', 'Expense added successfully');
      }

      navigation.goBack();
    } catch (error) {
      console.error('Error saving expense:', error);
      Alert.alert('Error', 'Failed to save expense');
    } finally {
      setLoading(false);
    }
  };

  const CategoryModal = () => (
    <Modal
      visible={showCategoryModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowCategoryModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
              Select Category
            </Text>
            <TouchableOpacity
              onPress={() => setShowCategoryModal(false)}
              style={styles.closeButton}
            >
              <Icon name="close" size={24} color={colors.onSurface} />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={categories}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.modalItem,
                  formData.category === item.name && {
                    backgroundColor: colors.primaryContainer,
                  },
                ]}
                onPress={() => {
                  setFormData({ ...formData, category: item.name });
                  setShowCategoryModal(false);
                }}
              >
                <Text style={styles.categoryEmoji}>{item.icon}</Text>
                <Text style={[
                  styles.modalItemText,
                  {
                    color: formData.category === item.name
                      ? colors.onPrimaryContainer
                      : colors.onSurface,
                  },
                ]}>
                  {item.name}
                </Text>
                {formData.category === item.name && (
                  <Icon
                    name="check"
                    size={20}
                    color={colors.onPrimaryContainer}
                  />
                )}
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id.toString()}
          />
        </View>
      </View>
    </Modal>
  );

  const PaymentModal = () => (
    <Modal
      visible={showPaymentModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowPaymentModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.onSurface }]}>
              Select Payment Method
            </Text>
            <TouchableOpacity
              onPress={() => setShowPaymentModal(false)}
              style={styles.closeButton}
            >
              <Icon name="close" size={24} color={colors.onSurface} />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={paymentMethods}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.modalItem,
                  formData.payment_method === item.name && {
                    backgroundColor: colors.primaryContainer,
                  },
                ]}
                onPress={() => {
                  setFormData({ ...formData, payment_method: item.name });
                  setShowPaymentModal(false);
                }}
              >
                <Icon
                  name={item.icon}
                  size={24}
                  color={
                    formData.payment_method === item.name
                      ? colors.onPrimaryContainer
                      : colors.onSurfaceVariant
                  }
                />
                <Text style={[
                  styles.modalItemText,
                  {
                    color: formData.payment_method === item.name
                      ? colors.onPrimaryContainer
                      : colors.onSurface,
                  },
                ]}>
                  {item.name}
                </Text>
                {formData.payment_method === item.name && (
                  <Icon
                    name="check"
                    size={20}
                    color={colors.onPrimaryContainer}
                  />
                )}
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.name}
          />
        </View>
      </View>
    </Modal>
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
    content: {
      flex: 1,
      padding: spacing.lg,
    },
    section: {
      marginBottom: spacing.xl,
    },
    sectionTitle: {
      ...typography.titleMedium,
      color: colors.onSurface,
      fontWeight: '600',
      marginBottom: spacing.md,
    },
    inputContainer: {
      marginBottom: spacing.lg,
    },
    label: {
      ...typography.labelLarge,
      color: colors.onSurface,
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
    selector: {
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      minHeight: 48,
    },
    selectorText: {
      ...typography.bodyLarge,
      color: colors.onSurface,
    },
    selectorPlaceholder: {
      ...typography.bodyLarge,
      color: colors.onSurfaceVariant,
    },
    amountContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceVariant,
      borderRadius: 12,
      paddingHorizontal: spacing.md,
      minHeight: 48,
    },
    currencySymbol: {
      ...typography.titleLarge,
      color: colors.onSurface,
      fontWeight: '600',
      marginRight: spacing.sm,
    },
    amountInput: {
      flex: 1,
      ...typography.titleLarge,
      color: colors.onSurface,
      fontWeight: '600',
    },
    saveButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: spacing.md,
      alignItems: 'center',
      marginTop: spacing.xl,
      ...elevation.level2,
    },
    saveButtonDisabled: {
      backgroundColor: colors.outline,
    },
    saveButtonText: {
      ...typography.labelLarge,
      color: colors.onPrimary,
      fontWeight: '600',
    },
    // Modal styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'flex-end',
    },
    modalContent: {
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      maxHeight: '70%',
      ...elevation.level5,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: colors.outline,
    },
    modalTitle: {
      ...typography.titleLarge,
      fontWeight: '600',
    },
    closeButton: {
      padding: spacing.xs,
    },
    modalItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
    categoryEmoji: {
      fontSize: 24,
      marginRight: spacing.md,
    },
    modalItemText: {
      ...typography.bodyLarge,
      flex: 1,
      marginLeft: spacing.md,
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
          {isEditing ? 'Edit Expense' : 'Add Expense'}
        </Text>
        <View style={styles.headerButton} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Amount */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Amount *</Text>
          <View style={styles.amountContainer}>
            <Text style={styles.currencySymbol}>$</Text>
            <TextInput
              style={styles.amountInput}
              value={formData.amount}
              onChangeText={(text) => setFormData({ ...formData, amount: text })}
              placeholder="0.00"
              placeholderTextColor={colors.onSurfaceVariant}
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* Category */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Category *</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowCategoryModal(true)}
          >
            <Text style={
              formData.category ? styles.selectorText : styles.selectorPlaceholder
            }>
              {formData.category || 'Select category'}
            </Text>
            <Icon name="keyboard-arrow-down" size={24} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        {/* Payment Method */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Payment Method *</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowPaymentModal(true)}
          >
            <Text style={
              formData.payment_method ? styles.selectorText : styles.selectorPlaceholder
            }>
              {formData.payment_method || 'Select payment method'}
            </Text>
            <Icon name="keyboard-arrow-down" size={24} color={colors.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        {/* Date */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Date</Text>
          <TextInput
            style={styles.input}
            value={formData.date}
            onChangeText={(text) => setFormData({ ...formData, date: text })}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.onSurfaceVariant}
          />
        </View>

        {/* Note */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Note</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={formData.note}
            onChangeText={(text) => setFormData({ ...formData, note: text })}
            placeholder="Add a note (optional)"
            placeholderTextColor={colors.onSurfaceVariant}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            loading && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={loading}
        >
          <Text style={styles.saveButtonText}>
            {loading ? 'Saving...' : isEditing ? 'Update Expense' : 'Add Expense'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modals */}
      <CategoryModal />
      <PaymentModal />
    </SafeAreaView>
  );
};

export default AddEditExpenseScreen;
