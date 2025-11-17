export const APP_NAME = 'BaakApp';
export const APP_VERSION = '1.0.0';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'baakapp_auth_token',
  REFRESH_TOKEN: 'baakapp_refresh_token',
  USER_DATA: 'baakapp_user_data',
  THEME: 'baakapp_theme',
} as const;

export const QUERY_KEYS = {
  USER: 'user',
  USERS: 'users',
  WORKOUTS: 'workouts',
  WORKOUT: 'workout',
  CLASSES: 'classes',
  CLASS: 'class',
  BOOKINGS: 'bookings',
  PROGRESS: 'progress',
  CATEGORIES: 'categories',
  NOTIFICATIONS: 'notifications',
} as const;

export const ERROR_MESSAGES = {
  UNAUTHORIZED: 'You are not authorized to perform this action',
  NETWORK_ERROR: 'Network error. Please check your connection',
  INVALID_CREDENTIALS: 'Invalid email or password',
  USER_EXISTS: 'User with this email already exists',
  NOT_FOUND: 'Resource not found',
  SERVER_ERROR: 'Something went wrong. Please try again later',
} as const;

export const SUCCESS_MESSAGES = {
  LOGIN: 'Successfully logged in',
  LOGOUT: 'Successfully logged out',
  REGISTER: 'Account created successfully',
  PROFILE_UPDATE: 'Profile updated successfully',
  WORKOUT_COMPLETED: 'Workout completed successfully',
  CLASS_BOOKED: 'Class booked successfully',
  CLASS_CANCELLED: 'Booking cancelled successfully',
} as const;

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;

export const FILE_UPLOAD = {
  MAX_IMAGE_SIZE: 5 * 1024 * 1024, // 5MB
  MAX_VIDEO_SIZE: 50 * 1024 * 1024, // 50MB
  ACCEPTED_IMAGE_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  ACCEPTED_VIDEO_TYPES: ['video/mp4', 'video/quicktime', 'video/x-msvideo'],
} as const;

export const WORKOUT_CATEGORIES = [
  { value: 'strength', label: 'Strength Training', icon: '💪' },
  { value: 'cardio', label: 'Cardio', icon: '🏃' },
  { value: 'flexibility', label: 'Flexibility', icon: '🧘' },
  { value: 'core', label: 'Core', icon: '🎯' },
  { value: 'hiit', label: 'HIIT', icon: '⚡' },
  { value: 'recovery', label: 'Recovery', icon: '🌿' },
] as const;

export const MUSCLE_GROUPS = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Core',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
] as const;

export const EQUIPMENT = [
  'None',
  'Dumbbells',
  'Barbell',
  'Resistance Bands',
  'Kettlebell',
  'Medicine Ball',
  'Pull-up Bar',
  'Bench',
  'Cable Machine',
  'Treadmill',
  'Bike',
  'Rowing Machine',
] as const;