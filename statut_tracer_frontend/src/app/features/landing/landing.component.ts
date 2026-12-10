import { NgOptimizedImage } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, BrandLogoComponent, NgOptimizedImage],
  template: `
    <div class="min-h-screen flex flex-col bg-white text-navy-900">
      <!-- Navbar -->
      <header class="border-b border-lavender-border bg-white/95 backdrop-blur sticky top-0 z-30">
        <div class="max-w-6xl mx-auto lg:max-w-none px-4 sm:px-6 lg:pl-[109.74px] lg:pr-12 h-16 lg:h-auto lg:py-[10.36px] flex items-center justify-between">
          <app-brand-logo />
          <nav class="flex items-center gap-4 sm:gap-6">
            <a href="#how-it-works" class="hidden sm:inline text-sm font-medium text-navy-700 hover:text-navy-900">
              Comment ça marche
            </a>
            <a href="#pricing" class="hidden sm:inline text-sm font-medium text-navy-700 hover:text-navy-900">
              Tarifs
            </a>
            <a
              routerLink="/track"
              class="text-sm font-medium text-navy-700 hover:text-navy-900"
            >
              Suivre
            </a>
            <a
              routerLink="/login"
              class="px-4 py-2 rounded-lg border border-navy-200 text-sm font-semibold text-navy-900 hover:bg-navy-50 transition"
            >
              Connexion
            </a>
          </nav>
        </div>
      </header>

      <main class="flex-1">
        <!-- Hero -->
        <section class="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 lg:pt-16 lg:pb-14">
          <div class="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <h1 class="text-4xl sm:text-5xl font-extrabold text-navy-900 leading-tight tracking-tight">
                Vos clients suivent leur commande en temps réel.
              </h1>
              <p class="mt-4 text-base sm:text-lg text-navy-700 max-w-xl leading-relaxed">
                Créez un ticket, imprimez le QR Code, mettez à jour le statut en un clic.
                Pas de compte ni d'application pour vos clients.
              </p>

              <div class="mt-7 flex flex-wrap items-center gap-3">
                <a
                  routerLink="/login"
                  class="px-5 py-2.5 rounded-lg border border-navy-200 text-sm font-semibold text-navy-900 hover:bg-navy-50 transition"
                >
                  Connexion
                </a>
                <a
                  routerLink="/track"
                  class="px-5 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold shadow-sm transition"
                >
                  Suivre une commande
                </a>
              </div>

              <p class="mt-4 text-xs font-medium text-navy-600">
                Gratuit jusqu'à 10 tickets actifs · Sans carte bancaire
              </p>
            </div>

            <!-- Visual preview card -->
            <div class="relative overflow-hidden rounded-2xl border border-lavender-border shadow-sm">
              <img
                ngSrc="/image-hero.jpeg"
                width="1200"
                height="896"
                priority
                alt="Cliente consultant le suivi en temps réel de sa réparation sur son téléphone"
                class="block w-full h-auto"
              />
            </div>
          </div>

          <!-- Quick Track Bar -->
          <div class="mt-10 rounded-2xl border border-lavender-border bg-white p-5 sm:p-6 shadow-sm">
            <form
              (submit)="onQuickTrack($event)"
              class="flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <label for="quick-track-code" class="text-sm sm:text-base font-bold text-navy-900">
                Vous êtes client ? Suivez votre commande
              </label>
              <div class="flex flex-1 max-w-md gap-3">
                <input
                  id="quick-track-code"
                  type="text"
                  [formControl]="quickCodeControl"
                  placeholder="Code (ex. SRV-104)"
                  class="flex-1 rounded-lg border border-lavender-border px-4 py-2.5 text-sm text-navy-900 placeholder:text-navy-600/60 focus:outline-none focus:ring-2 focus:ring-navy-600"
                />
                <button
                  type="submit"
                  class="px-6 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold transition"
                >
                  Suivre
                </button>
              </div>
            </form>
            @if (trackError()) {
              <p class="mt-2 text-xs text-red-600">{{ trackError() }}</p>
            }
          </div>
        </section>

        <!-- Comment ça marche -->
        <section id="how-it-works" class="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div class="text-center mb-10">
            <h2 class="text-2xl sm:text-3xl font-extrabold text-navy-900">Comment ça marche</h2>
            <p class="mt-2 text-sm text-navy-600">Quatre étapes, quelques secondes chacune</p>
          </div>

          <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            @for (step of howSteps; track step.num) {
              <div class="rounded-2xl border border-lavender-border bg-white p-5 flex flex-col justify-between">
                <div>
                  <span class="inline-flex items-center justify-center w-8 h-8 rounded-full border border-lavender-border text-xs font-bold text-navy-900 mb-4">
                    {{ step.num }}
                  </span>
                  <h3 class="text-base font-bold text-navy-900">{{ step.title }}</h3>
                  <p class="mt-1 text-xs text-navy-600">{{ step.desc }}</p>
                </div>
                <div class="mt-5 flex items-center justify-between rounded-lg border border-lavender-border bg-navy-50/50 px-3 py-2 text-xs font-semibold text-navy-900">
                  <span>{{ step.pill }}</span>
                  <span class="w-2 h-2 rounded-full" [class]="step.dot"></span>
                </div>
              </div>
            }
          </div>
        </section>

        <!-- Pensé pour les ateliers -->
        <section class="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div class="grid lg:grid-cols-2 gap-10 items-center rounded-2xl border border-lavender-border bg-navy-50/40 p-6 sm:p-10">
            <div class="relative overflow-hidden rounded-xl border border-lavender-border shadow-sm">
              <img
                ngSrc="/image-section.jpeg"
                width="1264"
                height="848"
                alt="Réparateur scannant le QR Code d'un reçu StatusTracker dans son atelier"
                class="block w-full h-auto"
              />
            </div>

            <div>
              <h2 class="text-2xl font-extrabold text-navy-900">Pensé pour les ateliers</h2>
              <ul class="mt-5 space-y-3.5">
                @for (item of atelierFeatures; track item) {
                  <li class="flex items-center gap-3 text-sm font-medium text-navy-800">
                    <span class="w-5 h-5 rounded bg-navy-900 text-white inline-flex items-center justify-center text-xs shrink-0">✓</span>
                    <span>{{ item }}</span>
                  </li>
                }
              </ul>
            </div>
          </div>
        </section>

        <!-- Tarifs -->
        <section id="pricing" class="max-w-4xl mx-auto px-4 sm:px-6 py-12">
          <h2 class="text-2xl sm:text-3xl font-extrabold text-navy-900 text-center mb-10">Tarifs</h2>

          <div class="grid md:grid-cols-2 gap-6">
            <div class="rounded-2xl border border-lavender-border bg-white p-7 flex flex-col justify-between">
              <div>
                <h3 class="text-base font-bold text-navy-900">Gratuit</h3>
                <p class="mt-2 text-3xl font-extrabold text-navy-900">0 TND <span class="text-base font-semibold text-navy-600">/ mois</span></p>
                <ul class="mt-6 space-y-3 text-sm text-navy-800">
                  <li class="flex items-center gap-2.5">
                    <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                    10 tickets actifs max.
                  </li>
                  <li class="flex items-center gap-2.5">
                    <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                    QR Code &amp; suivi public
                  </li>
                  <li class="flex items-center gap-2.5">
                    <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                    WhatsApp &amp; notes
                  </li>
                </ul>
              </div>
              <a
                routerLink="/register"
                class="mt-8 block text-center px-4 py-2.5 rounded-lg border border-lavender-border text-sm font-semibold text-navy-900 hover:bg-navy-50 transition"
              >
                Commencer
              </a>
            </div>

            <div class="rounded-2xl border border-lavender-border bg-white p-7 flex flex-col justify-between shadow-sm">
              <div>
                <div class="flex items-center justify-between">
                  <h3 class="text-base font-bold text-navy-900">Pro</h3>
                  <span class="px-2.5 py-0.5 rounded-full bg-amberwarm-400 border border-navy-900 text-xs font-semibold text-navy-900">
                    Recommandé
                  </span>
                </div>
                <p class="mt-2 text-3xl font-extrabold text-navy-900">29 TND <span class="text-base font-semibold text-navy-600">/ mois</span></p>
                <ul class="mt-6 space-y-3 text-sm text-navy-800">
                  <li class="flex items-center gap-2.5">
                    <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                    Tickets illimités
                  </li>
                  <li class="flex items-center gap-2.5">
                    <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                    QR Code &amp; suivi public
                  </li>
                  <li class="flex items-center gap-2.5">
                    <span class="w-4 h-4 rounded bg-navy-900 text-white inline-flex items-center justify-center text-[10px]">✓</span>
                    WhatsApp, notes &amp; enseigne
                  </li>
                </ul>
              </div>
              <a
                routerLink="/register"
                class="mt-8 block text-center px-4 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold transition"
              >
                Passer à Pro
              </a>
            </div>
          </div>
        </section>
      </main>

      <!-- Footer -->
      <footer class="bg-navy-950 text-white border-t-2 border-amberwarm-400">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <app-brand-logo [inverted]="true" />
            <p class="mt-3 text-xs text-white/70 leading-relaxed">
              Informez vos clients à chaque étape de leur réparation grâce au suivi instantané par QR Code, sans appels ni déplacements inutiles.
            </p>
          </div>
          <div>
            <h4 class="text-xs font-bold uppercase tracking-wider text-white/60 mb-3">Produit</h4>
            <ul class="space-y-2 text-sm text-white/80">
              <li><a href="#how-it-works" class="hover:text-white">Comment ça marche</a></li>
              <li><a href="#pricing" class="hover:text-white">Tarifs &amp; Offres</a></li>
            </ul>
          </div>
          <div>
            <h4 class="text-xs font-bold uppercase tracking-wider text-white/60 mb-3">Espaces</h4>
            <ul class="space-y-2 text-sm text-white/80">
              <li><a routerLink="/track" class="hover:text-white">Suivre une commande</a></li>
              <li><a routerLink="/login" class="hover:text-white">Espace commerçant</a></li>
              <li><a routerLink="/register" class="hover:text-white">Créer un compte atelier</a></li>
            </ul>
          </div>
          <div>
            <h4 class="text-xs font-bold uppercase tracking-wider text-white/60 mb-3">Accès rapide</h4>
            <p class="text-xs text-white/75 mb-4">support&#64;statustracker.app</p>
            <a
              routerLink="/track"
              class="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold transition"
            >
              Suivre ma réparation →
            </a>
          </div>
        </div>
        <div class="border-t border-white/10 py-4 text-center text-xs text-white/50">
          © 2026 Service Status Tracker. Tous droits réservés.
        </div>
      </footer>
    </div>
  `,
})
export class LandingComponent {
  private readonly router = inject(Router);

