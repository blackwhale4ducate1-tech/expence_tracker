// 8px grid system for consistent spacing
export const spacing = {
  xs: 4,    // 0.5 * 8
  sm: 8,    // 1 * 8
  md: 16,   // 2 * 8
  lg: 24,   // 3 * 8
  xl: 32,   // 4 * 8
  '2xl': 40,  // 5 * 8
  '3xl': 48,  // 6 * 8
  '4xl': 56,  // 7 * 8
  '5xl': 64,  // 8 * 8
  '6xl': 80,  // 10 * 8
  '7xl': 96,  // 12 * 8
  '8xl': 128, // 16 * 8
  '9xl': 160, // 20 * 8
};

// Component-specific spacing
export const componentSpacing = {
  // Screen padding
  screenPadding: spacing.lg,
  screenPaddingHorizontal: spacing.lg,
  screenPaddingVertical: spacing.md,
  
  // Card spacing
  cardPadding: spacing.lg,
  cardMargin: spacing.md,
  cardBorderRadius: 12,
  
  // List spacing
  listItemPadding: spacing.lg,
  listItemMargin: spacing.sm,
  listSectionSpacing: spacing.xl,
  
  // Button spacing
  buttonPadding: spacing.md,
  buttonPaddingHorizontal: spacing.xl,
  buttonPaddingVertical: spacing.md,
  buttonMargin: spacing.sm,
  buttonBorderRadius: 8,
  
  // Input spacing
  inputPadding: spacing.lg,
  inputMargin: spacing.md,
  inputBorderRadius: 8,
  
  // Modal spacing
  modalPadding: spacing.xl,
  modalMargin: spacing.lg,
  modalBorderRadius: 16,
  
  // Tab bar spacing
  tabBarHeight: 60,
  tabBarPadding: spacing.sm,
  
  // Header spacing
  headerHeight: 56,
  headerPadding: spacing.lg,
  
  // Icon spacing
  iconSize: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 32,
    xl: 40,
    '2xl': 48,
  },
  
  // Avatar spacing
  avatarSize: {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 56,
    xl: 80,
    '2xl': 120,
  },
  
  // Badge spacing
  badgeSize: {
    sm: 16,
    md: 20,
    lg: 24,
  },
  
  // Chip spacing
  chipPadding: spacing.sm,
  chipPaddingHorizontal: spacing.md,
  chipBorderRadius: 16,
  
  // Divider spacing
  dividerMargin: spacing.md,
  dividerThickness: 1,
  
  // Shadow spacing
  shadowOffset: {
    width: 0,
    height: 2,
  },
  shadowRadius: 4,
  shadowElevation: 3,
  
  // Border radius variants
  borderRadius: {
    none: 0,
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    '2xl': 20,
    '3xl': 24,
    full: 9999,
  },
  
  // Layout spacing
  containerMaxWidth: 400,
  sectionSpacing: spacing['2xl'],
  elementSpacing: spacing.md,
  
  // Form spacing
  formFieldSpacing: spacing.lg,
  formSectionSpacing: spacing.xl,
  formButtonSpacing: spacing['2xl'],
  
  // Chart spacing
  chartPadding: spacing.lg,
  chartMargin: spacing.md,
  chartLegendSpacing: spacing.md,
  
  // Calendar spacing
  calendarCellSize: 40,
  calendarCellSpacing: spacing.xs,
  calendarHeaderHeight: 48,
  
  // Task card spacing
  taskCardPadding: spacing.lg,
  taskCardMargin: spacing.sm,
  taskCardBorderRadius: 12,
  
  // Progress bar spacing
  progressBarHeight: 8,
  progressBarBorderRadius: 4,
  
  // Floating action button
  fabSize: 56,
  fabMargin: spacing.lg,
  
  // Bottom sheet spacing
  bottomSheetPadding: spacing.xl,
  bottomSheetBorderRadius: 20,
  
  // Notification spacing
  notificationPadding: spacing.lg,
  notificationMargin: spacing.md,
  notificationBorderRadius: 8,
};

// Responsive spacing based on screen size
export const responsiveSpacing = {
  // Small screens (phones)
  small: {
    screenPadding: spacing.md,
    cardPadding: spacing.md,
    modalPadding: spacing.lg,
  },
  
  // Medium screens (large phones, small tablets)
  medium: {
    screenPadding: spacing.lg,
    cardPadding: spacing.lg,
    modalPadding: spacing.xl,
  },
  
  // Large screens (tablets)
  large: {
    screenPadding: spacing.xl,
    cardPadding: spacing.xl,
    modalPadding: spacing['2xl'],
  },
};

// Animation durations
export const animationDurations = {
  fast: 150,
  normal: 250,
  slow: 350,
  slower: 500,
};

// Animation easing
export const animationEasing = {
  easeInOut: 'ease-in-out',
  easeIn: 'ease-in',
  easeOut: 'ease-out',
  linear: 'linear',
};

// Utility functions
export const getSpacing = (size) => {
  return spacing[size] || spacing.md;
};

export const getComponentSpacing = (component, property) => {
  return componentSpacing[component]?.[property] || componentSpacing[component] || spacing.md;
};

export const getResponsiveSpacing = (screenSize, property) => {
  return responsiveSpacing[screenSize]?.[property] || componentSpacing[property] || spacing.md;
};

// Layout helpers
export const layoutHelpers = {
  // Flex helpers
  flex: {
    center: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    centerHorizontal: {
      alignItems: 'center',
    },
    centerVertical: {
      justifyContent: 'center',
    },
    spaceBetween: {
      justifyContent: 'space-between',
    },
    spaceAround: {
      justifyContent: 'space-around',
    },
    spaceEvenly: {
      justifyContent: 'space-evenly',
    },
  },
  
  // Position helpers
  position: {
    absolute: {
      position: 'absolute',
    },
    relative: {
      position: 'relative',
    },
    absoluteFill: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
  },
  
  // Margin helpers
  margin: {
    auto: {
      marginLeft: 'auto',
      marginRight: 'auto',
    },
    horizontal: (size) => ({
      marginHorizontal: getSpacing(size),
    }),
    vertical: (size) => ({
      marginVertical: getSpacing(size),
    }),
    top: (size) => ({
      marginTop: getSpacing(size),
    }),
    bottom: (size) => ({
      marginBottom: getSpacing(size),
    }),
    left: (size) => ({
      marginLeft: getSpacing(size),
    }),
    right: (size) => ({
      marginRight: getSpacing(size),
    }),
  },
  
  // Padding helpers
  padding: {
    horizontal: (size) => ({
      paddingHorizontal: getSpacing(size),
    }),
    vertical: (size) => ({
      paddingVertical: getSpacing(size),
    }),
    top: (size) => ({
      paddingTop: getSpacing(size),
    }),
    bottom: (size) => ({
      paddingBottom: getSpacing(size),
    }),
    left: (size) => ({
      paddingLeft: getSpacing(size),
    }),
    right: (size) => ({
      paddingRight: getSpacing(size),
    }),
  },
};

export default {
  spacing,
  componentSpacing,
  responsiveSpacing,
  animationDurations,
  animationEasing,
  layoutHelpers,
  getSpacing,
  getComponentSpacing,
  getResponsiveSpacing,
};
