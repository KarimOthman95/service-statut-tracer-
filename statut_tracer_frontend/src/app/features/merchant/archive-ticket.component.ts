import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, NgOptimizedImage } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TicketsService } from '../../core/services/tickets.service';
import { TenantService } from '../../core/services/tenant.service';
import { Ticket } from '../../core/models/api.models';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-archive-ticket',
  standalone: true,
  imports: [DatePipe, DecimalPipe, NgOptimizedImage, ReactiveFormsModule, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <!-- Page Header -->
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-navy-900">Archives</h1>
        <p class="text-sm text-navy-600 mt-0.5">Commandes livrées et archivées</p>
      </div>

      <!-- Search -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3 flex-1">
          <input
            type="search"
            [formControl]="searchControl"
            (keyup.enter)="loadArchivedTickets()"
            placeholder="Rechercher par nom ou code"
            aria-label="Filtrer les tickets archivés par nom ou code"
            class="w-full sm:w-72 rounded-lg border border-lavender-border px-3.5 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
          />

          <button
            type="button"
            (click)="loadArchivedTickets()"
            class="px-4 py-2 rounded-lg border border-lavender-border text-sm font-semibold text-navy-900 hover:bg-navy-50 transition"
          >
            Filtrer
          </button>
        </div>

        <span class="text-xs font-medium text-navy-600">
          {{ tickets().length }} résultat{{ tickets().length > 1 ? 's' : '' }}
        </span>
      </div>

      @if (errorMessage()) {
        <div class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {{ errorMessage() }}
        </div>
      }

      <!-- Table -->
      <div class="rounded-2xl border border-lavender-border bg-white overflow-hidden">
        @if (loading()) {
          <div class="p-8 text-center text-sm text-navy-600">Chargement des archives...</div>
        } @else if (tickets().length === 0) {
          <div class="p-10 text-center space-y-3">
            <p class="text-sm font-semibold text-navy-900">Aucun ticket archivé.</p>
            <p class="text-xs text-navy-600">Les tickets archivés depuis le tableau de bord apparaîtront ici.</p>
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-navy-50/80 border-b border-lavender-border text-xs font-bold text-navy-900">
                  <th class="py-3.5 px-4">Code</th>
                  <th class="py-3.5 px-4">Client</th>
                  <th class="py-3.5 px-4">Appareil / Service</th>
                  <th class="py-3.5 px-4 hidden md:table-cell">Panne / Détail</th>
                  <th class="py-3.5 px-4">Statut</th>
                  <th class="py-3.5 px-4">Tarif</th>
                  <th class="py-3.5 px-4 hidden sm:table-cell">Mis à jour</th>
                  <th class="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-lavender-border text-sm">
                @for (ticket of paginatedTickets(); track ticket.id) {
                  <tr
                    (click)="openTicket(ticket.id)"
                    class="hover:bg-navy-50/40 cursor-pointer transition"
                  >
                    <td class="py-3.5 px-4 font-bold text-navy-900 whitespace-nowrap">
                      {{ ticket.trackingCode }}
                    </td>
                    <td class="py-3.5 px-4 font-medium text-navy-900">
                      {{ ticket.clientName }}
                    </td>
                    <td class="py-3.5 px-4 text-navy-800">
                      {{ ticket.deviceType }}
                    </td>
                    <td class="py-3.5 px-4 text-navy-600 hidden md:table-cell max-w-[200px] truncate">
                      {{ ticket.issueDescription }}
                    </td>
                    <td class="py-3.5 px-4">
                      <app-status-badge [status]="ticket.status" />
                    </td>
                    <td class="py-3.5 px-4 font-semibold text-navy-900 whitespace-nowrap">
                      {{ ticket.estimatedPrice | number: '1.0-2' }} TND
                    </td>
                    <td class="py-3.5 px-4 text-xs text-navy-600 hidden sm:table-cell whitespace-nowrap">
                      {{ ticket.updatedAt | date: 'dd/MM HH:mm' }}
                    </td>
                    <td class="py-3.5 px-4 text-right" (click)="$event.stopPropagation()">
                      <button
                        type="button"
                        [disabled]="updatingId() === ticket.id"
                        (click)="restoreTicket(ticket)"
                        aria-label="Restaurer le ticket sur le tableau de bord"
                        title="Restaurer sur le tableau de bord"
                        class="p-1.5 rounded-lg border border-lavender-border bg-white hover:bg-navy-50 disabled:opacity-50 transition inline-flex items-center justify-center"
                      >
                        <img ngSrc="/archive-alt-svgrepo-com.svg" width="16" height="16" alt="" aria-hidden="true" class="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          @if (totalPages() > 1) {
            <div class="px-4 py-3 border-t border-lavender-border flex items-center justify-between text-xs text-navy-600">
              <span>Page {{ currentPage() }} sur {{ totalPages() }}</span>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  [disabled]="currentPage() === 1"
                  (click)="currentPage.set(currentPage() - 1)"
                  class="px-2.5 py-1 rounded border border-lavender-border disabled:opacity-40 hover:bg-navy-50"
                >
                  ‹
                </button>
                <button
                  type="button"
                  [disabled]="currentPage() === totalPages()"
                  (click)="currentPage.set(currentPage() + 1)"
                  class="px-2.5 py-1 rounded border border-lavender-border disabled:opacity-40 hover:bg-navy-50"
                >
                  ›
                </button>
              </div>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class ArchiveTicketComponent implements OnInit {
  private readonly ticketsService = inject(TicketsService);
  private readonly tenantService = inject(TenantService);
  private readonly router = inject(Router);

  readonly tickets = signal<Ticket[]>([]);
  readonly loading = signal(true);
  readonly updatingId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly currentPage = signal(1);
  readonly pageSize = 8;

  readonly searchControl = new FormControl('', { nonNullable: true });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.tickets().length / this.pageSize)));
  readonly paginatedTickets = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.tickets().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    this.loadArchivedTickets();
  }

  loadArchivedTickets(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.ticketsService
      .list({
        search: this.searchControl.value,
        status: 'ARCHIVED',
      })
      .subscribe({
        next: (res) => {
          this.tickets.set(res.items.filter((t) => t.status === 'ARCHIVED'));
          this.currentPage.set(1);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  restoreTicket(ticket: Ticket): void {
    this.updatingId.set(ticket.id);
    this.errorMessage.set(null);
    this.ticketsService.updateStatus(ticket.id, 'READY').subscribe({
      next: () => {
        this.updatingId.set(null);
        this.loadArchivedTickets();
        this.tenantService.getMe().subscribe({ error: () => undefined });
      },
      error: (err) => {
        this.updatingId.set(null);
        if (err?.status === 403) {
          this.errorMessage.set('Limite du plan Gratuit atteinte (10 tickets actifs maximum). Passez à Pro ou archivez un autre ticket.');
        } else {
          this.errorMessage.set('Impossible de restaurer ce ticket.');
        }
      },
    });
  }

  openTicket(id: string): void {
    void this.router.navigate(['/app/tickets', id]);
  }
}
