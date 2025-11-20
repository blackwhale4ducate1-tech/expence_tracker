import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme, getThemeColors } from '../theme/colors';
import { typography, fontSizeVariants, scaleTypography } from '../theme/typography';
import { spacing, componentSpacing, layoutHelpers } from '../theme/spacing';

// Theme modes
export const THEME_MODES = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
};

// Font size preferences
export const FONT_SIZES = {
  SMALL: 'small',
  MEDIUM: 'medium',
  LARGE: 'large',
};

// Initial state
const initialState = {
  mode: THEME_MODES.SYSTEM,
  isDark: Appearance.getColorScheme() === 'dark',
  fontSize: FONT_SIZES.MEDIUM,
  colors: getThemeColors(Appearance.getColorScheme() === 'dark'),
  typography: typography,
  spacing: spacing,
  componentSpacing: componentSpacing,
  layoutHelpers: layoutHelpers,
  isLoading: true,
};

// Action types
const THEME_ACTIONS = {
  SET_THEME_MODE: 'SET_THEME_MODE',
  SET_DARK_MODE: 'SET_DARK_MODE',
  SET_FONT_SIZE: 'SET_FONT_SIZE',
  SET_LOADING: 'SET_LOADING',
  SYSTEM_THEME_CHANGED: 'SYSTEM_THEME_CHANGED',
};

// Reducer
const themeReducer = (state, action) => {
  switch (action.type) {
    case THEME_ACTIONS.SET_THEME_MODE:
      const newMode = action.payload;
      let isDark = state.isDark;
      
      if (newMode === THEME_MODES.SYSTEM) {
        isDark = Appearance.getColorScheme() === 'dark';
      } else {
        isDark = newMode === THEME_MODES.DARK;
      }
      
      return {
        ...state,
        mode: newMode,
        isDark,
        colors: getThemeColors(isDark),
      };
      
    case THEME_ACTIONS.SET_DARK_MODE:
      return {
        ...state,
        isDark: action.payload,
        colors: getThemeColors(action.payload),
      };
      
    case THEME_ACTIONS.SET_FONT_SIZE:
      const fontSize = action.payload;
      const scale = fontSizeVariants[fontSize]?.scale || 1.0;
      const scaledTypography = {};
      
      // Scale all typography styles
      Object.keys(typography).forEach(key => {
        scaledTypography[key] = scaleTypography(typography[key], scale);
      });
      
      return {
        ...state,
        fontSize,
        typography: scaledTypography,
      };
      
    case THEME_ACTIONS.SYSTEM_THEME_CHANGED:
      if (state.mode === THEME_MODES.SYSTEM) {
        const systemIsDark = action.payload === 'dark';
        return {
          ...state,
          isDark: systemIsDark,
          colors: getThemeColors(systemIsDark),
        };
      }
      return state;
      
    case THEME_ACTIONS.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload,
      };
      
    default:
      return state;
  }
};

// Create context
const ThemeContext = createContext();

