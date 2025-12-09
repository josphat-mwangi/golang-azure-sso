import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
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

  constructor(private http: HttpClient) {
    this.currentUserSubject = new BehaviorSubject<User | null>(null);
    this.currentUser = this.currentUserSubject.asObservable();

    // Check if user is already authenticated
    if (this.getToken()) {
      this.loadCurrentUser();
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
    this.loadCurrentUser();
  }

  loadCurrentUser(): void {
    this.http.get<User>(`${environment.apiUrl}/auth/user`).subscribe({
      next: (user) => {
        this.currentUserSubject.next(user);
      },
      error: (error) => {
        console.error('Failed to load user:', error);
        this.logout();
      },
    });
  }

  logout(): void {
    this.removeToken();
    this.currentUserSubject.next(null);
    this.http.post(`${environment.apiUrl}/auth/logout`, {}).subscribe(() => {
      // Logout successful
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
