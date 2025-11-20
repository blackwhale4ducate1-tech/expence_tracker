import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  Modal,
  Dimensions
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import StorageService from '../services/StorageService';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';
import { Picker } from '@react-native-picker/picker';
import moment from 'moment';

const { width } = Dimensions.get('window');

const FineManagementScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const [customers, setCustomers] = useState([]);
  const [fines, setFines] = useState([]);
  const [showAddFine, setShowAddFine] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(moment().format('YYYY-MM'));
  const [loading, setLoading] = useState(false);
  
  const [newFine, setNewFine] = useState({
    customerId: '',
    amount: '',
    reason: 'Late Arrival',
    date: moment().format('YYYY-MM-DD'),
    isPaid: false,
    notes: ''
  });

  const fineReasons = [
    'Late Arrival',
    'Missed Session',
    'Equipment Damage',
    'Dress Code Violation',
    'Behavioral Issue',
    'Other'
  ];

  useEffect(() => {
    loadData();
  }, [selectedMonth]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation, selectedMonth]);

  const loadData = async () => {
    setLoading(true);
    try {
      const customerList = await StorageService.getAllCustomers();
      setCustomers(customerList);

      if (!newFine.customerId && customerList.length > 0) {
        setNewFine(prev => ({ ...prev, customerId: customerList[0].id }));
      }

      await loadFines();
    } catch (error) {
      console.error('Load data error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load data'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadFines = async () => {
    try {
      const startDate = `${selectedMonth}-01`;
      const endDate = moment(selectedMonth).endOf('month').format('YYYY-MM-DD');
      
      console.log(`💰 Loading fines for ${selectedMonth} (${startDate} to ${endDate})`);
      console.log(`👥 Customers available: ${customers.length}`);
      
      const allFines = [];
      
      for (const customer of customers) {
        if (!customer || !customer.id) {
          console.log(`⚠️ Skipping invalid customer:`, customer);
          continue;
        }
        
        console.log(`💰 Loading fines for customer: ${customer.name} (${customer.id})`);
        
        const customerFines = await StorageService.getCustomerFinesInRange(customer.id, startDate, endDate);
        console.log(`💰 Found ${customerFines.length} fines for ${customer.name}`);
        
        const finesWithCustomer = customerFines.map(fine => ({
          ...fine,
          customerName: customer.name
        }));
        allFines.push(...finesWithCustomer);
      }

      // Sort by date (newest first)
      allFines.sort((a, b) => new Date(b.date) - new Date(a.date));
      setFines(allFines);
      
      console.log(`📋 Total fines loaded: ${allFines.length} for ${selectedMonth}`);
      console.log(`💰 Fine details:`, allFines);
    } catch (error) {
      console.error('❌ Load fines error:', error);
      setFines([]);
    }
  };

  const handleAddFine = async () => {
    if (!newFine.customerId) {
      Alert.alert('Error', 'Please select a customer');
      return;
    }

    if (!newFine.amount || parseFloat(newFine.amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid fine amount');
      return;
    }

    try {
      const fine = {
        id: Date.now().toString(),
        customerId: newFine.customerId,
        amount: parseFloat(newFine.amount),
        reason: newFine.reason,
        date: newFine.date,
        isPaid: newFine.isPaid,
        notes: newFine.notes.trim(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const result = await StorageService.saveFine(newFine.customerId, newFine.date, fine);
      
      if (result.success) {
        await loadFines();
        
        setNewFine({
          customerId: customers[0]?.id || '',
          amount: '',
          reason: 'Late Arrival',
          date: moment().format('YYYY-MM-DD'),
          isPaid: false,
          notes: ''
        });
        
        setShowAddFine(false);

        Toast.show({
          type: 'success',
          text1: 'Fine Added',
          text2: `₹${fine.amount} fine added successfully`
        });
      } else {
        throw new Error(result.error || 'Failed to save fine');
      }
    } catch (error) {
      console.error('Add fine error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to add fine'
      });
    }
  };

  const handleTogglePayment = async (fine) => {
    try {
      const updatedFine = {
        ...fine,
        isPaid: !fine.isPaid,
        paidAt: !fine.isPaid ? new Date().toISOString() : null,
        updatedAt: new Date().toISOString()
      };

      const result = await StorageService.saveFine(fine.customerId, fine.date, updatedFine);
      
      if (result.success) {
        await loadFines();
        
        Toast.show({
          type: 'success',
          text1: updatedFine.isPaid ? 'Payment Recorded' : 'Payment Removed',
          text2: `Fine marked as ${updatedFine.isPaid ? 'paid' : 'unpaid'}`
        });
      }
    } catch (error) {
      console.error('Toggle payment error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to update payment status'
      });
    }
  };

  const handleDeleteFine = (fine) => {
    Alert.alert(
      'Delete Fine',
      `Are you sure you want to delete this ₹${fine.amount} fine for ${fine.customerName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await StorageService.deleteFine(fine.customerId, fine.date, fine.id);
              await loadFines();
              
              Toast.show({
                type: 'success',
                text1: 'Fine Deleted',
                text2: 'Fine removed successfully'
              });
            } catch (error) {
              console.error('Delete fine error:', error);
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to delete fine'
              });
            }
          }
        }
      ]
    );
  };

  const getTotalFines = () => {
    return fines.reduce((sum, fine) => sum + (fine.amount || 0), 0);
  };

  const getPaidFines = () => {
    return fines.filter(f => f.isPaid).reduce((sum, fine) => sum + (fine.amount || 0), 0);
  };

  const getUnpaidFines = () => {
    return fines.filter(f => !f.isPaid).reduce((sum, fine) => sum + (fine.amount || 0), 0);
  };

  const FineCard = ({ fine }) => (
    <View style={[styles.fineCard, { backgroundColor: colors.card }]}>
      <View style={styles.fineHeader}>
        <View style={styles.fineInfo}>
          <Text style={[styles.customerName, { color: colors.text }]}>{fine.customerName}</Text>
          <Text style={[styles.fineReason, { color: colors.text + '80' }]}>{fine.reason}</Text>
          <Text style={[styles.fineDate, { color: colors.text + '60' }]}>
            {moment(fine.date).format('MMM DD, YYYY')}
          </Text>
          {fine.notes && (
            <Text style={[styles.fineNotes, { color: colors.text + '60' }]}>
              Note: {fine.notes}
            </Text>
          )}
        </View>
        
        <View style={styles.fineActions}>
          <Text style={[styles.fineAmount, { color: colors.primary }]}>
            ₹{fine.amount}
          </Text>
          
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.paymentButton, { 
                backgroundColor: fine.isPaid ? '#4FAE5A' : '#ffc74f' 
              }]}
              onPress={() => handleTogglePayment(fine)}
            >
              <Icon 
                name={fine.isPaid ? "check-circle" : "clock"} 
                size={16} 
                color="#fff" 
              />
              <Text style={styles.paymentButtonText}>
                {fine.isPaid ? 'Paid' : 'Unpaid'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDeleteFine(fine)}
            >
              <Icon name="delete" size={20} color="#f95f5f" />
            </TouchableOpacity>
          </View>
        </View>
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
          <Text style={[styles.headerTitle, { color: colors.text }]}>Fine Management</Text>
        </View>
        <TouchableOpacity onPress={() => setShowAddFine(true)} style={styles.addButton}>
          <Icon name="plus" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Month Selector */}
      <View style={[styles.monthSelector, { backgroundColor: colors.card }]}>
        <TouchableOpacity
          onPress={() => setSelectedMonth(moment(selectedMonth).subtract(1, 'month').format('YYYY-MM'))}
          style={styles.monthButton}
        >
          <Icon name="chevron-left" size={24} color={colors.text} />
        </TouchableOpacity>
        
        <Text style={[styles.monthText, { color: colors.text }]}>
          {moment(selectedMonth).format('MMMM YYYY')}
        </Text>
        
        <TouchableOpacity
          onPress={() => setSelectedMonth(moment(selectedMonth).add(1, 'month').format('YYYY-MM'))}
          style={styles.monthButton}
        >
          <Icon name="chevron-right" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Icon name="cash" size={24} color={colors.primary} />
          <Text style={[styles.summaryValue, { color: colors.text }]}>₹{getTotalFines()}</Text>
          <Text style={[styles.summaryLabel, { color: colors.text + '80' }]}>Total Fines</Text>
        </View>
        
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Icon name="check-circle" size={24} color="#4FAE5A" />
          <Text style={[styles.summaryValue, { color: colors.text }]}>₹{getPaidFines()}</Text>
          <Text style={[styles.summaryLabel, { color: colors.text + '80' }]}>Paid</Text>
        </View>
        
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Icon name="alert-circle" size={24} color="#f95f5f" />
          <Text style={[styles.summaryValue, { color: colors.text }]}>₹{getUnpaidFines()}</Text>
          <Text style={[styles.summaryLabel, { color: colors.text + '80' }]}>Unpaid</Text>
        </View>
      </View>

      {/* Fines List */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={[styles.loadingText, { color: colors.text }]}>Loading fines...</Text>
          </View>
        ) : fines.length > 0 ? (
          fines.map((fine, index) => (
            <FineCard key={`${fine.customerId}-${fine.date}-${index}`} fine={fine} />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Icon name="cash-off" size={64} color={colors.text + '40'} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Fines Found</Text>
            <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
              No fines recorded for {moment(selectedMonth).format('MMMM YYYY')}
            </Text>
          </View>
        )}
        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Add Fine Modal */}
      <Modal
        visible={showAddFine}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAddFine(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add Fine</Text>
              <TouchableOpacity onPress={() => setShowAddFine(false)}>
                <Icon name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Customer Selection */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Customer *</Text>
                <View style={[styles.pickerContainer, { backgroundColor: colors.background }]}>
                  <Picker
                    selectedValue={newFine.customerId}
                    onValueChange={(value) => setNewFine({ ...newFine, customerId: value })}
                    style={[styles.picker, { color: colors.text }]}
                  >
                    {customers.map((customer) => (
                      <Picker.Item key={customer.id} label={customer.name} value={customer.id} />
                    ))}
                  </Picker>
                </View>
              </View>

              {/* Amount */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Fine Amount (₹) *</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.background, color: colors.text }]}
                  value={newFine.amount}
                  onChangeText={(text) => setNewFine({ ...newFine, amount: text })}
                  placeholder="Enter amount"
                  keyboardType="numeric"
                  placeholderTextColor={colors.text + '60'}
                />
              </View>

              {/* Reason */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Reason</Text>
                <View style={[styles.pickerContainer, { backgroundColor: colors.background }]}>
                  <Picker
                    selectedValue={newFine.reason}
                    onValueChange={(value) => setNewFine({ ...newFine, reason: value })}
                    style={[styles.picker, { color: colors.text }]}
                  >
                    {fineReasons.map((reason) => (
                      <Picker.Item key={reason} label={reason} value={reason} />
                    ))}
                  </Picker>
                </View>
              </View>

              {/* Date */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Date</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.background, color: colors.text }]}
                  value={newFine.date}
                  onChangeText={(text) => setNewFine({ ...newFine, date: text })}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.text + '60'}
                />
              </View>

              {/* Notes */}
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Notes (Optional)</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea, { backgroundColor: colors.background, color: colors.text }]}
                  value={newFine.notes}
                  onChangeText={(text) => setNewFine({ ...newFine, notes: text })}
                  placeholder="Additional notes..."
                  multiline={true}
                  numberOfLines={3}
                  placeholderTextColor={colors.text + '60'}
                />
              </View>

              {/* Payment Status */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setNewFine({ ...newFine, isPaid: !newFine.isPaid })}
              >
                <View style={[styles.checkbox, { 
                  backgroundColor: newFine.isPaid ? colors.primary : colors.background,
                  borderColor: colors.primary 
                }]}>
                  {newFine.isPaid && <Icon name="check" size={16} color="#fff" />}
                </View>
                <Text style={[styles.checkboxLabel, { color: colors.text }]}>
                  Mark as paid
                </Text>
              </TouchableOpacity>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.background }]}
                onPress={() => setShowAddFine(false)}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                onPress={handleAddFine}
              >
                <Text style={[styles.modalButtonText, { color: '#fff' }]}>Add Fine</Text>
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
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginTop: 8,
  },
  monthButton: {
    padding: 8,
  },
  monthText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  summaryContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 8,
  },
  summaryLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  content: {
    flex: 1,
    marginTop: 16,
  },
  fineCard: {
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
  fineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  fineInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  fineReason: {
    fontSize: 14,
    marginBottom: 2,
  },
  fineDate: {
    fontSize: 12,
    marginBottom: 4,
  },
  fineNotes: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  fineActions: {
    alignItems: 'flex-end',
  },
  fineAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  paymentButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    padding: 4,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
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
    maxHeight: '90%',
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
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
  },
  picker: {
    height: 50,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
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

export default FineManagementScreen;
