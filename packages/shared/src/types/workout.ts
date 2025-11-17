export enum WorkoutDifficulty {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  EXPERT = 'EXPERT',
}

export interface Workout {
  id: string;
  name: string;
  description?: string;
  duration: number; // minutes
  difficulty: WorkoutDifficulty;
  categoryId: string;
  creatorId: string;
  isPublic: boolean;
  exercises?: Exercise[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Exercise {
  id: string;
  name: string;
  description?: string;
  instructions: string[];
  videoUrl?: string;
  thumbnailUrl?: string;
  sets?: number;
  reps?: number;
  duration?: number; // seconds
  restTime?: number; // seconds
  targetMuscles: string[];
  equipment: string[];
  order: number;
}

export interface UserWorkout {
  id: string;
  userId: string;
  workoutId: string;
  scheduledDate?: Date;
  notes?: string;
  workout?: Workout;
}

export interface WorkoutCompletion {
  id: string;
  userId: string;
  workoutId: string;
  completedAt: Date;
  duration: number; // minutes
  caloriesBurned?: number;
  notes?: string;
  metrics?: Record<string, any>;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
}

export interface CreateWorkoutRequest {
  name: string;
  description?: string;
  duration: number;
  difficulty: WorkoutDifficulty;
  categoryId: string;
  exercises: Omit<Exercise, 'id'>[];
  isPublic?: boolean;
}

export interface AssignWorkoutRequest {
  userId: string;
  workoutId: string;
  scheduledDate?: Date;
  notes?: string;
}

export interface CompleteWorkoutRequest {
  workoutId: string;
  duration: number;
  caloriesBurned?: number;
  notes?: string;
  metrics?: Record<string, any>;
}