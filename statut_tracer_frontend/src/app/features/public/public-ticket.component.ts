import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { PublicTrackingService } from '../../core/services/public-tracking.service';
import { PublicTicket, formatWhatsAppUrl, resolveAssetUrl } from '../../core/models/api.models';
import { environment } from '../../../environments/environment.prod';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { StatusStepperComponent } from '../../shared/components/status-stepper.component';

@Component({
  selector: 'app-public-ticket',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, BrandLogoComponent, StatusBadgeComponent, StatusStepperComponent],
  template: `
    <div class="min-h-screen flex flex-col bg-white">
      <header class="border-b border-lavender-border bg-white">
        <div class="max-w-5xl mx-auto lg:max-w-none px-4 sm:px-6 lg:pl-[109.74px] lg:pr-12 h-16 lg:h-auto lg:py-[10.36px] flex items-center justify-between">
          <div class="flex items-center gap-3">
            @if (shopLogoUrl()) {
              <img
                [src]="shopLogoUrl()"
                [alt]="ticket()?.shop?.name ?? 'Atelier'"
                class="w-9 h-9 rounded-lg object-cover border border-lavender-border"
              />
              <span class="font-bold text-navy-900">{{ ticket()?.shop?.name }}</span>
            } @else {
              <app-brand-logo />
            }
          </div>

          @if (whatsAppUrl()) {
            <a
              [href]="whatsAppUrl()"
              target="_blank"
              rel="noopener noreferrer"
              class="px-4 py-2 rounded-lg border border-navy-200 text-xs sm:text-sm font-semibold text-navy-900 hover:bg-navy-50 transition"
            >
              Contacter sur WhatsApp
            </a>
          }
        </div>
      </header>

      <main class="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        <a routerLink="/track" class="inline-flex items-center gap-1.5 text-xs font-medium text-navy-600 hover:text-navy-900">
          ‹ Nouvelle recherche
        </a>

        @if (loading()) {
          <div class="mt-8 rounded-2xl border border-lavender-border p-8 text-center">
            <p class="text-sm font-medium text-navy-600">Chargement de votre commande...</p>
          </div>
        } @else if (notFound()) {
          <div class="mt-8 rounded-2xl border border-lavender-border bg-navy-50/50 p-10 text-center max-w-lg mx-auto">
            <h1 class="text-xl font-extrabold text-navy-900">Commande introuvable</h1>
            <p class="mt-2 text-sm text-navy-600">
              Aucune commande ne correspond au code <span class="font-bold text-navy-900">{{ code() }}</span>.
              Vérifiez le code figurant sur votre reçu.
            </p>
            <a
              routerLink="/track"
              class="mt-6 inline-block px-5 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold transition"
            >
              Essayer un autre code
            </a>
          </div>
        } @else {
          @if (ticket(); as t) {
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <h1 class="text-2xl sm:text-3xl font-extrabold text-navy-900">Commande {{ t.trackingCode }}</h1>
            <app-status-badge [status]="t.status" />
          </div>

          <div class="mt-6 grid lg:grid-cols-3 gap-6 items-start">
            <!-- Left 2 columns -->
            <div class="lg:col-span-2 space-y-5">
              <!-- Status highlight banner -->
              <div class="rounded-xl border border-lavender-border bg-navy-50/70 px-5 py-4 text-sm font-semibold text-navy-900">
                {{ statusMessage() }}
              </div>

              <!-- Stepper -->
              <section class="rounded-2xl border border-lavender-border bg-white p-5 sm:p-6">
                <h2 class="text-sm font-bold text-navy-900 mb-4">Avancement</h2>
                <app-status-stepper [status]="t.status" [history]="t.history" />
              </section>

              <!-- Details -->
              <section class="rounded-2xl border border-lavender-border bg-white p-5 sm:p-6">
                <h2 class="text-sm font-bold text-navy-900 mb-4">Détails</h2>
                <div class="grid sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p class="text-xs text-navy-600">Appareil / Service</p>
                    <p class="mt-0.5 font-semibold text-navy-900">{{ t.deviceType }}</p>
                  </div>
                  <div>
                    <p class="text-xs text-navy-600">Date de dépôt</p>
                    <p class="mt-0.5 font-semibold text-navy-900">{{ t.createdAt | date: 'dd/MM/yyyy' }}</p>
                  </div>
                  <div class="sm:col-span-2">
                    <p class="text-xs text-navy-600">Panne / Description</p>
                    <p class="mt-0.5 font-semibold text-navy-900">{{ t.issueDescription }}</p>
                  </div>
                </div>
              </section>

              <!-- Messages de l'atelier -->
              <section class="rounded-2xl border border-lavender-border bg-white p-5 sm:p-6">
                <h2 class="text-sm font-bold text-navy-900 mb-4">Messages de l'atelier</h2>
                @if (t.notes.length === 0) {
                  <p class="text-sm text-navy-600">Aucun message pour le moment.</p>
                } @else {
                  <div class="space-y-3">
                    @for (note of t.notes; track note.createdAt + note.content) {
                      <div class="rounded-xl border border-lavender-border bg-navy-50/40 px-4 py-3">
                        <p class="text-sm font-medium text-navy-900">{{ note.content }}</p>
                        <p class="mt-1 text-xs text-navy-600">{{ note.createdAt | date: 'dd/MM · HH:mm' }}</p>
                      </div>
                    }
                  </div>
                }
              </section>
            </div>

            <!-- Right column -->
            <aside class="space-y-5">
              <!-- Amount -->
              <div class="rounded-2xl border border-lavender-border bg-white p-6">
                <p class="text-xs font-medium text-navy-600">Montant estimé</p>
                <p class="mt-2 text-3xl font-extrabold text-navy-900">
                  {{ t.estimatedPrice | number: '1.0-2' }} TND
                </p>
                <p class="mt-1 text-xs text-navy-600">Paiement à la récupération</p>
              </div>

              <!-- WhatsApp -->
              @if (whatsAppUrl()) {
                <div class="rounded-2xl border border-lavender-border bg-white p-6">
                  <h2 class="text-sm font-bold text-navy-900">Une question ?</h2>
                  <p class="mt-1 text-xs text-navy-600">Écrivez directement à l'atelier.</p>
                  <a
                    [href]="whatsAppUrl()"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mt-4 block text-center w-full py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold transition"
                  >
                    Écrire sur WhatsApp
                  </a>
                </div>
              }

              <!-- Shop Card -->
              <div class="rounded-2xl border border-lavender-border bg-white p-6">
                <div class="flex items-center gap-3">
                  @if (shopLogoUrl()) {
                    <img
                      [src]="shopLogoUrl()"
                      [alt]="t.shop.name"
                      class="w-11 h-11 rounded-xl object-cover border border-lavender-border"
                    />
                  } @else {
                    <div class="w-11 h-11 rounded-xl border border-lavender-border bg-navy-50 flex items-center justify-center font-bold text-navy-900">
                      {{ t.shop.name.slice(0, 2).toUpperCase() }}
                    </div>
                  }
                  <div>
                    <p class="text-sm font-bold text-navy-900">{{ t.shop.name }}</p>
                    <p class="text-xs text-navy-600">Atelier partenaire</p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
          }
        }
      </main>
    </div>
  `,
})
export class PublicTicketComponent {
  private readonly trackingService = inject(PublicTrackingService);

