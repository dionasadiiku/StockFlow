import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthResponse, LoginRequest } from './models';

const STORAGE_KEY = 'stockflow.auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private baseUrl = 'https://localhost:7114/api';

  // The current session, restored from localStorage when the page loads
  private session = signal<AuthResponse | null>(this.load());

  isLoggedIn = computed(() => this.isValid(this.session()));
  isAdmin = computed(() => this.isValid(this.session()) && !!this.session()?.roles.includes('Admin'));
  fullName = computed(() => this.session()?.fullName ?? '');
  roleLabel = computed(() => this.session()?.roles.join(', ') ?? '');

  // Used by the interceptor
  get token(): string | null {
    const s = this.session();
    return this.isValid(s) ? s!.token : null;
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, request).pipe(
      tap(response => {
        this.session.set(response);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(response));
      })
    );
  }

  logout() {
    this.session.set(null);
    localStorage.removeItem(STORAGE_KEY);
    this.router.navigate(['/login']);
  }

  private isValid(s: AuthResponse | null): boolean {
    return !!s && new Date(s.expiresAt) > new Date();
  }

  private load(): AuthResponse | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthResponse) : null;
    } catch {
      return null;
    }
  }
}