import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { useTheme } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const BottomNavigation = ({ navigation, currentRoute }) => {
  const { colors } = useTheme();

  const tabs = [
    { name: 'Dashboard', icon: 'view-dashboard', label: 'Home' },
    { name: 'Calendar', icon: 'calendar', label: 'Calendar' },
    { name: 'Customers', icon: 'account-group', label: 'Customers' },
    { name: 'Timer', icon: 'timer', label: 'Timer' },
    { name: 'Reports', icon: 'chart-box', label: 'Reports' },
  ];

  const handleTabPress = (tabName) => {
    if (currentRoute !== tabName) {
      navigation.navigate(tabName);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
      {tabs.map((tab) => {
        const isActive = currentRoute === tab.name;
        return (
          <TouchableOpacity
            key={tab.name}
            style={styles.tab}
            onPress={() => handleTabPress(tab.name)}
            activeOpacity={0.7}
          >
            <Icon
              name={tab.icon}
              size={24}
              color={isActive ? colors.primary : colors.text + '60'}
            />
            <Text
              style={[
                styles.label,
                { color: isActive ? colors.primary : colors.text + '60' }
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: 70,
    borderTopWidth: 1,
    paddingBottom: 10,
  },
  tab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    fontSize: 11,
    marginTop: 4,
    fontWeight: '500',
  },
});

export default BottomNavigation;
