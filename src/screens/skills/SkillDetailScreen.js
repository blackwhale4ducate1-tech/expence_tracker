import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';

const SkillDetailScreen = () => {
  const { colors, typography, spacing, createStyles } = useTheme();

  const styles = createStyles(({ colors, typography, spacing }) => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.xl,
    },
    text: {
      ...typography.h6,
      color: colors.onBackground,
      textAlign: 'center',
    },
  }));

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.text}>Skill Detail Screen</Text>
      <Text style={styles.text}>Coming Soon...</Text>
    </SafeAreaView>
  );
};

export default SkillDetailScreen;
