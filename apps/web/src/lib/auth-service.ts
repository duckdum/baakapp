interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'TRAINER' | 'CLIENT';
  profileImage?: string;
}

class AuthService {
  private readonly TOKEN_KEY = 'baakapp_auth_token';
  private readonly REFRESH_TOKEN_KEY = 'baakapp_refresh_token';
  private readonly USER_KEY = 'baakapp_user_data';

  // Store tokens and user data
  login(token: string, refreshToken: string, user: User) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(this.TOKEN_KEY, token);
      localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    }
  }

  // Get the current token
  getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(this.TOKEN_KEY);
    }
    return null;
  }

  // Get the refresh token
  getRefreshToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(this.REFRESH_TOKEN_KEY);
    }
    return null;
  }

  // Get the current user
  getUser(): User | null {
    if (typeof window !== 'undefined') {
      const userStr = localStorage.getItem(this.USER_KEY);
      if (userStr) {
        try {
          return JSON.parse(userStr);
        } catch {
          return null;
        }
      }
    }
    return null;
  }

  // Update the stored token
  updateToken(token: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(this.TOKEN_KEY, token);
    }
  }

  // Update the stored user
  updateUser(user: User) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    }
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return this.getToken() !== null && this.getUser() !== null;
  }

  // Clear all auth data
  logout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.REFRESH_TOKEN_KEY);
      localStorage.removeItem(this.USER_KEY);
    }
  }

  // Refresh the token
  async refreshToken(): Promise<string | null> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return null;

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (response.ok) {
        const data = await response.json();
        this.updateToken(data.token);
        return data.token;
      }
    } catch (error) {
      console.error('Failed to refresh token:', error);
    }

    return null;
  }

  // Make an authenticated request with auto-refresh on 401
  async authenticatedFetch(url: string, options: RequestInit = {}): Promise<Response> {
    let token = this.getToken();

    const makeRequest = (authToken: string) => {
      return fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${authToken}`,
        },
      });
    };

    if (!token) {
      throw new Error('No authentication token');
    }

    let response = await makeRequest(token);

    // If unauthorized, try to refresh token
    if (response.status === 401) {
      const newToken = await this.refreshToken();
      if (newToken) {
        response = await makeRequest(newToken);
      } else {
        // Refresh failed, logout
        this.logout();
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }

    return response;
  }
}

export const authService = new AuthService();