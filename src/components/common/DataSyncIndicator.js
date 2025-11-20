import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../context/ThemeContext';
import { persistenceVerification } from '../../utils/persistenceVerification';

const DataSyncIndicator = ({ serviceName, onPress }) => {
  const [lastSync, setLastSync] = useState(null);
  const [isOnline, setIsOnline] = useState(true);
  const { colors, typography, spacing } = useTheme();

  useEffect(() => {
    updateSyncTime();
  }, []);

  const updateSyncTime = () => {
    setLastSync(new Date());
  };

  const handlePress = async () => {
    if (onPress) {
      onPress();
    } else if (__DEV__) {
      // In development, show storage status
      await persistenceVerification.logStorageStatus();
    }
  };

  const formatSyncTime = (date) => {
    if (!date) return 'Never';
    
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return date.toLocaleDateString();
  };

  const styles = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      backgroundColor: colors.surface,
      borderRadius: 6,
      marginBottom: spacing.xs,
    },
    icon: {
      marginRight: spacing.xs,
    },
    text: {
      ...typography.caption,
      color: colors.onSurfaceVariant,
      fontSize: 11,
    },
    serviceName: {
      fontWeight: '600',
      color: colors.onSurface,
    },
  });

  if (!__DEV__) {
    return null; // Hide in production
  }

  return (
    <TouchableOpacity style={styles.container} onPress={handlePress}>
      <Icon
        name={isOnline ? 'cloud-done' : 'cloud-off'}
        size={12}
        color={isOnline ? colors.success : colors.error}
        style={styles.icon}
      />
      <Text style={styles.text}>
        <Text style={styles.serviceName}>{serviceName}</Text>
        {' • '}
        {formatSyncTime(lastSync)}
      </Text>
    </TouchableOpacity>
  );
};

export default DataSyncIndicator;
