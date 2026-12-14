import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment.prod';
import { TenantProfile } from '../models/api.models';
import { AuthService } from './auth.service';

export interface UpdateTenantSettingsPayload {
  name?: string;
  whatsappNumber?: string;
  logo?: File | null;
}

@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly baseUrl = `${environment.apiUrl}/tenant`;

  private readonly _profile = signal<TenantProfile | null>(null);
  readonly profile = this._profile.asReadonly();

  getMe(): Observable<TenantProfile> {
    return this.http.get<TenantProfile>(`${this.baseUrl}/me`).pipe(
      tap((profile) => {
        this._profile.set(profile);
        this.auth.updateTenantContext({
          name: profile.name,
          plan: profile.plan,
          logoUrl: profile.logoUrl,
          whatsappNumber: profile.whatsappNumber,
        });
      })
    );
  }

  updateSettings(payload: UpdateTenantSettingsPayload): Observable<TenantProfile> {
    let body: FormData | Record<string, string | undefined>;
    if (payload.logo) {
      const formData = new FormData();
      if (payload.name !== undefined) {
        formData.append('name', payload.name);
      }
      if (payload.whatsappNumber !== undefined) {
        formData.append('whatsappNumber', payload.whatsappNumber);
      }
      formData.append('logo', payload.logo);
      body = formData;
    } else {
      body = {
        ...(payload.name !== undefined ? { name: payload.name } : {}),
        ...(payload.whatsappNumber !== undefined ? { whatsappNumber: payload.whatsappNumber } : {}),
      };
    }

    return this.http.patch<TenantProfile>(`${this.baseUrl}/settings`, body).pipe(
      tap((updated) => {
        const current = this._profile();
        this._profile.set(current ? { ...current, ...updated } : updated);
        this.auth.updateTenantContext({
          name: updated.name,
          logoUrl: updated.logoUrl,
          whatsappNumber: updated.whatsappNumber,
        });
      })
    );
  }

  upgradeToPro(paymentMethod = 'card'): Observable<TenantProfile> {
    return this.http.post<TenantProfile>(`${this.baseUrl}/upgrade`, { paymentMethod }).pipe(
      tap((updated) => {
        this._profile.set(updated);
        this.auth.updateTenantContext({ plan: updated.plan });
      })
    );
  }
}
