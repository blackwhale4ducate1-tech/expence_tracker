import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import StorageService from '../services/StorageService';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';
import { launchImageLibrary } from 'react-native-image-picker';
import { Picker } from '@react-native-picker/picker';
import { generateId } from '../utils/helpers';

const AddEditCustomerScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const isEdit = route.params?.customer;
  const existingCustomer = route.params?.customer;

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    id: existingCustomer?.id || generateId(),
    name: existingCustomer?.name || '',
    contact: existingCustomer?.contact || '',
    email: existingCustomer?.email || '',
    membershipType: existingCustomer?.membershipType || 'Monthly',
    joinDate: existingCustomer?.joinDate || new Date().toISOString().split('T')[0],
    photo: existingCustomer?.photo || null,
    status: existingCustomer?.status || 'active'
  });

  const [errors, setErrors] = useState({});

  const membershipTypes = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly', 'Personal Training'];

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.contact.trim()) {
      newErrors.contact = 'Contact number is required';
    } else if (!/^\d{10}$/.test(formData.contact)) {
      newErrors.contact = 'Contact must be 10 digits';
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please fix the errors and try again'
      });
      return;
    }

    setLoading(true);

    try {
      const result = await StorageService.saveCustomer(formData);

      if (result.success) {
        Toast.show({
          type: 'success',
          text1: 'Success',
          text2: `Customer ${isEdit ? 'updated' : 'added'} successfully`
        });
        navigation.goBack();
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: result.error || 'Failed to save customer'
        });
      }
    } catch (error) {
      console.error('Save customer error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'An unexpected error occurred'
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePickImage = () => {
    const options = {
      mediaType: 'photo',
      quality: 0.7,
      maxWidth: 500,
      maxHeight: 500,
    };

    launchImageLibrary(options, (response) => {
      if (response.didCancel) {
        return;
      }

      if (response.errorCode) {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'Failed to pick image'
        });
        return;
      }

      if (response.assets && response.assets[0]) {
        setFormData({ ...formData, photo: response.assets[0].uri });
      }
    });
  };

  const InputField = ({ label, value, onChangeText, placeholder, error, keyboardType, multiline }) => (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          { backgroundColor: colors.card, color: colors.text, borderColor: error ? '#f95f5f' : colors.border },
          multiline && styles.multilineInput
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text + '60'}
        keyboardType={keyboardType}
        multiline={multiline}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {isEdit ? 'Edit Customer' : 'Add Customer'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Photo Section */}
          <View style={styles.photoSection}>
            <TouchableOpacity
              style={[styles.photoContainer, { backgroundColor: colors.card }]}
              onPress={handlePickImage}
            >
              {formData.photo ? (
                <Image source={{ uri: formData.photo }} style={styles.photo} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Icon name="camera" size={40} color={colors.text + '60'} />
                  <Text style={[styles.photoText, { color: colors.text + '60' }]}>
                    Add Photo
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Form Fields */}
          <View style={styles.form}>
            <InputField
              label="Full Name *"
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              placeholder="Enter customer name"
              error={errors.name}
            />

            <InputField
              label="Contact Number *"
              value={formData.contact}
              onChangeText={(text) => setFormData({ ...formData, contact: text })}
              placeholder="Enter 10-digit number"
              keyboardType="phone-pad"
              error={errors.contact}
            />

            <InputField
              label="Email"
              value={formData.email}
              onChangeText={(text) => setFormData({ ...formData, email: text })}
              placeholder="Enter email address"
              keyboardType="email-address"
              error={errors.email}
            />

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Membership Type</Text>
              <View style={[styles.pickerContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Picker
                  selectedValue={formData.membershipType}
                  onValueChange={(value) => setFormData({ ...formData, membershipType: value })}
                  style={[styles.picker, { color: colors.text }]}
                  dropdownIconColor={colors.text}
                >
                  {membershipTypes.map((type) => (
                    <Picker.Item key={type} label={type} value={type} />
                  ))}
                </Picker>
              </View>
            </View>

            <InputField
              label="Join Date"
              value={formData.joinDate}
              onChangeText={(text) => setFormData({ ...formData, joinDate: text })}
              placeholder="YYYY-MM-DD"
            />

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Status</Text>
              <View style={styles.statusButtons}>
                <TouchableOpacity
                  style={[
                    styles.statusButton,
                    { backgroundColor: formData.status === 'active' ? '#4FAE5A' : colors.card }
                  ]}
                  onPress={() => setFormData({ ...formData, status: 'active' })}
                >
                  <Text style={[styles.statusButtonText, { color: formData.status === 'active' ? '#fff' : colors.text }]}>
                    Active
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.statusButton,
                    { backgroundColor: formData.status === 'inactive' ? '#f95f5f' : colors.card }
                  ]}
                  onPress={() => setFormData({ ...formData, status: 'inactive' })}
                >
                  <Text style={[styles.statusButtonText, { color: formData.status === 'inactive' ? '#fff' : colors.text }]}>
                    Inactive
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.bottomPadding} />
        </ScrollView>

        {/* Save Button */}
        <View style={[styles.footer, { backgroundColor: colors.card }]}>
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: colors.primary }]}
            onPress={handleSave}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Icon name="check" size={24} color="#fff" />
                <Text style={styles.saveButtonText}>
                  {isEdit ? 'Update Customer' : 'Add Customer'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  photoSection: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  photoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoText: {
    fontSize: 12,
    marginTop: 8,
  },
  form: {
    paddingHorizontal: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  multilineInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#f95f5f',
    fontSize: 12,
    marginTop: 4,
  },
  pickerContainer: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  statusButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  statusButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  bottomPadding: {
    height: 100,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  saveButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default AddEditCustomerScreen;
