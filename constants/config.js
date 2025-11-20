/**
 * App Configuration Constants
 */

export const APP_CONFIG = {
  APP_NAME: 'Gym Workout Manager',
  APP_VERSION: '1.0.0',
  DEFAULT_ADMIN: {
    username: 'admin',
    password: 'admin123'
  }
};

export const MEMBERSHIP_TYPES = [
  'Monthly',
  'Quarterly',
  'Half-Yearly',
  'Yearly',
  'Personal Training'
];

export const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  LATE: 'late',
  ABSENT: 'absent'
};

export const EXERCISE_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  SKIPPED: 'skipped'
};

export const CUSTOMER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive'
};

export const TIMER_DEFAULTS = {
  WORK_DURATION: 60,
  REST_DURATION: 20,
  REPETITIONS: 10,
  VIBRATION_ENABLED: true,
  WARNING_BEEP_ENABLED: true
};

export const STORAGE_KEYS = {
  ADMIN_CREDENTIALS: 'admin:credentials',
  ADMIN_SESSION: 'admin:session',
  APP_THEME: 'app:theme',
  APP_INITIALIZED: 'app:initialized',
  APP_VERSION: 'app:version',
  CUSTOMERS_INDEX: 'customers:index',
  EXERCISES_LIBRARY: 'exercises:library',
  TIMER_SETTINGS: 'timer:settings'
};

export const DATE_FORMATS = {
  DISPLAY: 'MMM D, YYYY',
  STORAGE: 'YYYY-MM-DD',
  TIME: 'HH:mm',
  FULL: 'YYYY-MM-DD HH:mm:ss'
};

export const VALIDATION = {
  PHONE_LENGTH: 10,
  MIN_PASSWORD_LENGTH: 6,
  MAX_NAME_LENGTH: 50,
  MAX_NOTES_LENGTH: 500
};

export default {
  APP_CONFIG,
  MEMBERSHIP_TYPES,
  ATTENDANCE_STATUS,
  EXERCISE_STATUS,
  CUSTOMER_STATUS,
  TIMER_DEFAULTS,
  STORAGE_KEYS,
  DATE_FORMATS,
  VALIDATION
};
