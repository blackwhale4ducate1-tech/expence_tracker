import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useApp } from '../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../theme/theme';

const { width } = Dimensions.get('window');

const CustomModal = ({
  visible,
  onClose,
  type = 'info', // 'success', 'error', 'warning', 'info', 'confirm'
  title,
  message,
  confirmText = 'OK',
  cancelText = 'Cancel',
  onConfirm,
  showCancel = false,
}) => {
  const { theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  const getIconAndColor = () => {
    switch (type) {
      case 'success':
        return { icon: 'check-circle', color: colors.success };
      case 'error':
        return { icon: 'error', color: colors.error };
      case 'warning':
        return { icon: 'warning', color: colors.warning };
      case 'confirm':
        return { icon: 'help', color: colors.primary };
      default:
        return { icon: 'info', color: colors.info };
    }
  };

  const { icon, color } = getIconAndColor();

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
    } else {
      onClose();
    }
  };

  const styles = StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    container: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: spacing.xl,
      marginHorizontal: spacing.lg,
      maxWidth: width - 64,
      minWidth: width * 0.7,
      ...elevation.level3,
    },
    iconContainer: {
      alignItems: 'center',
      marginBottom: spacing.lg,
    },
    title: {
      ...typography.titleLarge,
      fontWeight: '600',
      color: colors.onSurface,
      textAlign: 'center',
      marginBottom: spacing.md,
    },
    message: {
      ...typography.bodyLarge,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 24,
      marginBottom: spacing.xl,
    },
    buttonContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: spacing.md,
    },
    button: {
      flex: 1,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 48,
    },
    primaryButton: {
      backgroundColor: colors.primary,
    },
    secondaryButton: {
      backgroundColor: colors.surfaceVariant,
      borderWidth: 1,
      borderColor: colors.outline,
    },
    primaryButtonText: {
      ...typography.labelLarge,
      fontWeight: '600',
      color: colors.onPrimary,
    },
    secondaryButtonText: {
      ...typography.labelLarge,
      fontWeight: '600',
      color: colors.onSurfaceVariant,
    },
    singleButton: {
      backgroundColor: colors.primary,
    },
    singleButtonText: {
      ...typography.labelLarge,
      fontWeight: '600',
      color: colors.onPrimary,
    },
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.iconContainer}>
            <Icon name={icon} size={48} color={color} />
          </View>
          
          {title && <Text style={styles.title}>{title}</Text>}
          
          {message && <Text style={styles.message}>{message}</Text>}
          
          <View style={styles.buttonContainer}>
            {showCancel && (
              <TouchableOpacity
                style={[styles.button, styles.secondaryButton]}
                onPress={onClose}
              >
                <Text style={styles.secondaryButtonText}>{cancelText}</Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity
              style={[
                styles.button,
                showCancel ? styles.primaryButton : styles.singleButton
              ]}
              onPress={handleConfirm}
            >
              <Text style={
                showCancel ? styles.primaryButtonText : styles.singleButtonText
              }>
                {confirmText}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default CustomModal;
