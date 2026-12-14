import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.prod';
import { PublicTicket } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class PublicTrackingService {
  private readonly http = inject(HttpClient);

  getTicketByCode(code: string): Observable<PublicTicket> {
    const cleanCode = encodeURIComponent(code.trim().toUpperCase());
    return this.http.get<PublicTicket>(`${environment.apiUrl}/public/tickets/${cleanCode}`);
  }
}
