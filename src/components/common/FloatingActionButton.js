import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Modal,
  Text,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, components, elevation } from '../../theme/theme';

const FloatingActionButton = ({ navigation }) => {
  const { theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;
  
  const [isOpen, setIsOpen] = useState(false);
  const [animation] = useState(new Animated.Value(0));

  const toggleMenu = () => {
    const toValue = isOpen ? 0 : 1;
    
    Animated.spring(animation, {
      toValue,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
    
    setIsOpen(!isOpen);
  };

  const handleAction = (action) => {
    setIsOpen(false);
    Animated.spring(animation, {
      toValue: 0,
      useNativeDriver: true,
    }).start();

    // Navigate based on action
    switch (action) {
      case 'expense':
        navigation.navigate('AddExpense');
        break;
      case 'note':
        navigation.navigate('AddNote');
        break;
      case 'skill':
        navigation.navigate('AddSkill');
        break;
    }
  };

  const rotation = animation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg'],
  });

  const opacity = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const scale = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const translateY1 = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -70],
  });

  const translateY2 = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -130],
  });

  const translateY3 = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -190],
  });

  const styles = StyleSheet.create({
    container: {
      position: 'absolute',
      bottom: 20,
      right: 20,
      alignItems: 'center',
    },
    fab: {
      width: 56,
      height: 56,
      borderRadius: 16,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      ...elevation.level3,
    },
    actionButton: {
      position: 'absolute',
      width: 48,
      height: 48,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      ...elevation.level2,
    },
    expenseButton: {
      backgroundColor: colors.error,
    },
    noteButton: {
      backgroundColor: colors.warning,
    },
    skillButton: {
      backgroundColor: colors.success,
    },
    backdrop: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.3)',
    },
    labelContainer: {
      position: 'absolute',
      right: 60,
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 8,
      ...elevation.level1,
    },
    labelText: {
      color: colors.onSurface,
      fontSize: 12,
      fontWeight: '500',
    },
  });

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <Modal
          transparent
          visible={isOpen}
          animationType="fade"
          onRequestClose={() => setIsOpen(false)}
        >
          <Pressable style={styles.backdrop} onPress={() => setIsOpen(false)} />
        </Modal>
      )}

      <View style={styles.container}>
        {/* Action Buttons */}
        <Animated.View
          style={[
            styles.actionButton,
            styles.skillButton,
            {
              opacity,
              transform: [
                { scale },
                { translateY: translateY3 },
              ],
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.actionButton, styles.skillButton]}
            onPress={() => handleAction('skill')}
            activeOpacity={0.8}
          >
            <Icon name="psychology" size={24} color={colors.onSuccess} />
          </TouchableOpacity>
          <Animated.View
            style={[
              styles.labelContainer,
              {
                opacity,
                transform: [{ translateY: translateY3 }],
              },
            ]}
          >
            <Text style={styles.labelText}>Add Skill</Text>
          </Animated.View>
        </Animated.View>

        <Animated.View
          style={[
            styles.actionButton,
            styles.noteButton,
            {
              opacity,
              transform: [
                { scale },
                { translateY: translateY2 },
              ],
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.actionButton, styles.noteButton]}
            onPress={() => handleAction('note')}
            activeOpacity={0.8}
          >
            <Icon name="note-add" size={24} color={colors.onWarning} />
          </TouchableOpacity>
          <Animated.View
            style={[
              styles.labelContainer,
              {
                opacity,
                transform: [{ translateY: translateY2 }],
              },
            ]}
          >
            <Text style={styles.labelText}>Add Note</Text>
          </Animated.View>
        </Animated.View>

        <Animated.View
          style={[
            styles.actionButton,
            styles.expenseButton,
            {
              opacity,
              transform: [
                { scale },
                { translateY: translateY1 },
              ],
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.actionButton, styles.expenseButton]}
            onPress={() => handleAction('expense')}
            activeOpacity={0.8}
          >
            <Icon name="add-shopping-cart" size={24} color={colors.onError} />
          </TouchableOpacity>
          <Animated.View
            style={[
              styles.labelContainer,
              {
                opacity,
                transform: [{ translateY: translateY1 }],
              },
            ]}
          >
            <Text style={styles.labelText}>Add Expense</Text>
          </Animated.View>
        </Animated.View>

        {/* Main FAB */}
        <TouchableOpacity
          style={styles.fab}
          onPress={toggleMenu}
          activeOpacity={0.8}
        >
          <Animated.View style={{ transform: [{ rotate: rotation }] }}>
            <Icon name="add" size={28} color={colors.onPrimary} />
          </Animated.View>
        </TouchableOpacity>
      </View>
    </>
  );
};

export default FloatingActionButton;
