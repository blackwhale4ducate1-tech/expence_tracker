import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useApp } from '../../context/AppContext';
import { lightTheme, darkTheme, typography, spacing, elevation } from '../../theme/theme';

const ProfileScreen = ({ navigation }) => {
  const { user, logout, toggleTheme, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;
  const [isDarkMode, setIsDarkMode] = useState(theme === 'dark');

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            const result = await logout();
            if (result.success) {
              // Navigation will be handled by the auth context
            } else {
              Alert.alert('Error', 'Failed to logout');
            }
          },
        },
      ]
    );
  };

  const handleThemeToggle = async () => {
    setIsDarkMode(!isDarkMode);
    await toggleTheme();
  };

  const ProfileItem = ({ icon, title, subtitle, onPress, rightComponent }) => (
    <TouchableOpacity
      style={[styles.profileItem, { backgroundColor: colors.surface }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.profileItemLeft}>
        <View style={[styles.profileItemIcon, { backgroundColor: colors.primaryContainer }]}>
          <Icon name={icon} size={24} color={colors.onPrimaryContainer} />
        </View>
        <View style={styles.profileItemText}>
          <Text style={[styles.profileItemTitle, { color: colors.onSurface }]}>
            {title}
          </Text>
          {subtitle && (
            <Text style={[styles.profileItemSubtitle, { color: colors.onSurfaceVariant }]}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      {rightComponent || (onPress && (
        <Icon name="chevron-right" size={24} color={colors.onSurfaceVariant} />
      ))}
    </TouchableOpacity>
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      backgroundColor: colors.surface,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      ...elevation.level1,
    },
    title: {
      ...typography.headlineSmall,
      color: colors.onSurface,
      fontWeight: '600',
      textAlign: 'center',
    },
    content: {
      flex: 1,
    },
    profileHeader: {
      alignItems: 'center',
      paddingVertical: spacing.xl,
      backgroundColor: colors.surface,
      marginBottom: spacing.lg,
    },
    avatar: {
      width: 100,
      height: 100,
      borderRadius: 50,
      backgroundColor: colors.primaryContainer,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    avatarImage: {
      width: 100,
      height: 100,
      borderRadius: 50,
    },
    userName: {
      ...typography.headlineSmall,
      color: colors.onSurface,
      fontWeight: '600',
      marginBottom: spacing.xs,
    },
    userEmail: {
      ...typography.bodyLarge,
      color: colors.onSurfaceVariant,
    },
    editProfileButton: {
      marginTop: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      backgroundColor: colors.primaryContainer,
      borderRadius: 20,
    },
    editProfileText: {
      ...typography.labelLarge,
      color: colors.onPrimaryContainer,
      fontWeight: '600',
    },
    section: {
      marginBottom: spacing.lg,
    },
    sectionTitle: {
      ...typography.titleMedium,
      color: colors.onSurface,
      fontWeight: '600',
      paddingHorizontal: spacing.lg,
      marginBottom: spacing.md,
    },
    profileItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      marginHorizontal: spacing.lg,
      marginVertical: spacing.xs,
      borderRadius: 12,
      ...elevation.level1,
    },
    profileItemLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    profileItemIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
    },
    profileItemText: {
      flex: 1,
    },
    profileItemTitle: {
      ...typography.bodyLarge,
      fontWeight: '500',
    },
    profileItemSubtitle: {
      ...typography.bodyMedium,
      marginTop: 2,
    },
    logoutButton: {
      backgroundColor: colors.errorContainer,
      marginHorizontal: spacing.lg,
      marginVertical: spacing.lg,
      paddingVertical: spacing.md,
      borderRadius: 12,
      alignItems: 'center',
      ...elevation.level1,
    },
    logoutText: {
      ...typography.labelLarge,
      color: colors.onErrorContainer,
      fontWeight: '600',
    },
    version: {
      ...typography.bodySmall,
      color: colors.onSurfaceVariant,
      textAlign: 'center',
      marginBottom: spacing.lg,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            {user?.photo ? (
              <Image source={{ uri: user.photo }} style={styles.avatarImage} />
            ) : (
              <Icon name="person" size={50} color={colors.onPrimaryContainer} />
            )}
          </View>
          <Text style={styles.userName}>{user?.name || 'User'}</Text>
          <Text style={styles.userEmail}>{user?.email || 'user@example.com'}</Text>
          <TouchableOpacity
            style={styles.editProfileButton}
            onPress={() => navigation.navigate('EditProfile')}
          >
            <Text style={styles.editProfileText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          
          <ProfileItem
            icon="person"
            title="Personal Information"
            subtitle="Update your name, email, and photo"
            onPress={() => navigation.navigate('EditProfile')}
          />
          
          <ProfileItem
            icon="lock"
            title="Change Password"
            subtitle="Update your account password"
            onPress={() => navigation.navigate('ChangePassword')}
          />
        </View>

        {/* Preferences Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          
          <ProfileItem
            icon="dark-mode"
            title="Dark Mode"
            subtitle={`Currently using ${theme} theme`}
            rightComponent={
              <Switch
                value={isDarkMode}
                onValueChange={handleThemeToggle}
                trackColor={{ false: colors.outline, true: colors.primary }}
                thumbColor={isDarkMode ? colors.onPrimary : colors.onSurface}
              />
            }
          />
          
          <ProfileItem
            icon="notifications"
            title="Notifications"
            subtitle="Manage your notification preferences"
            onPress={() => Alert.alert('Coming Soon', 'Notification settings will be available in a future update')}
          />
          
          <ProfileItem
            icon="language"
            title="Language"
            subtitle="English (US)"
            onPress={() => Alert.alert('Coming Soon', 'Language settings will be available in a future update')}
          />
        </View>

        {/* Data Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data</Text>
          
          <ProfileItem
            icon="backup"
            title="Export Data"
            subtitle="Download your data as CSV"
            onPress={() => Alert.alert('Coming Soon', 'Data export will be available in a future update')}
          />
          
          <ProfileItem
            icon="delete-forever"
            title="Clear All Data"
            subtitle="Remove all expenses, notes, and skills"
            onPress={() => Alert.alert(
              'Clear All Data',
              'This action cannot be undone. Are you sure?',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Clear', style: 'destructive' },
              ]
            )}
          />
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          
          <ProfileItem
            icon="help"
            title="Help & Support"
            subtitle="Get help and contact support"
            onPress={() => Alert.alert('Help & Support', 'For support, please contact us at support@expensetracker.com')}
          />
          
          <ProfileItem
            icon="info"
            title="About"
            subtitle="Learn more about this app"
            onPress={() => Alert.alert('About', 'Expense Tracker v1.0.0\n\nA modern expense tracking app with notes and skills management.')}
          />
          
          <ProfileItem
            icon="star"
            title="Rate This App"
            subtitle="Help us improve by rating the app"
            onPress={() => Alert.alert('Rate App', 'Thank you for using our app! Please rate us on the app store.')}
          />
        </View>

        {/* Debug Button */}
        <TouchableOpacity 
          style={[styles.logoutButton, { backgroundColor: colors.warning }]} 
          onPress={() => navigation.navigate('DatabaseDebug')}
        >
          <Text style={styles.logoutText}>Database Debug</Text>
        </TouchableOpacity>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        {/* Version */}
        <Text style={styles.version}>Version 1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ProfileScreen;
