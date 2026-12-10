import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { TenantService } from '../../core/services/tenant.service';

@Component({
  selector: 'app-subscription',
  standalone: true,
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-navy-900">Abonnement</h1>
        <p class="text-sm text-navy-600 mt-0.5">Gérez votre offre et votre quota</p>
      </div>

      @if (upgradedMessage()) {
        <div role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {{ upgradedMessage() }}
        </div>
      }

      <!-- Current Plan Banner -->
      <div class="rounded-2xl border border-lavender-border bg-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p class="text-sm font-bold text-navy-900">
            Plan actuel : {{ plan() === 'PRO' ? 'Pro' : 'Gratuit' }}
          </p>
          <p class="text-xs text-navy-600 mt-0.5">
            @if (plan() === 'PRO') {
              Tickets actifs illimités ({{ activeCount() }} en cours)
            } @else {
              {{ activeCount() }} / {{ maxTickets() }} tickets actifs utilisés
            }
          </p>
        </div>

        @if (plan() === 'FREE') {
          <div class="flex items-center gap-4 flex-1 max-w-md">
            <div class="flex-1 h-2.5 rounded-full bg-navy-100 overflow-hidden">
              <div
                class="h-full rounded-full bg-amberwarm-400 transition-all duration-300"
                [style.width.%]="quotaPercent()"
              ></div>
            </div>
            <span class="text-xs font-semibold text-navy-700 whitespace-nowrap">{{ quotaPercent() }} %</span>
          </div>
        }
      </div>

      <!-- Plans -->
      <div class="grid md:grid-cols-2 gap-6">
        <!-- Gratuit -->
        <div class="rounded-2xl border border-lavender-border bg-white p-7 flex flex-col justify-between">
          <div>
            <h2 class="text-base font-bold text-navy-900">Gratuit</h2>
            <p class="mt-2 text-3xl font-extrabold text-navy-900">
              0 TND <span class="text-base font-semibold text-navy-600">/ mois</span>
            </p>
            <ul class="mt-6 space-y-3 text-sm text-navy-800">
              <li class="flex items-center gap-2.5">
                <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                Jusqu'à 10 tickets actifs
              </li>
              <li class="flex items-center gap-2.5">
                <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                QR Code &amp; page de suivi publique
              </li>
              <li class="flex items-center gap-2.5">
                <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                Notes &amp; contact WhatsApp
              </li>
              <li class="flex items-center gap-2.5">
                <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                Personnalisation de base
              </li>
            </ul>
          </div>

          <button
            type="button"
            disabled
            class="mt-8 w-full py-2.5 rounded-lg border border-lavender-border text-sm font-semibold text-navy-700 bg-navy-50/40 cursor-default"
          >
            {{ plan() === 'FREE' ? 'Plan actuel' : 'Inclus' }}
          </button>
        </div>

        <!-- Pro -->
        <div class="rounded-2xl border border-lavender-border bg-white p-7 flex flex-col justify-between shadow-sm">
          <div>
            <div class="flex items-center justify-between">
              <h2 class="text-base font-bold text-navy-900">Pro</h2>
              <span class="px-2.5 py-0.5 rounded-full bg-amberwarm-400 border border-navy-900 text-xs font-semibold text-navy-900">
                Recommandé
              </span>
            </div>
            <p class="mt-2 text-3xl font-extrabold text-navy-900">
              29 TND <span class="text-base font-semibold text-navy-600">/ mois</span>
            </p>
            <ul class="mt-6 space-y-3 text-sm text-navy-800">
              <li class="flex items-center gap-2.5">
                <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                Tickets actifs illimités
              </li>
              <li class="flex items-center gap-2.5">
                <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                QR Code &amp; page de suivi publique
              </li>
              <li class="flex items-center gap-2.5">
                <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                Notes &amp; contact WhatsApp
              </li>
              <li class="flex items-center gap-2.5">
                <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                Personnalisation complète de l'enseigne
              </li>
            </ul>
          </div>

          @if (plan() === 'PRO') {
            <button
              type="button"
              disabled
              class="mt-8 w-full py-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-sm font-semibold text-emerald-800 cursor-default"
            >
              Plan Pro actif ✓
            </button>
          } @else {
            <button
              type="button"
              [disabled]="upgrading()"
              (click)="upgrade()"
              class="mt-8 w-full py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 disabled:opacity-60 text-white text-sm font-semibold transition"
            >
              {{ upgrading() ? 'Activation en cours...' : 'Passer à Pro' }}
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class SubscriptionComponent implements OnInit {
  private readonly tenantService = inject(TenantService);

  readonly upgrading = signal(false);
  readonly upgradedMessage = signal<string | null>(null);

  readonly plan = computed(() => this.tenantService.profile()?.plan ?? 'FREE');
  readonly activeCount = computed(() => this.tenantService.profile()?.quota?.activeTicketsCount ?? 0);
  readonly maxTickets = computed(() => this.tenantService.profile()?.quota?.maxActiveTickets ?? 10);
  readonly quotaPercent = computed(() => {
    const max = this.maxTickets();
    return max ? Math.min(100, Math.round((this.activeCount() / max) * 100)) : 0;
  });

  ngOnInit(): void {
    this.tenantService.getMe().subscribe({ error: () => undefined });
  }

  upgrade(): void {
    this.upgrading.set(true);
    this.upgradedMessage.set(null);
    this.tenantService.upgradeToPro().subscribe({
      next: () => {
        this.upgrading.set(false);
        this.upgradedMessage.set('Félicitations ! Votre atelier est passé au plan Pro (tickets illimités).');
      },
      error: () => {
        this.upgrading.set(false);
      },
    });
  }
}
