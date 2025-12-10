import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface User {
  email: string;
  name: string;
  sub: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser: Observable<User | null>;
  private tokenKey = 'auth_token';
  private userVerificationPromise: Promise<boolean> | null = null;

  constructor(private http: HttpClient) {
    this.currentUserSubject = new BehaviorSubject<User | null>(null);
    this.currentUser = this.currentUserSubject.asObservable();
    // Don't call verifyAndLoadUser here to avoid circular dependency
    // The auth guard will trigger verification when needed
  }

  private async verifyAndLoadUser(): Promise<boolean> {
    try {
      const user = await firstValueFrom(
        this.http.get<User>(`${environment.apiUrl}/auth/user`)
      );
      this.currentUserSubject.next(user);
      return true;
    } catch (error) {
      console.error('Failed to verify user:', error);

      // Only clear token if it's a 401 (unauthorized) error
      // For other errors (network, server errors), keep the token
      if (error instanceof HttpErrorResponse && error.status === 401) {
        console.log('Token is invalid (401), clearing localStorage');
        this.removeToken();
        this.currentUserSubject.next(null);
        return false;
      }

      // For network errors or other issues, keep the token but return false
      // This prevents clearing valid tokens due to temporary network issues
      console.log('Verification failed due to non-401 error, keeping token');
      return true; // Allow access since we have a token and error wasn't 401
    }
  }

  public get currentUserValue(): User | null {
    return this.currentUserSubject.value;
  }

  login(): void {
    // Redirect to backend login endpoint
    window.location.href = `${environment.apiUrl}/auth/login`;
  }

  handleCallback(token: string): void {
    this.setToken(token);
    this.userVerificationPromise = this.verifyAndLoadUser();
  }

  async checkAuthentication(): Promise<boolean> {
    // If no token, return false immediately
    if (!this.getToken()) {
      return false;
    }

    // If verification is in progress, wait for it
    if (this.userVerificationPromise) {
      return await this.userVerificationPromise;
    }

    // If we have a token but no verification promise, verify now
    this.userVerificationPromise = this.verifyAndLoadUser();
    return await this.userVerificationPromise;
  }

  logout(): void {
    this.removeToken();
    this.currentUserSubject.next(null);
    this.userVerificationPromise = null;
    // Call logout endpoint but ignore errors to prevent infinite loop
    this.http.post(`${environment.apiUrl}/auth/logout`, {}).subscribe({
      next: () => {
        // Logout successful
      },
      error: () => {
        // Ignore errors during logout (already cleared local state)
      }
    });
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  setToken(token: string): void {
    localStorage.setItem(this.tokenKey, token);
  }

  removeToken(): void {
    localStorage.removeItem(this.tokenKey);
  }
}
