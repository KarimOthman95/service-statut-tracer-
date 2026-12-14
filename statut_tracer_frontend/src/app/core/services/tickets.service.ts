import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.prod';
import {
  CreateTicketPayload,
  Ticket,
  TicketListResponse,
  TicketNoteItem,
  TicketStatus,
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class TicketsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tickets`;

  list(filters?: { search?: string; status?: TicketStatus | '' }): Observable<TicketListResponse> {
    let params = new HttpParams();
    if (filters?.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    return this.http.get<TicketListResponse>(this.baseUrl, { params });
  }

  getById(id: string): Observable<Ticket> {
    return this.http.get<Ticket>(`${this.baseUrl}/${id}`);
  }

  create(payload: CreateTicketPayload): Observable<Ticket> {
    return this.http.post<Ticket>(this.baseUrl, payload);
  }

  updateStatus(id: string, status: TicketStatus): Observable<Ticket> {
    return this.http.patch<Ticket>(`${this.baseUrl}/${id}/status`, { status });
  }

  addNote(id: string, content: string): Observable<TicketNoteItem> {
    return this.http.post<TicketNoteItem>(`${this.baseUrl}/${id}/notes`, { content });
  }
}
