import { Component, PLATFORM_ID, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TicketsService } from '../../core/services/tickets.service';
import { TenantService } from '../../core/services/tenant.service';
import { AuthService } from '../../core/services/auth.service';
import { Ticket, formatWhatsAppUrl } from '../../core/models/api.models';
import { QrCodeComponent } from '../../shared/components/qr-code.component';

@Component({
  selector: 'app-ticket-created',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, QrCodeComponent],
  template: `
    <div class="space-y-6">
      <div class="no-print">
        <p class="text-xs font-medium text-navy-600">
          <a routerLink="/app/dashboard" class="hover:underline">Tickets</a> /
          <a routerLink="/app/tickets/new" class="hover:underline">Nouveau</a> /
          {{ ticket()?.trackingCode ?? '...' }}
        </p>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-1">Ticket créé</h1>
      </div>

      @if (loading()) {
        <div class="rounded-2xl border border-lavender-border p-8 text-center text-sm text-navy-600">
          Chargement du ticket...
        </div>
      } @else {
        @if (ticket(); as t) {
        <div class="grid lg:grid-cols-2 gap-6 items-start">
          <!-- Left actions card -->
          <div class="no-print rounded-2xl border border-lavender-border bg-white p-6 sm:p-8 text-center space-y-5">
            <div class="w-12 h-12 rounded-full bg-navy-50 border border-navy-200 text-navy-900 mx-auto flex items-center justify-center text-lg font-bold">
              ✓
            </div>

            <div>
              <p class="text-sm font-bold text-navy-600">Ticket créé avec succès</p>
              <p class="text-3xl font-extrabold text-navy-900 mt-1">{{ t.trackingCode }}</p>
            </div>

            <div class="flex justify-center">
              <app-qr-code [value]="publicUrl()" [size]="170" />
            </div>

            <div class="flex items-center gap-2">
              <input
                type="text"
                readonly
                [value]="publicUrl()"
                aria-label="Lien public de suivi"
                class="flex-1 rounded-lg border border-lavender-border bg-navy-50/40 px-3 py-2 text-xs text-navy-900"
              />
              <button
                type="button"
                (click)="copyLink()"
                class="px-4 py-2 rounded-lg border border-lavender-border text-xs font-semibold text-navy-900 hover:bg-navy-50 transition"
              >
                {{ copied() ? 'Copié ✓' : 'Copier' }}
              </button>
            </div>

            <div class="space-y-3 pt-2">
              <button
                type="button"
                (click)="printReceipt()"
                class="w-full py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold transition"
              >
                Imprimer le reçu
              </button>

              <div class="grid grid-cols-2 gap-3">
                @if (whatsAppShareUrl()) {
                  <a
                    [href]="whatsAppShareUrl()"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="py-2.5 px-3 rounded-lg border border-lavender-border text-xs font-semibold text-navy-900 hover:bg-navy-50 transition"
                  >
                    Envoyer via WhatsApp
                  </a>
                } @else {
                  <span class="py-2.5 px-3 rounded-lg border border-lavender-border text-xs font-semibold text-navy-600/50">
                    Envoyer via WhatsApp
                  </span>
                }

                <a
                  [routerLink]="['/track', t.trackingCode]"
                  target="_blank"
                  class="py-2.5 px-3 rounded-lg border border-lavender-border text-xs font-semibold text-navy-900 hover:bg-navy-50 transition"
                >
                  Voir la page client
                </a>
              </div>

              <a
                routerLink="/app/tickets/new"
                class="block w-full py-2.5 rounded-lg border border-lavender-border text-xs font-semibold text-navy-900 hover:bg-navy-50 transition"
              >
                Créer un autre ticket
              </a>
            </div>

            <a
              routerLink="/app/dashboard"
              class="inline-block text-xs font-medium text-navy-600 hover:text-navy-900"
            >
              ← Retour au tableau de bord
            </a>
          </div>

          <!-- Right printable receipt -->
          <div class="rounded-2xl border border-dashed border-navy-300 bg-navy-50/40 p-6">
            <p class="no-print text-xs font-bold text-navy-600 mb-4">Aperçu du reçu (impression)</p>

            <div class="rounded-xl border border-lavender-border bg-white p-6 max-w-sm mx-auto text-center space-y-4 shadow-sm">
              <div>
                <p class="text-base font-extrabold text-navy-900">{{ shopName() }}</p>
                <p class="text-xs text-navy-600">Reçu de dépôt</p>
              </div>

              <div class="border-y border-dashed border-lavender-border py-4 space-y-2 text-xs">
                <div class="flex justify-between">
                  <span class="text-navy-600">Code</span>
                  <span class="font-bold text-navy-900">{{ t.trackingCode }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-navy-600">Client</span>
                  <span class="font-semibold text-navy-900">{{ t.clientName }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-navy-600">Appareil</span>
                  <span class="font-semibold text-navy-900">{{ t.deviceType }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-navy-600">Panne</span>
                  <span class="font-semibold text-navy-900 text-right max-w-[160px] truncate">{{ t.issueDescription }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-navy-600">Tarif</span>
                  <span class="font-bold text-navy-900">{{ t.estimatedPrice | number: '1.0-2' }} TND</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-navy-600">Date</span>
                  <span class="font-semibold text-navy-900">{{ t.createdAt | date: 'dd/MM/yyyy HH:mm' }}</span>
                </div>
              </div>

              <div class="flex justify-center">
                <app-qr-code [value]="publicUrl()" [size]="120" />
              </div>

              <p class="text-[11px] text-navy-600 leading-relaxed">
                Scannez le QR Code ou saisissez <span class="font-bold text-navy-900">{{ t.trackingCode }}</span>
                pour suivre votre commande en temps réel.
              </p>

              <p class="text-xs font-bold text-navy-900">Merci de votre confiance</p>
            </div>
          </div>
        </div>
        }
      }
    </div>
  `,
})
export class TicketCreatedComponent {
  private readonly ticketsService = inject(TicketsService);
  private readonly tenantService = inject(TenantService);
  private readonly auth = inject(AuthService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly id = input.required<string>();
  readonly ticket = signal<Ticket | null>(null);
  readonly loading = signal(true);
  readonly copied = signal(false);

  readonly shopName = computed(() => this.tenantService.profile()?.name ?? this.auth.tenant()?.name ?? 'Mon Atelier');

  readonly publicUrl = computed(() => {
    const code = this.ticket()?.trackingCode ?? '';
    const origin = this.isBrowser ? window.location.origin : 'https://statustracker.app';
    return `${origin}/track/${code}`;
  });

  readonly whatsAppShareUrl = computed(() => {
    const t = this.ticket();
    if (!t) return null;
    const msg = `Bonjour ${t.clientName}, voici le lien de suivi de votre commande ${t.trackingCode} chez ${this.shopName()} : ${this.publicUrl()}`;
    return formatWhatsAppUrl(t.clientPhone, msg);
  });

  constructor() {
    effect(
      () => {
        const ticketId = this.id();
        if (!ticketId) return;
        this.loading.set(true);
        this.ticketsService.getById(ticketId).subscribe({
          next: (data) => {
            this.ticket.set(data);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      },
      { allowSignalWrites: true }
    );
  }

  copyLink(): void {
    if (!this.isBrowser || !navigator.clipboard) return;
    void navigator.clipboard.writeText(this.publicUrl()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    });
  }

  printReceipt(): void {
    if (this.isBrowser) {
      window.print();
    }
  }
}
