import { Component, PLATFORM_ID, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe, isPlatformBrowser } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TicketsService } from '../../core/services/tickets.service';
import { TenantService } from '../../core/services/tenant.service';
import { NEXT_STATUS, Ticket, TicketStatus } from '../../core/models/api.models';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { StatusStepperComponent } from '../../shared/components/status-stepper.component';
import { QrCodeComponent } from '../../shared/components/qr-code.component';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    StatusStepperComponent,
    QrCodeComponent,
  ],
  template: `
    <div class="space-y-6">
      @if (loading()) {
        <div class="rounded-2xl border border-lavender-border p-8 text-center text-sm text-navy-600">
          Chargement du ticket...
        </div>
      } @else {
        @if (ticket(); as t) {
        <!-- Title Bar -->
        <div class="no-print flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <h1 class="text-2xl sm:text-3xl font-extrabold text-navy-900">{{ t.trackingCode }}</h1>
            <app-status-badge [status]="t.status" />
          </div>

          @if (t.status !== 'ARCHIVED') {
            <button
              type="button"
              [disabled]="updatingStatus()"
              (click)="changeStatus('ARCHIVED')"
              class="px-4 py-2 rounded-lg border border-lavender-border text-xs sm:text-sm font-semibold text-navy-900 hover:bg-navy-50 disabled:opacity-50 transition"
            >
              Archiver
            </button>
          }
        </div>

        <div class="grid lg:grid-cols-3 gap-6">
          <!-- Left 2 columns -->
          <div class="lg:col-span-2 space-y-5">
            <!-- Status card -->
            <section class="no-print rounded-2xl border border-lavender-border bg-white p-5 sm:p-6 space-y-5">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <h2 class="text-sm font-bold text-navy-900">Statut</h2>
                @if (nextAction(); as action) {
                  <button
                    type="button"
                    [disabled]="updatingStatus()"
                    (click)="changeStatus(action.status)"
                    class="px-5 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition"
                  >
                    {{ updatingStatus() ? 'Mise à jour...' : action.longLabel }}
                  </button>
                }
              </div>

              <app-status-stepper [status]="t.status" [history]="t.history ?? []" />
            </section>

            <!-- Details -->
            <section class="rounded-2xl border border-lavender-border bg-white p-5 sm:p-6">
              <h2 class="text-sm font-bold text-navy-900 mb-4">Détails de la commande</h2>
              <div class="grid sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <p class="text-xs text-navy-600">Client</p>
                  <p class="mt-0.5 font-semibold text-navy-900">{{ t.clientName }}</p>
                </div>
                <div>
                  <p class="text-xs text-navy-600">Téléphone</p>
                  <p class="mt-0.5 font-semibold text-navy-900">{{ t.clientPhone }}</p>
                </div>
                <div>
                  <p class="text-xs text-navy-600">Tarif</p>
                  <p class="mt-0.5 font-semibold text-navy-900">{{ t.estimatedPrice | number: '1.0-2' }} TND</p>
                </div>
                <div>
                  <p class="text-xs text-navy-600">Appareil / Service</p>
                  <p class="mt-0.5 font-semibold text-navy-900">{{ t.deviceType }}</p>
                </div>
                <div class="sm:col-span-2">
                  <p class="text-xs text-navy-600">Panne / Travail</p>
                  <p class="mt-0.5 font-semibold text-navy-900">{{ t.issueDescription }}</p>
                </div>
              </div>
            </section>

            <!-- Notes for client -->
            <section class="no-print rounded-2xl border border-lavender-border bg-white p-5 sm:p-6 space-y-4">
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold text-navy-900">Notes pour le client</h2>
                <span class="text-xs text-navy-600">Visibles sur la page publique</span>
              </div>

              <form (submit)="onAddNote($event)" class="flex gap-3">
                <input
                  type="text"
                  [formControl]="noteControl"
                  placeholder="Ajouter une précision (ex. Pièce commandée, livraison demain)"
                  aria-label="Nouvelle note pour le client"
                  class="flex-1 rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
                />
                <button
                  type="submit"
                  [disabled]="addingNote() || noteControl.invalid"
                  class="px-5 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 disabled:opacity-50 text-white text-sm font-semibold transition"
                >
                  {{ addingNote() ? '...' : 'Ajouter' }}
                </button>
              </form>

              @if ((t.notes ?? []).length === 0) {
                <p class="text-xs text-navy-600">Aucune note ajoutée pour le moment.</p>
              } @else {
                <div class="space-y-2.5">
                  @for (note of t.notes ?? []; track note.createdAt + note.content) {
                    <div class="rounded-xl border border-lavender-border bg-navy-50/40 px-4 py-3">
                      <p class="text-sm font-medium text-navy-900">{{ note.content }}</p>
                      <p class="mt-1 text-xs text-navy-600">{{ note.createdAt | date: 'dd/MM · HH:mm' }}</p>
                    </div>
                  }
                </div>
              }
            </section>
          </div>

          <!-- Right column: QR -->
          <aside class="h-full">
            <div class="h-full rounded-2xl border border-lavender-border bg-white p-5 flex flex-col justify-between gap-5">
              <div class="flex-1 flex items-center justify-center py-2">
                <app-qr-code [value]="publicUrl()" [size]="240" />
              </div>

              <div class="space-y-3">
                <div class="text-center">
                  <p class="text-xs text-navy-600">Code de suivi</p>
                  <p class="text-lg font-extrabold text-navy-900">{{ t.trackingCode }}</p>
                </div>

                <div class="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    (click)="printPage()"
                    class="no-print w-full py-2 rounded-lg border border-lavender-border text-xs font-semibold text-navy-900 hover:bg-navy-50 transition"
                  >
                    Imprimer
                  </button>
                  <button
                    type="button"
                    (click)="copyLink()"
                    class="no-print w-full py-2 rounded-lg border border-lavender-border text-xs font-semibold text-navy-900 hover:bg-navy-50 transition"
                  >
                    {{ copied() ? 'Copié ✓' : 'Copier le lien' }}
                  </button>
                </div>

                <a
                  [routerLink]="['/track', t.trackingCode]"
                  target="_blank"
                  class="no-print block text-center w-full py-2 rounded-lg border border-lavender-border text-xs font-semibold text-navy-900 hover:bg-navy-50 transition"
                >
                  Voir la page client ↗
                </a>
              </div>
            </div>
          </aside>
        </div>
        } @else {
          <div class="rounded-2xl border border-lavender-border bg-white p-8 text-center space-y-3">
            <p class="text-sm font-semibold text-navy-900">Impossible de charger ce ticket.</p>
            <a
              routerLink="/app/dashboard"
              class="inline-block px-4 py-2 rounded-lg border border-lavender-border text-xs font-semibold text-navy-900 hover:bg-navy-50 transition"
            >
              Retour au tableau de bord
            </a>
          </div>
        }
      }
    </div>
  `,
})
export class TicketDetailComponent {
  private readonly ticketsService = inject(TicketsService);
  private readonly tenantService = inject(TenantService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly id = input.required<string>();
  readonly ticket = signal<Ticket | null>(null);
  readonly loading = signal(true);
  readonly updatingStatus = signal(false);
  readonly addingNote = signal(false);
  readonly copied = signal(false);

  readonly noteControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(1000)],
  });

  readonly nextAction = computed(() => {
    const t = this.ticket();
    return t ? NEXT_STATUS[t.status] ?? null : null;
  });

  readonly publicUrl = computed(() => {
    const code = this.ticket()?.trackingCode ?? '';
    const origin = this.isBrowser ? window.location.origin : 'https://statustracker.app';
    return `${origin}/track/${code}`;
  });

  constructor() {
    effect(
      () => {
        const ticketId = this.id();
        if (!ticketId) return;
        this.loadTicket(ticketId);
      },
      { allowSignalWrites: true }
    );
  }

  loadTicket(id: string): void {
    this.loading.set(true);
    this.ticketsService.getById(id).subscribe({
      next: (data) => {
        this.ticket.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  changeStatus(status: TicketStatus): void {
    const t = this.ticket();
    if (!t) return;
    this.updatingStatus.set(true);
    this.ticketsService.updateStatus(t.id, status).subscribe({
      next: (updated) => {
        this.ticket.set(updated);
        this.updatingStatus.set(false);
        this.tenantService.getMe().subscribe({ error: () => undefined });
      },
      error: () => this.updatingStatus.set(false),
    });
  }

  onAddNote(event: Event): void {
    event.preventDefault();
    const t = this.ticket();
    const content = this.noteControl.value.trim();
    if (!t || !content) return;

    this.addingNote.set(true);
    this.ticketsService.addNote(t.id, content).subscribe({
      next: (newNote) => {
        this.addingNote.set(false);
        this.noteControl.reset('');
        this.ticket.update((curr) =>
          curr ? { ...curr, notes: [...(curr.notes ?? []), newNote] } : curr
        );
      },
      error: () => this.addingNote.set(false),
    });
  }

  copyLink(): void {
    if (!this.isBrowser || !navigator.clipboard) return;
    void navigator.clipboard.writeText(this.publicUrl()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    });
  }

  printPage(): void {
    if (this.isBrowser) {
      window.print();
    }
  }
}
