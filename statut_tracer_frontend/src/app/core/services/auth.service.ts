import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment.prod';
import {
  AuthResponse,
  AuthTenant,
  AuthUser,
  LoginPayload,
  MeResponse,
  RegisterPayload,
} from '../models/api.models';

const TOKEN_KEY = 'statustracker_token';
const USER_KEY = 'statustracker_user';
const TENANT_KEY = 'statustracker_tenant';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private readonly _token = signal<string | null>(this.readStorage(TOKEN_KEY));
  private readonly _user = signal<AuthUser | null>(this.readJsonStorage<AuthUser>(USER_KEY));
  private readonly _tenant = signal<AuthTenant | null>(this.readJsonStorage<AuthTenant>(TENANT_KEY));

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly tenant = this._tenant.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());

  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, payload)
      .pipe(tap((res) => this.persistSession(res)));
  }

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, payload)
      .pipe(tap((res) => this.persistSession(res)));
  }

  fetchMe(): Observable<MeResponse> {
    return this.http.get<MeResponse>(`${environment.apiUrl}/auth/me`).pipe(
      tap((res) => {
        this._user.set(res.user);
        this._tenant.set(res.tenant);
        this.writeJsonStorage(USER_KEY, res.user);
        this.writeJsonStorage(TENANT_KEY, res.tenant);
      })
    );
  }

  updateTenantContext(partial: Partial<AuthTenant>): void {
    const current = this._tenant();
    if (!current) return;
    const updated: AuthTenant = { ...current, ...partial };
    this._tenant.set(updated);
    this.writeJsonStorage(TENANT_KEY, updated);
  }

  logout(): void {
    this._token.set(null);
    this._user.set(null);
    this._tenant.set(null);
    if (this.isBrowser) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(TENANT_KEY);
    }
    void this.router.navigate(['/login']);
  }

  private persistSession(res: AuthResponse): void {
    this._token.set(res.accessToken);
    this._user.set(res.user);
    this._tenant.set(res.tenant);
    this.writeStorage(TOKEN_KEY, res.accessToken);
    this.writeJsonStorage(USER_KEY, res.user);
    this.writeJsonStorage(TENANT_KEY, res.tenant);
  }

  private readStorage(key: string): string | null {
    if (!this.isBrowser) return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore storage errors
    }
  }

  private readJsonStorage<T>(key: string): T | null {
    const raw = this.readStorage(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  private writeJsonStorage(key: string, value: unknown): void {
    this.writeStorage(key, JSON.stringify(value));
  }
}
