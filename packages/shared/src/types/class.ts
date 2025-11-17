export enum ClassType {
  PILATES = 'PILATES',
  YOGA = 'YOGA',
  STRENGTH = 'STRENGTH',
  CARDIO = 'CARDIO',
  HIIT = 'HIIT',
  CROSSFIT = 'CROSSFIT',
  BOXING = 'BOXING',
  DANCE = 'DANCE',
  OTHER = 'OTHER',
}

export enum BookingStatus {
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  WAITLISTED = 'WAITLISTED',
  COMPLETED = 'COMPLETED',
}

export interface Class {
  id: string;
  name: string;
  description?: string;
  type: ClassType;
  instructorId: string;
  studioId: string;
  startTime: Date;
  endTime: Date;
  maxCapacity: number;
  isRecurring: boolean;
  recurrenceRule?: string;
  instructor?: User;
  bookings?: Booking[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Booking {
  id: string;
  userId: string;
  classId: string;
  status: BookingStatus;
  checkedIn: boolean;
  user?: User;
  class?: Class;
  createdAt: Date;
  updatedAt: Date;
}

export interface Studio {
  id: string;
  name: string;
  description?: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  phoneNumber?: string;
  email?: string;
  website?: string;
  logo?: string;
}

export interface CreateClassRequest {
  name: string;
  description?: string;
  type: ClassType;
  instructorId: string;
  studioId: string;
  startTime: Date;
  endTime: Date;
  maxCapacity: number;
  isRecurring?: boolean;
  recurrenceRule?: string;
}

export interface BookClassRequest {
  classId: string;
}

import { User } from './user';