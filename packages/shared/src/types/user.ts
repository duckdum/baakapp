export enum UserRole {
  ADMIN = 'ADMIN',
  TRAINER = 'TRAINER',
  CLIENT = 'CLIENT',
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  dateOfBirth?: Date;
  profileImage?: string;
  role: UserRole;
  isActive: boolean;
  studioId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TrainerClient {
  id: string;
  trainerId: string;
  clientId: string;
  startDate: Date;
  endDate?: Date;
  isActive: boolean;
  notes?: string;
}

export interface AuthTokens {
  token: string;
  refreshToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phoneNumber?: string;
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  dateOfBirth?: Date;
}