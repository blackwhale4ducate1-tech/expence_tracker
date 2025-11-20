import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useApp } from '../context/AppContext';
import { lightTheme, darkTheme } from '../theme/theme';

// Import screens
import LoginScreen from '../screens/auth/LoginScreen';
import NewDashboardScreen from '../screens/dashboard/NewDashboardScreen';
import ExpensesScreen from '../screens/expenses/ExpensesScreen';
import AddEditExpenseScreen from '../screens/expenses/AddEditExpenseScreen';
import NotesScreen from '../screens/notes/NotesScreen';
import AddEditNoteScreen from '../screens/notes/AddEditNoteScreen';
import SkillsScreen from '../screens/skills/SkillsScreen';
import AddEditSkillScreen from '../screens/skills/AddEditSkillScreen';
import TasksScreen from '../screens/tasks/TasksScreen';
import AddEditTaskScreen from '../screens/tasks/AddEditTaskScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import DatabaseDebugScreen from '../screens/debug/DatabaseDebugScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TabNavigator = () => {
  const { theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Dashboard') {
            iconName = 'dashboard';
          } else if (route.name === 'Expenses') {
            iconName = 'receipt-long';
          } else if (route.name === 'Notes') {
            iconName = 'note';
          } else if (route.name === 'Tasks') {
            iconName = 'task';
          } else if (route.name === 'Skills') {
            iconName = 'psychology';
          } else if (route.name === 'Profile') {
            iconName = 'person';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.outline,
          borderTopWidth: 0.5,
          paddingBottom: 8,
          paddingTop: 8,
          height: 65,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={NewDashboardScreen} />
      <Tab.Screen name="Expenses" component={ExpensesScreen} />
      <Tab.Screen name="Notes" component={NotesScreen} />
      <Tab.Screen name="Tasks" component={TasksScreen} />
      <Tab.Screen name="Skills" component={SkillsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const { isAuthenticated, isLoading, theme } = useApp();
  const colors = theme === 'light' ? lightTheme : darkTheme;

  // Navigation theme
  const navigationTheme = {
    dark: theme === 'dark',
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.onSurface,
      border: colors.outline,
      notification: colors.secondary,
    },
  };

  if (isLoading) {
    return null; // You can add a loading screen component here
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <>
            <Stack.Screen name="Main" component={TabNavigator} />
            <Stack.Screen 
              name="AddExpense" 
              component={AddEditExpenseScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen 
              name="EditExpense" 
              component={AddEditExpenseScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen 
              name="AddNote" 
              component={AddEditNoteScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen 
              name="EditNote" 
              component={AddEditNoteScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen 
              name="AddSkill" 
              component={AddEditSkillScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen 
              name="EditSkill" 
              component={AddEditSkillScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen 
              name="AddTask" 
              component={AddEditTaskScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen 
              name="EditTask" 
              component={AddEditTaskScreen}
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen 
              name="DatabaseDebug" 
              component={DatabaseDebugScreen}
            />
          </>
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
