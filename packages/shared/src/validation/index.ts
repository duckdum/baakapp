import { z } from 'zod';

// User validation schemas
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain uppercase, lowercase, and number'
    ),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  role: z.enum(['TRAINER', 'CLIENT']),
  phoneNumber: z.string().optional(),
});

export const updateProfileSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phoneNumber: z.string().optional(),
  dateOfBirth: z.string().datetime().optional(),
});

// Workout validation schemas
export const createWorkoutSchema = z.object({
  name: z.string().min(1, 'Workout name is required'),
  description: z.string().optional(),
  duration: z.number().min(1, 'Duration must be at least 1 minute'),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']),
  categoryId: z.string().min(1, 'Category is required'),
  exercises: z.array(
    z.object({
      name: z.string().min(1),
      description: z.string().optional(),
      instructions: z.array(z.string()),
      videoUrl: z.string().url().optional(),
      thumbnailUrl: z.string().url().optional(),
      sets: z.number().positive().optional(),
      reps: z.number().positive().optional(),
      duration: z.number().positive().optional(),
      restTime: z.number().positive().optional(),
      targetMuscles: z.array(z.string()),
      equipment: z.array(z.string()),
      order: z.number().int().positive(),
    })
  ).min(1, 'At least one exercise is required'),
  isPublic: z.boolean().optional(),
});

export const completeWorkoutSchema = z.object({
  workoutId: z.string().min(1),
  duration: z.number().min(1),
  caloriesBurned: z.number().positive().optional(),
  notes: z.string().optional(),
  metrics: z.record(z.any()).optional(),
});

// Class validation schemas
export const createClassSchema = z.object({
  name: z.string().min(1, 'Class name is required'),
  description: z.string().optional(),
  type: z.enum(['PILATES', 'YOGA', 'STRENGTH', 'CARDIO', 'HIIT', 'CROSSFIT', 'BOXING', 'DANCE', 'OTHER']),
  instructorId: z.string().min(1),
  studioId: z.string().min(1),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  maxCapacity: z.number().int().positive(),
  isRecurring: z.boolean().optional(),
  recurrenceRule: z.string().optional(),
});

// Progress validation schemas
export const recordWeightSchema = z.object({
  weight: z.number().positive('Weight must be positive'),
  unit: z.enum(['kg', 'lb']).optional().default('kg'),
  date: z.string().datetime().optional(),
});

export const recordMeasurementsSchema = z.object({
  chest: z.number().positive().optional(),
  waist: z.number().positive().optional(),
  hips: z.number().positive().optional(),
  leftArm: z.number().positive().optional(),
  rightArm: z.number().positive().optional(),
  leftThigh: z.number().positive().optional(),
  rightThigh: z.number().positive().optional(),
  neck: z.number().positive().optional(),
  shoulders: z.number().positive().optional(),
  unit: z.enum(['cm', 'in']).optional().default('cm'),
  date: z.string().datetime().optional(),
  notes: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateWorkoutInput = z.infer<typeof createWorkoutSchema>;
export type CompleteWorkoutInput = z.infer<typeof completeWorkoutSchema>;
export type CreateClassInput = z.infer<typeof createClassSchema>;
export type RecordWeightInput = z.infer<typeof recordWeightSchema>;
export type RecordMeasurementsInput = z.infer<typeof recordMeasurementsSchema>;