import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, NgOptimizedImage } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TicketsService } from '../../core/services/tickets.service';
import { TenantService } from '../../core/services/tenant.service';
import { NEXT_STATUS, Ticket, TicketListMeta, TicketStatus } from '../../core/models/api.models';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, DecimalPipe, NgOptimizedImage, ReactiveFormsModule, RouterLink, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <!-- Page Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-navy-900">Tableau de bord</h1>
          <p class="text-sm text-navy-600 mt-0.5">Vue d'ensemble de vos commandes actives</p>
        </div>
        <a
          routerLink="/app/tickets/new"
          class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold shadow-sm transition"
        >
          <span>+ Nouveau ticket</span>
        </a>
      </div>

      <!-- 4 KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="rounded-2xl border border-lavender-border bg-white p-5 flex items-start justify-between">
          <div>
            <p class="text-xs font-medium text-navy-600">Tickets actifs</p>
            <p class="mt-2 text-2xl sm:text-3xl font-extrabold text-navy-900">{{ activeCount() }}</p>
          </div>
          <span class="w-9 h-9 rounded-lg bg-navy-50 text-navy-700 flex items-center justify-center">
            <img ngSrc="/ticket-svgrepo-com.svg" width="20" height="20" alt="" aria-hidden="true" class="w-5 h-5" />
          </span>
        </div>

        <div class="rounded-2xl border border-lavender-border bg-white p-5 flex items-start justify-between">
          <div>
            <p class="text-xs font-medium text-navy-600">En cours</p>
            <p class="mt-2 text-2xl sm:text-3xl font-extrabold text-navy-900">{{ inProgressCount() }}</p>
          </div>
          <span class="w-9 h-9 rounded-lg bg-coral-50 text-coral-600 flex items-center justify-center">
            <img ngSrc="/clock-svgrepo-com.svg" width="20" height="20" alt="" aria-hidden="true" class="w-5 h-5" />
          </span>
        </div>

        <div class="rounded-2xl border border-lavender-border bg-white p-5 flex items-start justify-between">
          <div>
            <p class="text-xs font-medium text-navy-600">Prêts à récupérer</p>
            <p class="mt-2 text-2xl sm:text-3xl font-extrabold text-navy-900">{{ readyCount() }}</p>
          </div>
          <span class="w-9 h-9 rounded-lg bg-amberwarm-50 text-amberwarm-500 flex items-center justify-center">
            <img ngSrc="/check-mark-svgrepo-com.svg" width="20" height="20" alt="" aria-hidden="true" class="w-5 h-5" />
          </span>
        </div>

        <div class="rounded-2xl border border-lavender-border bg-white p-5 flex items-start justify-between">
          <div>
            <p class="text-xs font-medium text-navy-600">Livrés / Archivés</p>
            <p class="mt-2 text-2xl sm:text-3xl font-extrabold text-navy-900">{{ archivedCount() }}</p>
          </div>
          <span class="w-9 h-9 rounded-lg bg-navy-50 text-navy-700 flex items-center justify-center">
            <img ngSrc="/package-svgrepo-com.svg" width="20" height="20" alt="" aria-hidden="true" class="w-5 h-5" />
          </span>
        </div>
      </div>

      <!-- Quota Banner for Free plan -->
      @if (meta()?.plan === 'FREE') {
        <div class="rounded-2xl border border-lavender-border bg-white p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <p class="text-sm font-bold text-navy-900">
            Plan Gratuit — {{ meta()?.activeCount ?? 0 }} / {{ meta()?.maxActiveTickets ?? 10 }} tickets actifs utilisés
          </p>
          <div class="flex items-center gap-4 flex-1 max-w-md">
            <div class="flex-1 h-2.5 rounded-full bg-navy-100 overflow-hidden">
              <div
                class="h-full rounded-full bg-amberwarm-400 transition-all duration-300"
                [style.width.%]="quotaPercent()"
              ></div>
            </div>
            <span class="text-xs font-semibold text-navy-700 whitespace-nowrap">{{ quotaPercent() }} %</span>
          </div>
          <a
            routerLink="/app/subscription"
            class="px-5 py-2 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-xs sm:text-sm font-semibold text-center transition"
          >
            Passer à Pro
          </a>
        </div>
      }

      <!-- Filters -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3 flex-1">
          <input
            type="search"
            [formControl]="searchControl"
            (keyup.enter)="loadTickets()"
            placeholder="Rechercher par nom ou code"
            aria-label="Filtrer les tickets par nom ou code"
            class="w-full sm:w-72 rounded-lg border border-lavender-border px-3.5 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
          />

          <select
            [formControl]="statusControl"
            (change)="loadTickets()"
            aria-label="Filtrer par statut"
            class="rounded-lg border border-lavender-border px-3.5 py-2 text-sm font-medium text-navy-900 bg-white focus:outline-none focus:ring-2 focus:ring-navy-600"
          >
            <option value="">Statut : Tous</option>
            <option value="RECEIVED">Reçu</option>
            <option value="IN_PROGRESS">En cours</option>
            <option value="READY">Prêt</option>
            <option value="ARCHIVED">Livré / Archivé</option>
          </select>

          <button
            type="button"
            (click)="loadTickets()"
            class="px-4 py-2 rounded-lg border border-lavender-border text-sm font-semibold text-navy-900 hover:bg-navy-50 transition"
          >
            Filtrer
          </button>
        </div>

        <span class="text-xs font-medium text-navy-600">
          {{ tableTickets().length }} résultat{{ tableTickets().length > 1 ? 's' : '' }}
        </span>
      </div>

      <!-- Table -->
      <div class="rounded-2xl border border-lavender-border bg-white overflow-hidden">
        @if (loading()) {
          <div class="p-8 text-center text-sm text-navy-600">Chargement des tickets...</div>
        } @else if (tableTickets().length === 0) {
          <div class="p-10 text-center space-y-3">
            <p class="text-sm font-semibold text-navy-900">Aucun ticket trouvé.</p>
            <p class="text-xs text-navy-600">Créez votre premier ticket pour commencer le suivi en temps réel.</p>
            <a
              routerLink="/app/tickets/new"
              class="inline-block px-4 py-2 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-xs font-semibold transition"
            >
              + Nouveau ticket
            </a>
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
                      @if (getNextAction(ticket.status); as action) {
                        <button
                          type="button"
                          [disabled]="updatingId() === ticket.id"
                          (click)="advanceStatus(ticket, action.status)"
                          class="px-3.5 py-1.5 rounded-lg border border-navy-200 bg-white hover:bg-navy-50 text-xs font-semibold text-navy-900 disabled:opacity-50 transition whitespace-nowrap"
                        >
                          {{ updatingId() === ticket.id ? '...' : action.label }}
                        </button>
                      } @else {
                        <a
                          [routerLink]="['/app/tickets', ticket.id]"
                          class="inline-block px-3.5 py-1.5 rounded-lg border border-lavender-border text-xs font-semibold text-navy-600 hover:bg-navy-50"
                        >
                          Voir
                        </a>
                      }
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
export class DashboardComponent implements OnInit {
  private readonly ticketsService = inject(TicketsService);
  private readonly tenantService = inject(TenantService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly tickets = signal<Ticket[]>([]);
  readonly meta = signal<TicketListMeta | null>(null);
  readonly loading = signal(true);
  readonly updatingId = signal<string | null>(null);
  readonly currentPage = signal(1);
  readonly pageSize = 8;

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly statusControl = new FormControl<TicketStatus | ''>('', { nonNullable: true });

  readonly activeCount = computed(() => this.meta()?.activeCount ?? 0);
  readonly inProgressCount = computed(() => this.tickets().filter((t) => t.status === 'IN_PROGRESS').length);
  readonly readyCount = computed(() => this.tickets().filter((t) => t.status === 'READY').length);
  readonly archivedCount = computed(() => this.tickets().filter((t) => t.status === 'ARCHIVED').length);

  readonly quotaPercent = computed(() => {
    const m = this.meta();
    if (!m || !m.maxActiveTickets) return 0;
    return Math.min(100, Math.round((m.activeCount / m.maxActiveTickets) * 100));
  });

  readonly tableTickets = computed(() =>
    this.statusControl.value === 'ARCHIVED'
      ? this.tickets()
      : this.tickets().filter((t) => t.status !== 'ARCHIVED')
  );

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.tableTickets().length / this.pageSize)));
  readonly paginatedTickets = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.tableTickets().slice(start, start + this.pageSize);
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const search = params.get('search') ?? '';
      this.searchControl.setValue(search);
      this.loadTickets();
    });
  }

  loadTickets(): void {
    this.loading.set(true);
    this.ticketsService
      .list({
        search: this.searchControl.value,
        status: this.statusControl.value,
      })
      .subscribe({
        next: (res) => {
          this.tickets.set(res.items);
          this.meta.set(res.meta);
          this.currentPage.set(1);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  getNextAction(status: TicketStatus) {
    return NEXT_STATUS[status] ?? null;
  }

  advanceStatus(ticket: Ticket, nextStatus: TicketStatus): void {
    this.updatingId.set(ticket.id);
    this.ticketsService.updateStatus(ticket.id, nextStatus).subscribe({
      next: () => {
        this.updatingId.set(null);
        this.loadTickets();
        this.tenantService.getMe().subscribe({ error: () => undefined });
      },
      error: () => {
        this.updatingId.set(null);
      },
    });
  }

  openTicket(id: string): void {
    void this.router.navigate(['/app/tickets', id]);
  }
}
