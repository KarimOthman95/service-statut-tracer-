import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';
import { QrCodeComponent } from '../../shared/components/qr-code.component';

@Component({
  selector: 'app-track-entry',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, BrandLogoComponent, QrCodeComponent],
  template: `
    <div class="min-h-screen flex flex-col bg-white">
      <header class="border-b border-lavender-border bg-white">
        <div class="max-w-6xl mx-auto lg:max-w-none px-4 sm:px-6 lg:pl-[109.74px] lg:pr-12 h-16 lg:h-auto lg:py-[10.36px] flex items-center justify-between">
          <app-brand-logo />
          <a routerLink="/login" class="text-sm font-medium text-navy-700 hover:text-navy-900">
            Espace commerçant
          </a>
        </div>
      </header>

      <main class="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div class="w-full max-w-md rounded-2xl border border-lavender-border bg-white p-7 sm:p-8 shadow-sm">
          <div class="text-center">
            <h1 class="text-2xl font-extrabold text-navy-900">Suivre ma commande</h1>
            <p class="mt-1.5 text-sm text-navy-600">Saisissez le code indiqué sur votre reçu.</p>
          </div>

          <form (submit)="onSubmit($event)" class="mt-6 space-y-4">
            <div>
              <label for="track-code-input" class="block text-xs font-semibold text-navy-900 mb-1.5">
                Code de suivi
              </label>
              <input
                id="track-code-input"
                type="text"
                [formControl]="codeControl"
                placeholder="Ex. SRV-104"
                class="w-full rounded-lg border border-lavender-border px-4 py-2.5 text-sm uppercase text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
              />
              @if (errorMsg()) {
                <p class="mt-1.5 text-xs text-red-600">{{ errorMsg() }}</p>
              }
            </div>

            <button
              type="submit"
              class="w-full py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-sm font-semibold transition"
            >
              Suivre
            </button>
          </form>

          <div class="my-6 flex items-center gap-3 text-xs text-navy-600">
            <span class="h-px flex-1 bg-lavender-border"></span>
            <span>ou</span>
            <span class="h-px flex-1 bg-lavender-border"></span>
          </div>

          <div class="flex items-center gap-4">
            <app-qr-code [value]="sampleUrl" [size]="76" alt="Exemple QR Code" />
            <p class="text-xs text-navy-700 leading-relaxed">
              Scannez le QR Code du reçu avec l'appareil photo de votre téléphone.
            </p>
          </div>
        </div>

        <p class="mt-5 text-xs text-navy-600">Aucun compte nécessaire.</p>
      </main>
    </div>
  `,
})
export class TrackEntryComponent {
  private readonly router = inject(Router);

  readonly codeControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly errorMsg = signal<string | null>(null);
  readonly sampleUrl = 'https://statustracker.app/track/SRV-104';

  onSubmit(event: Event): void {
    event.preventDefault();
    const code = this.codeControl.value.trim().toUpperCase();
    if (!code) {
      this.errorMsg.set('Veuillez saisir votre code de suivi.');
      return;
    }
    this.errorMsg.set(null);
    void this.router.navigate(['/track', code]);
  }
}