  readonly code = input.required<string>();
  readonly ticket = signal<PublicTicket | null>(null);
  readonly loading = signal(true);
  readonly notFound = signal(false);

  readonly shopLogoUrl = computed(() => resolveAssetUrl(this.ticket()?.shop.logoUrl, environment.apiUrl));

  readonly whatsAppUrl = computed(() => {
    const t = this.ticket();
    if (!t?.shop.whatsappNumber) return null;
    return formatWhatsAppUrl(
      t.shop.whatsappNumber,
      `Bonjour ${t.shop.name}, je vous contacte au sujet de ma commande ${t.trackingCode}.`
    );
  });

  readonly statusMessage = computed(() => {
    switch (this.ticket()?.status) {
      case 'RECEIVED':
        return 'Votre commande a bien été enregistrée par notre atelier.';
      case 'IN_PROGRESS':
        return 'Votre appareil est actuellement en cours de prise en charge.';
      case 'READY':
        return 'Bonne nouvelle : votre appareil est prêt à être récupéré.';
      case 'ARCHIVED':
        return 'Cette commande a été livrée. Merci de votre confiance !';
      default:
        return '';
    }
  });

  constructor() {
    effect(
      () => {
        const currentCode = this.code();
        if (!currentCode) return;
        this.loading.set(true);
        this.notFound.set(false);
        this.trackingService.getTicketByCode(currentCode).subscribe({
          next: (data) => {
            this.ticket.set(data);
            this.loading.set(false);
          },
          error: (err: unknown) => {
            this.loading.set(false);
            if (err instanceof HttpErrorResponse && err.status === 404) {
              this.notFound.set(true);
            } else {
              this.notFound.set(true);
            }
          },
        });
      },
      { allowSignalWrites: true }
    );
  }
}