// Provider component
export const ThemeProvider = ({ children }) => {
  const [state, dispatch] = useReducer(themeReducer, initialState);

  // Initialize theme from storage
  useEffect(() => {
    const initializeTheme = async () => {
      try {
        dispatch({ type: THEME_ACTIONS.SET_LOADING, payload: true });
        
        // Load saved preferences
        const savedMode = await AsyncStorage.getItem('themeMode');
        const savedFontSize = await AsyncStorage.getItem('fontSize');
        
        if (savedMode && Object.values(THEME_MODES).includes(savedMode)) {
          dispatch({ type: THEME_ACTIONS.SET_THEME_MODE, payload: savedMode });
        }
        
        if (savedFontSize && Object.values(FONT_SIZES).includes(savedFontSize)) {
          dispatch({ type: THEME_ACTIONS.SET_FONT_SIZE, payload: savedFontSize });
        }
        
        dispatch({ type: THEME_ACTIONS.SET_LOADING, payload: false });
      } catch (error) {
        console.error('Failed to initialize theme:', error);
        dispatch({ type: THEME_ACTIONS.SET_LOADING, payload: false });
      }
    };

    initializeTheme();
  }, []);

  // Listen to system theme changes
  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      dispatch({ type: THEME_ACTIONS.SYSTEM_THEME_CHANGED, payload: colorScheme });
    });

    return () => subscription?.remove();
  }, []);

  // Set theme mode
  const setThemeMode = async (mode) => {
    try {
      if (!Object.values(THEME_MODES).includes(mode)) {
        console.warn(`Invalid theme mode: ${mode}`);
        return;
      }
      
      dispatch({ type: THEME_ACTIONS.SET_THEME_MODE, payload: mode });
      await AsyncStorage.setItem('themeMode', mode);
    } catch (error) {
      console.error('Failed to set theme mode:', error);
    }
  };

  // Toggle between light and dark mode
  const toggleTheme = async () => {
    const newMode = state.isDark ? THEME_MODES.LIGHT : THEME_MODES.DARK;
    await setThemeMode(newMode);
  };

  // Set font size
  const setFontSize = async (fontSize) => {
    try {
      if (!Object.values(FONT_SIZES).includes(fontSize)) {
        console.warn(`Invalid font size: ${fontSize}`);
        return;
      }
      
      dispatch({ type: THEME_ACTIONS.SET_FONT_SIZE, payload: fontSize });
      await AsyncStorage.setItem('fontSize', fontSize);
    } catch (error) {
      console.error('Failed to set font size:', error);
    }
  };

  // Get current theme colors
  const getColors = () => state.colors;

  // Get typography with current scaling
  const getTypography = (variant) => {
    return state.typography[variant] || state.typography.body2;
  };

  // Get spacing value
  const getSpacing = (size) => {
    return state.spacing[size] || state.spacing.md;
  };

  // Get component spacing
  const getComponentSpacing = (component, property) => {
    return state.componentSpacing[component]?.[property] || 
           state.componentSpacing[component] || 
           state.spacing.md;
  };

  // Create themed styles
  const createStyles = (styleFunction) => {
    return styleFunction({
      colors: state.colors,
      typography: state.typography,
      spacing: state.spacing,
      componentSpacing: state.componentSpacing,
      isDark: state.isDark,
    });
  };

  // Get theme-aware shadow style
  const getShadowStyle = (elevation = 'normal') => {
    const shadowColor = state.colors.shadow;
    
    const shadows = {
      none: {
        shadowColor: 'transparent',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0,
        shadowRadius: 0,
        elevation: 0,
      },
      small: {
        shadowColor,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
      },
      normal: {
        shadowColor,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      },
      large: {
        shadowColor,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 5,
      },
      xlarge: {
        shadowColor,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
        elevation: 8,
      },
    };
    
    return shadows[elevation] || shadows.normal;
  };

  // Get theme-aware border style
  const getBorderStyle = (width = 1, color = null) => {
    return {
      borderWidth: width,
      borderColor: color || state.colors.border,
    };
  };

  // Get theme info for debugging
  const getThemeInfo = () => {
    return {
      mode: state.mode,
      isDark: state.isDark,
      fontSize: state.fontSize,
      systemColorScheme: Appearance.getColorScheme(),
    };
  };

  // Context value
  const value = {
    // State
    mode: state.mode,
    isDark: state.isDark,
    fontSize: state.fontSize,
    colors: state.colors,
    typography: state.typography,
    spacing: state.spacing,
    componentSpacing: state.componentSpacing,
    layoutHelpers: state.layoutHelpers,
    isLoading: state.isLoading,
    
    // Actions
    setThemeMode,
    toggleTheme,
    setFontSize,
    
    // Utilities
    getColors,
    getTypography,
    getSpacing,
    getComponentSpacing,
    createStyles,
    getShadowStyle,
    getBorderStyle,
    getThemeInfo,
    
    // Constants
    THEME_MODES,
    FONT_SIZES,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

// Custom hook to use theme context
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// HOC for theme-aware components
export const withTheme = (Component) => {
  return React.forwardRef((props, ref) => {
    const theme = useTheme();
    return <Component {...props} theme={theme} ref={ref} />;
  });
};

export default ThemeContext;
