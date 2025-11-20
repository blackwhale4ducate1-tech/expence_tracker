import React, { useState } from 'react';
import { Modal, View, Text, TextInput, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import axios from 'axios';
import { BASE_URL } from '../env';
import { COLORS, FONTS } from '../constants';

export default function FieldManagerMessageModal({ visible, onClose, memberId, refreshList }) {
  const [message, setMessage] = useState('');

  const handleSave = async () => {
    try {
      const response = await axios.put(`${BASE_URL}/manager/message/${memberId}`, {
        fieldmanagermessage: message,
      });

      if (response.status === 200) {
        setMessage('');
        onClose();
        refreshList();  
      }
    } catch (error) {
      console.error('Error updating field manager message:', error);
    }
  };

  return (
    <Modal
      transparent={true}
      animationType="slide"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Add  Message</Text>
          <TextInput
            style={styles.textInput}
            multiline
            numberOfLines={4}
            placeholder="Enter message"
            value={message}
            onChangeText={setMessage}
          />
          <View style={styles.buttonContainer}>
            <Button mode="text" onPress={onClose} color={COLORS.primary}>
              Cancel
            </Button>
            <Button mode="text" onPress={handleSave} color={COLORS.primary}>
              Save
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '80%',
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: FONTS.bold,
    marginBottom: 10,
  },
  textInput: {
    width: '100%',
    height: 100,
    borderColor: COLORS.gray,
    borderWidth: 1,
    borderRadius: 5,
    padding: 10,
    textAlignVertical: 'top',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
});
