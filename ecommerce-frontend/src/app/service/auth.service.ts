import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:4000/api/v1/auth';
  private currentUserSubject = new BehaviorSubject<any>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    // ✅ Check if running in a browser before accessing localStorage
    if (typeof window !== 'undefined' && window.localStorage) {
      const user = localStorage.getItem('currentUser');
      if (user) {
        this.currentUserSubject.next(JSON.parse(user));
      }
    }
  }

  // ✅ Safe localStorage helper
  private saveToLocalStorage(key: string, value: any) {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  }

  private getFromLocalStorage(key: string): any {
    if (typeof window !== 'undefined' && window.localStorage) {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    }
    return null;
  }

  private removeFromLocalStorage(key: string) {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem(key);
    }
  }

  // Register new user
  register(userData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, userData);
  }

  // Login user
  login(email: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, { email, password }).pipe(
      tap((response: any) => {
        if (response && response.token) {
          // ✅ Use safe helpers
          this.saveToLocalStorage('currentUser', response.user);
          this.saveToLocalStorage('token', response.token);
          console.log('Login response:', response);
          console.log('Token stored:', localStorage.getItem('token')); 
          this.currentUserSubject.next(response.user); // Update the BehaviorSubject;
        }
      })
    );
  }

  // Logout user
  logout() {
    this.removeFromLocalStorage('currentUser');
    this.removeFromLocalStorage('token');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  // Check if user is logged in
isLoggedIn(): boolean {
  if (typeof window !== 'undefined' && window.localStorage) {
    return !!localStorage.getItem('token');
  }
  return false;
}

getCurrentUser(): any {
  const userStr = localStorage.getItem('currentUser');
  return userStr ? JSON.parse(userStr) : null;
}

  // Get token
  getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  }
}
