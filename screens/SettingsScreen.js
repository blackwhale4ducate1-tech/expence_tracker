import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Share,
  Platform
} from 'react-native';
import { useTheme } from '@react-navigation/native';
import StorageService from '../services/StorageService';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';
import RNFS from 'react-native-fs';
import DocumentPicker from 'react-native-document-picker';

const SettingsScreen = ({ navigation, onThemeChange }) => {
  const { colors, dark } = useTheme();
  const [currentTheme, setCurrentTheme] = useState(dark ? 'dark' : 'light');
  const [adminInfo, setAdminInfo] = useState(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const credentials = await StorageService.getAdminCredentials();
      setAdminInfo(credentials);
      
      const theme = await StorageService.getTheme();
      setCurrentTheme(theme);
    } catch (error) {
      console.error('Load settings error:', error);
    }
  };

  const handleThemeToggle = async () => {
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    try {
      await StorageService.setTheme(newTheme);
      setCurrentTheme(newTheme);
      
      if (onThemeChange) {
        onThemeChange(newTheme);
      }
      
      Toast.show({
        type: 'success',
        text1: 'Theme Changed',
        text2: `Switched to ${newTheme} mode`
      });
    } catch (error) {
      console.error('Theme toggle error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to change theme'
      });
    }
  };

  const handleBackup = async () => {
    try {
      const result = await StorageService.exportAllData();
      
      if (!result.success) {
        throw new Error('Failed to export data');
      }

      const fileName = `gym_backup_${result.exportDate.replace(/[:.]/g, '-')}.json`;
      const filePath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
      
      await RNFS.writeFile(filePath, JSON.stringify(result.data, null, 2), 'utf8');

      // Share the backup file
      await Share.share({
        title: 'Gym Workout Manager Backup',
        message: 'Backup file for Gym Workout Manager',
        url: Platform.OS === 'ios' ? filePath : `file://${filePath}`
      });

      Toast.show({
        type: 'success',
        text1: 'Backup Created',
        text2: 'Data exported successfully'
      });
    } catch (error) {
      console.error('Backup error:', error);
      Toast.show({
        type: 'error',
        text1: 'Backup Failed',
        text2: error.message || 'Failed to create backup'
      });
    }
  };

  const handleRestore = async () => {
    Alert.alert(
      'Restore Data',
      'This will replace all current data with the backup. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await DocumentPicker.pick({
                type: [DocumentPicker.types.allFiles],
              });

              const fileContent = await RNFS.readFile(result[0].uri, 'utf8');
              const backupData = JSON.parse(fileContent);

              const importResult = await StorageService.importData(backupData);

              if (importResult.success) {
                Toast.show({
                  type: 'success',
                  text1: 'Restore Complete',
                  text2: `Imported ${importResult.imported} items`
                });
                
                // Reload the app
                setTimeout(() => {
                  navigation.reset({
                    index: 0,
                    routes: [{ name: 'Dashboard' }],
                  });
                }, 1500);
              } else {
                throw new Error('Failed to import data');
              }
            } catch (error) {
              if (DocumentPicker.isCancel(error)) {
                return;
              }
              console.error('Restore error:', error);
              Toast.show({
                type: 'error',
                text1: 'Restore Failed',
                text2: error.message || 'Failed to restore data'
              });
            }
          }
        }
      ]
    );
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset All Data',
      'This will permanently delete all data including customers, workouts, and attendance records. This action cannot be undone!',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await StorageService.clearAllData();
              
              if (result.success) {
                Toast.show({
                  type: 'success',
                  text1: 'Data Reset',
                  text2: 'All data has been cleared'
                });
                
                // Navigate back to login
                setTimeout(() => {
                  navigation.reset({
                    index: 0,
                    routes: [{ name: 'AdminLogin' }],
                  });
                }, 1500);
              } else {
                throw new Error('Failed to reset data');
              }
            } catch (error) {
              console.error('Reset error:', error);
              Toast.show({
                type: 'error',
                text1: 'Reset Failed',
                text2: error.message || 'Failed to reset data'
              });
            }
          }
        }
      ]
    );
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          onPress: async () => {
            try {
              await StorageService.setAdminSession({ isLoggedIn: false });
              
              Toast.show({
                type: 'success',
                text1: 'Logged Out',
                text2: 'You have been logged out successfully'
              });
              
              navigation.reset({
                index: 0,
                routes: [{ name: 'AdminLogin' }],
              });
            } catch (error) {
              console.error('Logout error:', error);
            }
          }
        }
      ]
    );
  };

  const SettingItem = ({ icon, title, subtitle, onPress, rightComponent, danger }) => (
    <TouchableOpacity
      style={[styles.settingItem, { backgroundColor: colors.card }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.settingIcon, { backgroundColor: danger ? '#f95f5f20' : colors.primary + '20' }]}>
        <Icon name={icon} size={24} color={danger ? '#f95f5f' : colors.primary} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, { color: danger ? '#f95f5f' : colors.text }]}>
          {title}
        </Text>
        {subtitle && (
          <Text style={[styles.settingSubtitle, { color: colors.text + '80' }]}>
            {subtitle}
          </Text>
        )}
      </View>
      {rightComponent || <Icon name="chevron-right" size={24} color={colors.text + '60'} />}
    </TouchableOpacity>
  );

  const SettingSection = ({ title, children }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text + '80' }]}>{title}</Text>
      {children}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Admin Info */}
        <View style={[styles.adminCard, { backgroundColor: colors.card }]}>
          <View style={[styles.adminAvatar, { backgroundColor: colors.primary + '20' }]}>
            <Icon name="account" size={40} color={colors.primary} />
          </View>
          <Text style={[styles.adminName, { color: colors.text }]}>
            {adminInfo?.username || 'Admin'}
          </Text>
          <Text style={[styles.adminRole, { color: colors.text + '80' }]}>
            Administrator
          </Text>
        </View>

        {/* Appearance */}
        <SettingSection title="APPEARANCE">
          <SettingItem
            icon={currentTheme === 'dark' ? 'weather-night' : 'weather-sunny'}
            title="Theme"
            subtitle={`Current: ${currentTheme === 'dark' ? 'Dark' : 'Light'} Mode`}
            onPress={handleThemeToggle}
            rightComponent={
              <TouchableOpacity
                style={[styles.toggle, { backgroundColor: currentTheme === 'dark' ? colors.primary : colors.border }]}
                onPress={handleThemeToggle}
              >
                <View style={[styles.toggleThumb, { 
                  backgroundColor: '#fff',
                  transform: [{ translateX: currentTheme === 'dark' ? 20 : 0 }]
                }]} />
              </TouchableOpacity>
            }
          />
        </SettingSection>

        {/* Data Management */}
        <SettingSection title="DATA MANAGEMENT">
          <SettingItem
            icon="backup-restore"
            title="Backup Data"
            subtitle="Export all data to a file"
            onPress={handleBackup}
          />
          <SettingItem
            icon="database-import"
            title="Restore Data"
            subtitle="Import data from backup file"
            onPress={handleRestore}
          />
          <SettingItem
            icon="delete-forever"
            title="Reset All Data"
            subtitle="Permanently delete all data"
            onPress={handleResetData}
            danger
          />
        </SettingSection>

        {/* Account */}
        <SettingSection title="ACCOUNT">
          <SettingItem
            icon="lock-reset"
            title="Change Password"
            subtitle="Update your admin password"
            onPress={() => {
              Toast.show({
                type: 'info',
                text1: 'Coming Soon',
                text2: 'Password change feature will be available soon'
              });
            }}
          />
          <SettingItem
            icon="logout"
            title="Logout"
            subtitle="Sign out from your account"
            onPress={handleLogout}
            danger
          />
        </SettingSection>

        {/* About */}
        <SettingSection title="ABOUT">
          <SettingItem
            icon="information"
            title="App Version"
            subtitle="1.0.0"
            onPress={() => {}}
            rightComponent={<View />}
          />
          <SettingItem
            icon="help-circle"
            title="Help & Support"
            subtitle="Get help with the app"
            onPress={() => {
              Toast.show({
                type: 'info',
                text1: 'Support',
                text2: 'Contact: support@gymworkout.com'
              });
            }}
          />
        </SettingSection>

        <View style={styles.bottomPadding} />
      </ScrollView>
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
  adminCard: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  adminAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  adminName: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  adminRole: {
    fontSize: 14,
    marginTop: 4,
  },
  section: {
    marginTop: 32,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  settingIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  settingSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    padding: 2,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  bottomPadding: {
    height: 100,
  },
});

export default SettingsScreen;