  readonly quickCodeControl = new FormControl('', { nonNullable: true });
  readonly trackError = signal<string | null>(null);

  readonly howSteps = [
    { num: 1, title: 'Créer un ticket', desc: 'Nom, panne, tarif.', pill: 'Ticket créé #SRV-104', dot: 'bg-navy-900' },
    { num: 2, title: 'Imprimer le QR', desc: 'Code SRV-104 sur le reçu.', pill: 'QR & Code générés', dot: 'bg-coral-500' },
    { num: 3, title: 'Mettre à jour', desc: 'Un clic : « Prêt ».', pill: 'Statut mis à jour', dot: 'bg-amberwarm-400' },
    { num: 4, title: 'Le client suit', desc: 'Page publique, sans compte.', pill: 'Prêt pour retrait', dot: 'bg-navy-900' },
  ];

  readonly atelierFeatures = [
    'Mise à jour du statut en un clic',
    'Notes explicatives visibles par le client',
    'Bouton de contact WhatsApp direct',
    'Votre nom, votre logo, votre enseigne',
  ];

  onQuickTrack(event: Event): void {
    event.preventDefault();
    const code = this.quickCodeControl.value.trim().toUpperCase();
    if (!code) {
      this.trackError.set('Veuillez saisir un code de suivi (ex. SRV-104).');
      return;
    }
    this.trackError.set(null);
    void this.router.navigate(['/track', code]);
  }
}
