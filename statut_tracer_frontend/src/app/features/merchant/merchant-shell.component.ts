import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TenantService } from '../../core/services/tenant.service';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';

@Component({
  selector: 'app-merchant-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ReactiveFormsModule, BrandLogoComponent],
  template: `
    <div class="min-h-screen flex bg-white text-navy-900">
      <!-- Mobile backdrop -->
      @if (mobileMenuOpen()) {
        <div
          class="fixed inset-0 bg-navy-950/40 z-30 lg:hidden no-print"
          (click)="mobileMenuOpen.set(false)"
        ></div>
      }

      <!-- Sidebar -->
      <aside
        class="no-print fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-lavender-border flex flex-col justify-between overflow-y-auto transition-transform duration-200 lg:translate-x-0"
        [class]="mobileMenuOpen() ? 'translate-x-0' : '-translate-x-full'"
      >
        <div>
          <div class="h-16 px-5 flex items-center justify-between border-b border-lavender-border lg:border-b-0">
            <app-brand-logo link="/app/dashboard" />
            <button
              type="button"
              class="lg:hidden p-1.5 rounded-lg text-navy-700 hover:bg-navy-50"
              aria-label="Fermer le menu"
              (click)="mobileMenuOpen.set(false)"
            >
              ✕
            </button>
          </div>

          <nav class="px-3 py-4 space-y-1.5" aria-label="Navigation principale">
            <a
              routerLink="/app/dashboard"
              routerLinkActive="bg-navy-50 border-navy-200 text-navy-900 font-semibold"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-transparent text-sm text-navy-700 hover:bg-navy-50/70 transition"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" class="w-4 h-4 shrink-0">
                <rect x="3" y="3" width="6" height="6" rx="1.5" />
                <rect x="11" y="3" width="6" height="6" rx="1.5" />
                <rect x="3" y="11" width="6" height="6" rx="1.5" />
                <rect x="11" y="11" width="6" height="6" rx="1.5" />
              </svg>
              <span>Tableau de bord</span>
            </a>

            <a
              routerLink="/app/tickets/new"
              routerLinkActive="bg-navy-50 border-navy-200 text-navy-900 font-semibold"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-transparent text-sm text-navy-700 hover:bg-navy-50/70 transition"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" class="w-4 h-4 shrink-0">
                <rect x="3" y="3" width="14" height="14" rx="2.5" />
                <path d="M10 7v6M7 10h6" stroke-linecap="round" />
              </svg>
              <span>Nouveau ticket</span>
            </a>

            <a
              routerLink="/app/archives"
              routerLinkActive="bg-navy-50 border-navy-200 text-navy-900 font-semibold"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-transparent text-sm text-navy-700 hover:bg-navy-50/70 transition"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 shrink-0">
                <rect x="2.5" y="3.5" width="15" height="3.5" rx="1" />
                <path d="M4 7v8.5A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5V7" />
                <path d="M8 10.5h4" />
              </svg>
              <span>Archives</span>
            </a>

            <a
              routerLink="/app/settings"
              routerLinkActive="bg-navy-50 border-navy-200 text-navy-900 font-semibold"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-transparent text-sm text-navy-700 hover:bg-navy-50/70 transition"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 shrink-0">
                <circle cx="10" cy="10" r="2.5" />
                <path d="M16.2 12.2a1.3 1.3 0 0 0 .26 1.43l.05.05a1.58 1.58 0 1 1-2.24 2.24l-.05-.05a1.3 1.3 0 0 0-1.43-.26 1.3 1.3 0 0 0-.79 1.19v.14a1.58 1.58 0 1 1-3.16 0v-.07a1.3 1.3 0 0 0-.85-1.19 1.3 1.3 0 0 0-1.43.26l-.05.05a1.58 1.58 0 1 1-2.24-2.24l.05-.05a1.3 1.3 0 0 0 .26-1.43 1.3 1.3 0 0 0-1.19-.79h-.14a1.58 1.58 0 1 1 0-3.16h.07a1.3 1.3 0 0 0 1.19-.85 1.3 1.3 0 0 0-.26-1.43l-.05-.05a1.58 1.58 0 1 1 2.24-2.24l.05.05a1.3 1.3 0 0 0 1.43.26h.06a1.3 1.3 0 0 0 .79-1.19v-.14a1.58 1.58 0 1 1 3.16 0v.07a1.3 1.3 0 0 0 .79 1.19 1.3 1.3 0 0 0 1.43-.26l.05-.05a1.58 1.58 0 1 1 2.24 2.24l-.05.05a1.3 1.3 0 0 0-.26 1.43v.06a1.3 1.3 0 0 0 1.19.79h.14a1.58 1.58 0 1 1 0 3.16h-.07a1.3 1.3 0 0 0-1.19.79Z" />
              </svg>
              <span>Paramètres atelier</span>
            </a>

            <a
              routerLink="/app/subscription"
              routerLinkActive="bg-navy-50 border-navy-200 text-navy-900 font-semibold"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-transparent text-sm text-navy-700 hover:bg-navy-50/70 transition"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" class="w-4 h-4 shrink-0">
                <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
                <path d="M2.5 8.5h15" />
              </svg>
              <span>Abonnement</span>
            </a>
          </nav>
        </div>

        <!-- Bottom Quota Card -->
        <div class="p-4">
          @if (plan() === 'FREE') {
            <div class="rounded-2xl border border-lavender-border bg-white p-4 space-y-3">
              <div>
                <p class="text-xs font-bold text-navy-900">Plan Gratuit</p>
                <p class="text-xs text-navy-700 mt-0.5">
                  {{ activeCount() }} / {{ maxTickets() }} tickets actifs
                </p>
              </div>
              <div class="w-full h-2 rounded-full bg-navy-100 overflow-hidden">
                <div
                  class="h-full rounded-full bg-amberwarm-400 transition-all duration-300"
                  [style.width.%]="quotaPercent()"
                ></div>
              </div>
              <a
                routerLink="/app/subscription"
                class="block text-center w-full py-2 rounded-lg bg-navy-700 hover:bg-navy-800 text-white text-xs font-semibold transition"
              >
                Passer à Pro
              </a>
            </div>
          } @else {
            <div class="rounded-2xl border border-lavender-border bg-navy-50 p-4">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-navy-900">Plan Pro</span>
                <span class="px-2 py-0.5 rounded-full bg-amberwarm-400 text-[10px] font-bold text-navy-900">ACTIF</span>
              </div>
              <p class="text-xs text-navy-700 mt-1">Tickets illimités</p>
            </div>
          }
        </div>
      </aside>

      <!-- Main content area -->
      <div class="flex-1 flex flex-col min-w-0 lg:pl-64 print:pl-0">
        <!-- Top Bar -->
        <header class="no-print sticky top-0 z-20 h-16 border-b border-lavender-border bg-white/95 backdrop-blur px-4 sm:px-8 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              class="lg:hidden p-2 rounded-lg border border-lavender-border text-navy-900 hover:bg-navy-50"
              aria-label="Ouvrir le menu"
              (click)="mobileMenuOpen.set(true)"
            >
              ☰
            </button>

            <form (submit)="onGlobalSearch($event)" class="relative flex-1">
              <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                class="w-4 h-4 text-navy-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                <circle cx="9" cy="9" r="5.5" />
                <path d="M13.5 13.5L17 17" stroke-linecap="round" />
              </svg>
              <input
                type="search"
                [formControl]="searchControl"
                placeholder="Rechercher par nom ou code (SRV-...)"
                aria-label="Rechercher un ticket"
                class="w-full rounded-lg border border-lavender-border pl-9 pr-3 py-2 text-sm text-navy-900 placeholder:text-navy-600/60 focus:outline-none focus:ring-2 focus:ring-navy-600"
              />
            </form>
          </div>

          <div class="flex items-center gap-3 relative">
            <button
              type="button"
              (click)="userMenuOpen.set(!userMenuOpen())"
              class="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full hover:bg-navy-50 transition"
            >
              <span class="w-8 h-8 rounded-full border border-navy-200 bg-navy-50 flex items-center justify-center text-xs font-bold text-navy-900">
                {{ shopInitials() }}
              </span>
              <span class="hidden sm:inline text-sm font-semibold text-navy-900">{{ shopName() }}</span>
              <span class="text-xs text-navy-600">▾</span>
            </button>

            @if (userMenuOpen()) {
              <div class="absolute right-0 top-12 w-52 rounded-xl border border-lavender-border bg-white shadow-lg py-1.5 z-50">
                <div class="px-4 py-2 border-b border-lavender-border">
                  <p class="text-xs font-bold text-navy-900 truncate">{{ shopName() }}</p>
                  <p class="text-[11px] text-navy-600 truncate">{{ auth.user()?.email }}</p>
                </div>
                <a
                  routerLink="/app/settings"
                  (click)="userMenuOpen.set(false)"
                  class="block px-4 py-2 text-xs font-medium text-navy-800 hover:bg-navy-50"
                >
                  Paramètres atelier
                </a>
                <button
                  type="button"
                  (click)="auth.logout()"
                  class="w-full text-left px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  Déconnexion
                </button>
              </div>
            }
          </div>
        </header>

        <main class="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class MerchantShellComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly tenantService = inject(TenantService);
  private readonly router = inject(Router);

  readonly mobileMenuOpen = signal(false);
  readonly userMenuOpen = signal(false);
  readonly searchControl = new FormControl('', { nonNullable: true });

  readonly shopName = computed(() => this.tenantService.profile()?.name ?? this.auth.tenant()?.name ?? 'Mon Atelier');
  readonly shopInitials = computed(() => this.shopName().slice(0, 2).toUpperCase());
  readonly plan = computed(() => this.tenantService.profile()?.plan ?? this.auth.tenant()?.plan ?? 'FREE');
  readonly activeCount = computed(() => this.tenantService.profile()?.quota?.activeTicketsCount ?? 0);
  readonly maxTickets = computed(() => this.tenantService.profile()?.quota?.maxActiveTickets ?? 10);
  readonly quotaPercent = computed(() => {
    const max = this.maxTickets();
    if (!max) return 0;
    return Math.min(100, Math.round((this.activeCount() / max) * 100));
  });

  ngOnInit(): void {
    this.tenantService.getMe().subscribe({ error: () => undefined });
  }

  onGlobalSearch(event: Event): void {
    event.preventDefault();
    const q = this.searchControl.value.trim();
    void this.router.navigate(['/app/dashboard'], { queryParams: q ? { search: q } : {} });
  }
}
