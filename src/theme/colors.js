// Color palette for light and dark themes
export const lightTheme = {
  // Primary colors
  primary: '#6200EE',
  primaryVariant: '#3700B3',
  secondary: '#03DAC6',
  secondaryVariant: '#018786',
  
  // Background colors
  background: '#FFFFFF',
  surface: '#F5F5F5',
  surfaceVariant: '#E0E0E0',
  
  // Text colors
  onPrimary: '#FFFFFF',
  onSecondary: '#000000',
  onBackground: '#000000',
  onSurface: '#000000',
  onSurfaceVariant: '#424242',
  
  // Status colors
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  info: '#2196F3',
  
  // Expense category colors
  categories: {
    food: '#FF6B6B',
    transport: '#4ECDC4',
    shopping: '#45B7D1',
    bills: '#96CEB4',
    entertainment: '#FFEAA7',
    health: '#DDA0DD',
    education: '#98D8C8',
    other: '#F7DC6F',
  },
  
  // Priority colors
  priority: {
    high: '#F44336',
    medium: '#FF9800',
    low: '#4CAF50',
  },
  
  // Chart colors
  chart: {
    primary: '#6200EE',
    secondary: '#03DAC6',
    tertiary: '#FF6B6B',
    quaternary: '#4ECDC4',
    quinary: '#FFEAA7',
  },
  
  // UI element colors
  border: '#E0E0E0',
  divider: '#BDBDBD',
  disabled: '#9E9E9E',
  placeholder: '#757575',
  
  // Card colors
  card: '#FFFFFF',
  cardElevated: '#FAFAFA',
  
  // Input colors
  inputBackground: '#F5F5F5',
  inputBorder: '#E0E0E0',
  inputFocused: '#6200EE',
  
  // Button colors
  buttonPrimary: '#6200EE',
  buttonSecondary: '#E0E0E0',
  buttonDisabled: '#BDBDBD',
  
  // Navigation colors
  tabBarBackground: '#FFFFFF',
  tabBarActive: '#6200EE',
  tabBarInactive: '#757575',
  
  // Modal colors
  modalBackground: 'rgba(0, 0, 0, 0.5)',
  modalSurface: '#FFFFFF',
  
  // Shadow colors
  shadow: 'rgba(0, 0, 0, 0.1)',
  shadowElevated: 'rgba(0, 0, 0, 0.2)',
};

export const darkTheme = {
  // Primary colors
  primary: '#BB86FC',
  primaryVariant: '#985EFF',
  secondary: '#03DAC6',
  secondaryVariant: '#03A696',
  
  // Background colors
  background: '#121212',
  surface: '#1E1E1E',
  surfaceVariant: '#2C2C2C',
  
  // Text colors
  onPrimary: '#000000',
  onSecondary: '#000000',
  onBackground: '#FFFFFF',
  onSurface: '#FFFFFF',
  onSurfaceVariant: '#CCCCCC',
  
  // Status colors
  success: '#66BB6A',
  warning: '#FFB74D',
  error: '#EF5350',
  info: '#42A5F5',
  
  // Expense category colors (darker variants)
  categories: {
    food: '#E57373',
    transport: '#4DB6AC',
    shopping: '#64B5F6',
    bills: '#81C784',
    entertainment: '#FFD54F',
    health: '#CE93D8',
    education: '#80CBC4',
    other: '#F06292',
  },
  
  // Priority colors (darker variants)
  priority: {
    high: '#EF5350',
    medium: '#FFB74D',
    low: '#66BB6A',
  },
  
  // Chart colors (darker variants)
  chart: {
    primary: '#BB86FC',
    secondary: '#03DAC6',
    tertiary: '#E57373',
    quaternary: '#4DB6AC',
    quinary: '#FFD54F',
  },
  
  // UI element colors
  border: '#424242',
  divider: '#616161',
  disabled: '#757575',
  placeholder: '#9E9E9E',
  
  // Card colors
  card: '#1E1E1E',
  cardElevated: '#2C2C2C',
  
  // Input colors
  inputBackground: '#2C2C2C',
  inputBorder: '#424242',
  inputFocused: '#BB86FC',
  
  // Button colors
  buttonPrimary: '#BB86FC',
  buttonSecondary: '#424242',
  buttonDisabled: '#616161',
  
  // Navigation colors
  tabBarBackground: '#1E1E1E',
  tabBarActive: '#BB86FC',
  tabBarInactive: '#9E9E9E',
  
  // Modal colors
  modalBackground: 'rgba(0, 0, 0, 0.7)',
  modalSurface: '#1E1E1E',
  
  // Shadow colors
  shadow: 'rgba(0, 0, 0, 0.3)',
  shadowElevated: 'rgba(0, 0, 0, 0.5)',
};

// Theme-specific gradients
export const gradients = {
  light: {
    primary: ['#6200EE', '#3700B3'],
    secondary: ['#03DAC6', '#018786'],
    success: ['#4CAF50', '#388E3C'],
    warning: ['#FF9800', '#F57C00'],
    error: ['#F44336', '#D32F2F'],
  },
  dark: {
    primary: ['#BB86FC', '#985EFF'],
    secondary: ['#03DAC6', '#03A696'],
    success: ['#66BB6A', '#4CAF50'],
    warning: ['#FFB74D', '#FF9800'],
    error: ['#EF5350', '#F44336'],
  },
};

// Semantic color mappings
export const semanticColors = {
  // Task status colors
  taskStatus: {
    pending: {
      light: '#2196F3',
      dark: '#42A5F5',
    },
    inProgress: {
      light: '#FF9800',
      dark: '#FFB74D',
    },
    completed: {
      light: '#4CAF50',
      dark: '#66BB6A',
    },
    overdue: {
      light: '#F44336',
      dark: '#EF5350',
    },
    skipped: {
      light: '#9E9E9E',
      dark: '#757575',
    },
  },
  
  // Habit streak colors
  streakColors: {
    low: {
      light: '#FF9800',
      dark: '#FFB74D',
    },
    medium: {
      light: '#2196F3',
      dark: '#42A5F5',
    },
    high: {
      light: '#4CAF50',
      dark: '#66BB6A',
    },
    legendary: {
      light: '#9C27B0',
      dark: '#CE93D8',
    },
  },
  
  // Skill level colors
  skillLevels: {
    beginner: {
      light: '#FF9800',
      dark: '#FFB74D',
    },
    intermediate: {
      light: '#2196F3',
      dark: '#42A5F5',
    },
    advanced: {
      light: '#4CAF50',
      dark: '#66BB6A',
    },
    expert: {
      light: '#9C27B0',
      dark: '#CE93D8',
    },
  },
};

// Utility function to get theme colors
export const getThemeColors = (isDark) => {
  return isDark ? darkTheme : lightTheme;
};

// Utility function to get semantic color
export const getSemanticColor = (category, key, isDark) => {
  const theme = isDark ? 'dark' : 'light';
  return semanticColors[category]?.[key]?.[theme] || (isDark ? darkTheme.primary : lightTheme.primary);
};

export default {
  lightTheme,
  darkTheme,
  gradients,
  semanticColors,
  getThemeColors,
  getSemanticColor,
};
