export interface ProgressMetric {
  id: string;
  userId: string;
  type: string;
  value: number;
  unit?: string;
  date: Date;
  createdAt: Date;
}

export interface WeightEntry {
  id: string;
  userId: string;
  weight: number;
  unit: string;
  date: Date;
  createdAt: Date;
}

export interface Measurement {
  id: string;
  userId: string;
  chest?: number;
  waist?: number;
  hips?: number;
  leftArm?: number;
  rightArm?: number;
  leftThigh?: number;
  rightThigh?: number;
  neck?: number;
  shoulders?: number;
  unit: string;
  date: Date;
  notes?: string;
  createdAt: Date;
}

export interface ProgressDashboard {
  stats: {
    workoutsCompleted: number;
    totalDuration: number;
    currentStreak: number;
    longestStreak: number;
    favoriteCategory?: string;
  };
  recentWorkouts: WorkoutCompletion[];
  weightProgress: WeightEntry[];
  measurements: Measurement[];
}

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  weeklyGoal: number;
  weeklyProgress: number;
  calendar: Record<string, boolean>; // date string -> completed
}

export interface RecordWeightRequest {
  weight: number;
  unit?: string;
  date?: Date;
}

export interface RecordMeasurementsRequest {
  chest?: number;
  waist?: number;
  hips?: number;
  leftArm?: number;
  rightArm?: number;
  leftThigh?: number;
  rightThigh?: number;
  neck?: number;
  shoulders?: number;
  unit?: string;
  date?: Date;
  notes?: string;
}

import { WorkoutCompletion } from './workout';