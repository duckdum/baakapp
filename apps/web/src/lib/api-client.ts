import axios, { AxiosInstance, AxiosError } from 'axios';
import { toast } from '@/components/ui/use-toast';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

class ApiClient {
  private client: AxiosInstance;
  private refreshing = false;
  private refreshSubscribers: ((token: string) => void)[] = [];

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as any;

        if (error.response?.status === 401 && !originalRequest._retry) {
          if (this.refreshing) {
            return new Promise((resolve) => {
              this.refreshSubscribers.push((token: string) => {
                originalRequest.headers.Authorization = `Bearer ${token}`;
                resolve(this.client(originalRequest));
              });
            });
          }

          originalRequest._retry = true;
          this.refreshing = true;

          try {
            const refreshToken = this.getRefreshToken();
            if (refreshToken) {
              const response = await this.refreshAccessToken(refreshToken);
              const { token } = response.data;

              this.setToken(token);
              this.onRefreshed(token);
              this.refreshSubscribers = [];

              originalRequest.headers.Authorization = `Bearer ${token}`;
              return this.client(originalRequest);
            }
          } catch (refreshError) {
            this.clearAuth();
            window.location.href = '/login';
          } finally {
            this.refreshing = false;
          }
        }

        // Show error toast for non-auth errors
        if (error.response?.status !== 401) {
          const message = (error.response?.data as any)?.error || 'An error occurred';
          toast({
            title: 'Error',
            description: message,
            variant: 'destructive',
          });
        }

        return Promise.reject(error);
      }
    );
  }

  private onRefreshed(token: string) {
    this.refreshSubscribers.forEach((callback) => callback(token));
  }

  private async refreshAccessToken(refreshToken: string) {
    return this.client.post('/api/auth/refresh', { refreshToken });
  }

  private getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('baakapp_auth_token');
    }
    return null;
  }

  private getRefreshToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('baakapp_refresh_token');
    }
    return null;
  }

  private setToken(token: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('baakapp_auth_token', token);
    }
  }

  private clearAuth() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('baakapp_auth_token');
      localStorage.removeItem('baakapp_refresh_token');
      localStorage.removeItem('baakapp_user_data');
    }
  }

  // Auth endpoints
  async login(email: string, password: string) {
    const response = await this.client.post('/api/auth/login', { email, password });
    const { token, refreshToken, user } = response.data;

    if (typeof window !== 'undefined') {
      localStorage.setItem('baakapp_auth_token', token);
      localStorage.setItem('baakapp_refresh_token', refreshToken);
      localStorage.setItem('baakapp_user_data', JSON.stringify(user));
    }

    return response.data;
  }

  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: 'TRAINER' | 'CLIENT';
  }) {
    return this.client.post('/api/auth/register', data);
  }

  async logout() {
    this.clearAuth();
  }

  // User endpoints
  async getCurrentUser() {
    return this.client.get('/api/users/me');
  }

  async updateProfile(data: any) {
    return this.client.patch('/api/users/me', data);
  }

  async getUsers(params?: any) {
    return this.client.get('/api/users', { params });
  }

  // Workout endpoints
  async getMyWorkouts() {
    return this.client.get('/api/workouts/my-workouts');
  }

  async getWorkoutLibrary(params?: any) {
    return this.client.get('/api/workouts/library', { params });
  }

  async getWorkout(id: string) {
    return this.client.get(`/api/workouts/${id}`);
  }

  async createWorkout(data: any) {
    return this.client.post('/api/workouts', data);
  }

  async assignWorkout(workoutId: string, userId: string, scheduledDate?: Date) {
    return this.client.post(`/api/workouts/${workoutId}/assign`, {
      userId,
      scheduledDate,
    });
  }

  async completeWorkout(workoutId: string, data: any) {
    return this.client.post(`/api/workouts/${workoutId}/complete`, data);
  }

  async toggleFavorite(workoutId: string) {
    return this.client.post(`/api/workouts/${workoutId}/favorite`);
  }

  // Class endpoints
  async getClasses(params?: any) {
    return this.client.get('/api/classes', { params });
  }

  async getClass(id: string) {
    return this.client.get(`/api/classes/${id}`);
  }

  async createClass(data: any) {
    return this.client.post('/api/classes', data);
  }

  async bookClass(classId: string) {
    return this.client.post(`/api/classes/${classId}/book`);
  }

  async cancelBooking(classId: string) {
    return this.client.delete(`/api/classes/${classId}/book`);
  }

  async getMyBookings() {
    return this.client.get('/api/classes/my/bookings');
  }

  // Progress endpoints
  async getProgressDashboard(params?: any) {
    return this.client.get('/api/progress/dashboard', { params });
  }

  async recordWeight(data: { weight: number; unit?: string; date?: Date }) {
    return this.client.post('/api/progress/weight', data);
  }

  async recordMeasurements(data: any) {
    return this.client.post('/api/progress/measurements', data);
  }

  async getExerciseProgress(exerciseId: string, period?: string) {
    return this.client.get(`/api/progress/exercise/${exerciseId}`, {
      params: { period },
    });
  }

  async getStreaks() {
    return this.client.get('/api/progress/streaks');
  }
}

export const apiClient = new ApiClient();
export default apiClient;