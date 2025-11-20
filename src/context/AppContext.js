import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import databaseService from '../services/DatabaseService';
import authTokenService from '../services/AuthTokenService';
import dataHydrationManager from '../utils/dataHydration';
import { startupVerification } from '../utils/startupVerification';
import { simpleHash } from '../utils/simpleHash';

// Initial state
const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  dashboardData: {
    expenses: { today: 0, month: 0, total: 0, count: 0 },
    notesCount: 0,
    skillsCount: 0
  },
  theme: 'light',
  error: null,
};

// Action types
const APP_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_USER: 'SET_USER',
  LOGIN_SUCCESS: 'SET_USER', // Alias for SET_USER
  LOGOUT: 'LOGOUT',
  UPDATE_DASHBOARD: 'UPDATE_DASHBOARD',
  SET_DASHBOARD_DATA: 'SET_DASHBOARD_DATA',
  SET_THEME: 'SET_THEME',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
};

// Reducer
const appReducer = (state, action) => {
  switch (action.type) {
    case APP_ACTIONS.SET_LOADING:
      return { ...state, isLoading: action.payload };
    
    case APP_ACTIONS.SET_USER:
      return {
        ...state,
        user: action.payload,
        isAuthenticated: !!action.payload,
        isLoading: false,
        error: null,
      };
    
    case APP_ACTIONS.LOGOUT:
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        dashboardData: initialState.dashboardData,
        error: null,
      };
    
    case APP_ACTIONS.UPDATE_DASHBOARD:
      return {
        ...state,
        dashboardData: { ...state.dashboardData, ...action.payload },
      };
    
    case APP_ACTIONS.SET_THEME:
      return { ...state, theme: action.payload };
    
    case APP_ACTIONS.SET_ERROR:
      return { ...state, error: action.payload, isLoading: false };
    
    case APP_ACTIONS.CLEAR_ERROR:
      return { ...state, error: null };
    
    default:
      return state;
  }
};

// Create context
const AppContext = createContext();

// Provider component
export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Initialize app
  useEffect(() => {
    initializeApp();
  }, []);

  // Load theme on startup
  useEffect(() => {
    loadTheme();
  }, []);

  // Update dashboard when user changes
  useEffect(() => {
    if (state.user) {
      loadDashboardData();
    }
  }, [state.user]);

  const initializeApp = async () => {
    try {
      dispatch({ type: APP_ACTIONS.SET_LOADING, payload: true });
      
      // Initialize database
      await databaseService.initDatabase();
      
      // Load theme
      await loadTheme();
      
      // Hydrate all AsyncStorage services
      console.log('🔄 Starting data hydration...');
      await dataHydrationManager.hydrateAllServices();
      
      // Verify all services are working correctly
      if (__DEV__) {
        await startupVerification.verifyAllServices();
      }
      
      // Check for existing auth token
      const authResult = await authTokenService.isAuthenticated();
      if (authResult.isAuthenticated && authResult.user) {
        dispatch({ type: APP_ACTIONS.LOGIN_SUCCESS, payload: authResult.user });
        await loadDashboardData();
        console.log('✅ Auto-login successful with stored token');
      } else {
        console.log('ℹ️ No valid auth token found');
      }
    } catch (error) {
      console.error('App initialization error:', error);
    } finally {
      dispatch({ type: APP_ACTIONS.SET_LOADING, payload: false });
    }
  };

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('theme');
      if (savedTheme) {
        dispatch({ type: APP_ACTIONS.SET_THEME, payload: savedTheme });
      }
    } catch (error) {
      console.error('Error loading theme:', error);
    }
  };

  const loadDashboardData = async () => {
    try {
      if (!state.user) return;
      
      const summary = await databaseService.getDashboardSummary(state.user.id);
      
      // Add task statistics
      const taskStats = await databaseService.getTaskStats(state.user.id);
      const enhancedSummary = {
        ...summary,
        tasksCount: taskStats.total,
        todayCompletions: taskStats.todayCompletions,
        pendingTasks: taskStats.pending
      };
      
      dispatch({ type: APP_ACTIONS.SET_DASHBOARD_DATA, payload: enhancedSummary });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  // Auth functions
  const login = async (email, password) => {
    try {
      dispatch({ type: APP_ACTIONS.SET_LOADING, payload: true });
      dispatch({ type: APP_ACTIONS.CLEAR_ERROR });

      // Initialize database first
      await databaseService.initDatabase();

      // Get user from database
      const user = await databaseService.getUser(email);
      
      if (!user) {
        throw new Error('User not found');
      }

      // Hash the provided password and compare
      const hashedPassword = simpleHash(password);
      
      if (hashedPassword !== user.password_hash) {
        throw new Error('Invalid password');
      }

      // Generate and save auth token
      const token = authTokenService.generateToken(user.id);
      await authTokenService.saveAuthData(token, user);

      // Login successful
      dispatch({ type: APP_ACTIONS.LOGIN_SUCCESS, payload: user });
      await loadDashboardData();
      
      console.log('✅ Login successful with token authentication');
      
    } catch (error) {
      dispatch({ type: APP_ACTIONS.SET_ERROR, payload: error.message });
      throw error;
    } finally {
      dispatch({ type: APP_ACTIONS.SET_LOADING, payload: false });
    }
  };

  const logout = async () => {
    try {
      // Clear auth token and user data
      await authTokenService.clearAuthData();
      dispatch({ type: APP_ACTIONS.LOGOUT });
      console.log('✅ Logout successful - token cleared');
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      return { success: false, error: error.message };
    }
  };

  const updateProfile = async (userData) => {
    try {
      if (!state.user) throw new Error('User not authenticated');
      
      await databaseService.updateUser(state.user.id, userData);
      
      const updatedUser = { ...state.user, ...userData };
      await AsyncStorage.setItem('currentUser', JSON.stringify(updatedUser));
      dispatch({ type: APP_ACTIONS.SET_USER, payload: updatedUser });
      
      return { success: true, user: updatedUser };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const changePassword = async (newPassword) => {
    try {
      if (!state.user) throw new Error('User not authenticated');
      
      await databaseService.updateUserPassword(state.user.id, newPassword);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Theme functions
  const toggleTheme = async () => {
    try {
      const newTheme = state.theme === 'light' ? 'dark' : 'light';
      await AsyncStorage.setItem('theme', newTheme);
      dispatch({ type: APP_ACTIONS.SET_THEME, payload: newTheme });
    } catch (error) {
      console.error('Error toggling theme:', error);
    }
  };

  const setTheme = async (theme) => {
    try {
      await AsyncStorage.setItem('theme', theme);
      dispatch({ type: APP_ACTIONS.SET_THEME, payload: theme });
    } catch (error) {
      console.error('Error setting theme:', error);
    }
  };

  // Dashboard functions
  const refreshDashboard = async () => {
    await loadDashboardData();
  };

  // Error functions
  const clearError = () => {
    dispatch({ type: APP_ACTIONS.CLEAR_ERROR });
  };

  // Context value
  const value = {
    // State
    user: state.user,
    isAuthenticated: state.isAuthenticated,
    isLoading: state.isLoading,
    dashboardData: state.dashboardData,
    theme: state.theme,
    error: state.error,
    
    // Auth functions
    login,
    logout,
    updateProfile,
    changePassword,
    
    // Theme functions
    toggleTheme,
    setTheme,
    
    // Dashboard functions
    refreshDashboard,
    
    // Utility functions
    clearError,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

// Custom hook to use app context
export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
