import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  RefreshControl,
  Alert,
  Image
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import StorageService from '../services/StorageService';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

const CustomersScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadCustomers();
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    filterCustomers();
  }, [searchQuery, customers]);

  const loadCustomers = async () => {
    try {
      const data = await StorageService.getAllCustomers();
      setCustomers(data);
      setFilteredCustomers(data);
    } catch (error) {
      console.error('Load customers error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load customers'
      });
    } finally {
      setLoading(false);
    }
  };

  const filterCustomers = () => {
    if (!searchQuery.trim()) {
      setFilteredCustomers(customers);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = customers.filter(customer =>
      customer.name.toLowerCase().includes(query) ||
      customer.contact.includes(query) ||
      (customer.email && customer.email.toLowerCase().includes(query))
    );
    setFilteredCustomers(filtered);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadCustomers();
    setRefreshing(false);
  }, []);

  const handleDeleteCustomer = (customer) => {
    Alert.alert(
      'Delete Customer',
      `Are you sure you want to delete ${customer.name}? This will also delete all their workout data, attendance records, and fines.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await StorageService.deleteCustomer(customer.id);
            if (result.success) {
              Toast.show({
                type: 'success',
                text1: 'Success',
                text2: 'Customer deleted successfully'
              });
              loadCustomers();
            } else {
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to delete customer'
              });
            }
          }
        }
      ]
    );
  };

  const renderCustomerItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.customerCard, { backgroundColor: colors.card }]}
      onPress={() => navigation.navigate('CustomerDetails', { customer: item })}
      activeOpacity={0.7}
    >
      <View style={styles.customerInfo}>
        {item.photo ? (
          <Image source={{ uri: item.photo }} style={styles.customerPhoto} />
        ) : (
          <View style={[styles.customerPhotoPlaceholder, { backgroundColor: colors.primary + '20' }]}>
            <Text style={[styles.customerInitial, { color: colors.primary }]}>
              {item.name.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        
        <View style={styles.customerDetails}>
          <Text style={[styles.customerName, { color: colors.text }]}>
            {item.name}
          </Text>
          <Text style={[styles.customerContact, { color: colors.text + '80' }]}>
            {item.contact}
          </Text>
          {item.membershipType && (
            <View style={[styles.membershipBadge, { backgroundColor: colors.primary + '20' }]}>
              <Text style={[styles.membershipText, { color: colors.primary }]}>
                {item.membershipType}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.customerActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('EditCustomer', { customer: item })}
        >
          <Icon name="pencil" size={20} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleDeleteCustomer(item)}
        >
          <Icon name="delete" size={20} color="#f95f5f" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="account-group" size={80} color={colors.text + '40'} />
      <Text style={[styles.emptyTitle, { color: colors.text }]}>
        No Customers Yet
      </Text>
      <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
        Add your first customer to get started
      </Text>
      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: colors.primary }]}
        onPress={() => navigation.navigate('AddCustomer')}
      >
        <Icon name="plus" size={24} color="#fff" />
        <Text style={styles.addButtonText}>Add Customer</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Customers
        </Text>
        <TouchableOpacity
          style={[styles.headerButton, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('AddCustomer')}
        >
          <Icon name="plus" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      {customers.length > 0 && (
        <View style={styles.searchContainer}>
          <View style={[styles.searchBar, { backgroundColor: colors.card }]}>
            <Icon name="magnify" size={24} color={colors.text + '60'} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search customers..."
              placeholderTextColor={colors.text + '60'}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Icon name="close" size={24} color={colors.text + '60'} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Customer List */}
      <FlatList
        data={filteredCustomers}
        renderItem={renderCustomerItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      />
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
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  headerButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  customerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  customerPhoto: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  customerPhotoPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customerInitial: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  customerDetails: {
    marginLeft: 16,
    flex: 1,
  },
  customerName: {
    fontSize: 18,
    fontWeight: '600',
  },
  customerContact: {
    fontSize: 14,
    marginTop: 4,
  },
  membershipBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  membershipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  customerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    marginTop: 24,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default CustomersScreen;
