import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { switchMap, of } from 'rxjs';
import { TicketsService } from '../../core/services/tickets.service';
import { TenantService } from '../../core/services/tenant.service';
import { QrCodeComponent } from '../../shared/components/qr-code.component';

@Component({
  selector: 'app-new-ticket',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, QrCodeComponent],
  template: `
    <div class="space-y-6">
      <div>
        <p class="text-xs font-medium text-navy-600">
          <a routerLink="/app/dashboard" class="hover:underline">Tickets</a> / Nouveau
        </p>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-1">Nouveau ticket</h1>
      </div>

      @if (quotaBlocked()) {
        <div
          role="alert"
          class="rounded-2xl border border-amberwarm-400 bg-amberwarm-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <p class="text-sm font-bold text-navy-900">Limite de 10 tickets actifs atteinte</p>
            <p class="text-xs text-navy-700 mt-0.5">
              Archivez un ticket terminé ou passez au plan Pro pour créer des tickets illimités.
            </p>
          </div>
          <a
            routerLink="/app/subscription"
            class="px-5 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 text-white text-xs sm:text-sm font-semibold text-center transition"
          >
            Passer à Pro
          </a>
        </div>
      }

      @if (errorMessage()) {
        <div role="alert" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {{ errorMessage() }}
        </div>
      }

      <div class="grid lg:grid-cols-3 gap-6 items-start">
        <!-- Form -->
        <form
          [formGroup]="form"
          (ngSubmit)="onSubmit()"
          class="lg:col-span-2 rounded-2xl border border-lavender-border bg-white p-6 space-y-6"
        >
          <div>
            <h2 class="text-sm font-bold text-navy-900 mb-4">Informations client</h2>
            <div class="grid sm:grid-cols-2 gap-4">
              <div>
                <label for="nt-client-name" class="block text-xs font-semibold text-navy-900 mb-1.5">
                  Nom du client *
                </label>
                <input
                  id="nt-client-name"
                  type="text"
                  formControlName="clientName"
                  placeholder="Ex. Sami Ben Ali"
                  class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
                />
                @if (form.controls.clientName.touched && form.controls.clientName.invalid) {
                  <p class="mt-1 text-xs text-red-600">Nom du client requis (min. 2 caractères).</p>
                }
              </div>

              <div>
                <label for="nt-client-phone" class="block text-xs font-semibold text-navy-900 mb-1.5">
                  Téléphone *
                </label>
                <input
                  id="nt-client-phone"
                  type="tel"
                  formControlName="clientPhone"
                  placeholder="+216 20 000 000"
                  class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
                />
                @if (form.controls.clientPhone.touched && form.controls.clientPhone.invalid) {
                  <p class="mt-1 text-xs text-red-600">Numéro de téléphone requis.</p>
                }
              </div>
            </div>
          </div>

          <div>
            <h2 class="text-sm font-bold text-navy-600 mb-4">Service / Appareil</h2>
            <div class="space-y-4">
              <div>
                <label for="nt-device" class="block text-xs font-semibold text-navy-900 mb-1.5">
                  Appareil / Article *
                </label>
                <input
                  id="nt-device"
                  type="text"
                  formControlName="deviceType"
                  placeholder="Ex. iPhone 12, Peugeot 208, Robe..."
                  class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
                />
                @if (form.controls.deviceType.touched && form.controls.deviceType.invalid) {
                  <p class="mt-1 text-xs text-red-600">Appareil ou article requis.</p>
                }
              </div>

              <div>
                <label for="nt-issue" class="block text-xs font-semibold text-navy-900 mb-1.5">
                  Description de la panne / du travail *
                </label>
                <textarea
                  id="nt-issue"
                  rows="3"
                  formControlName="issueDescription"
                  placeholder="Décrivez le problème en quelques mots..."
                  class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
                ></textarea>
                @if (form.controls.issueDescription.touched && form.controls.issueDescription.invalid) {
                  <p class="mt-1 text-xs text-red-600">Description requise (min. 3 caractères).</p>
                }
              </div>

              <div class="grid sm:grid-cols-2 gap-4">
                <div>
                  <label for="nt-price" class="block text-xs font-semibold text-navy-900 mb-1.5">
                    Tarif (TND) *
                  </label>
                  <input
                    id="nt-price"
                    type="number"
                    min="0"
                    step="0.01"
                    formControlName="estimatedPrice"
                    placeholder="0.00"
                    class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
                  />
                  @if (form.controls.estimatedPrice.touched && form.controls.estimatedPrice.invalid) {
                    <p class="mt-1 text-xs text-red-600">Veuillez saisir un tarif valide.</p>
                  }
                </div>
              </div>

              <div>
                <label for="nt-note" class="block text-xs font-semibold text-navy-900 mb-1.5">
                  Note visible par le client (optionnel)
                </label>
                <textarea
                  id="nt-note"
                  rows="2"
                  formControlName="initialNote"
                  placeholder="Ex. Pièce commandée, délai estimé 24h..."
                  class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
                ></textarea>
              </div>
            </div>
          </div>

          <div class="pt-4 border-t border-lavender-border flex items-center justify-end gap-3">
            <a
              routerLink="/app/dashboard"
              class="px-5 py-2.5 rounded-lg border border-lavender-border text-sm font-semibold text-navy-900 hover:bg-navy-50 transition"
            >
              Annuler
            </a>
            <button
              type="submit"
              [disabled]="submitting()"
              class="px-6 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 disabled:opacity-60 text-white text-sm font-semibold transition"
            >
              {{ submitting() ? 'Création...' : 'Créer le ticket' }}
            </button>
          </div>
        </form>

        <!-- Right preview & quota -->
        <aside class="space-y-5">
          <div class="rounded-2xl border border-lavender-border bg-white p-6 space-y-4">
            <h2 class="text-sm font-bold text-navy-600">Aperçu du ticket</h2>
            <div>
              <p class="text-xs text-navy-600">Code attribué automatiquement</p>
              <p class="text-2xl font-extrabold text-navy-900 mt-0.5">SRV-XXX</p>
            </div>
            <div class="flex items-center gap-4">
              <app-qr-code value="https://statustracker.app/track/SRV-XXX" [size]="110" />
              <p class="text-xs text-navy-700 leading-relaxed">
                Le QR Code sera généré à la création et imprimable sur le reçu.
              </p>
            </div>
          </div>

          @if (plan() === 'FREE') {
            <div class="rounded-2xl border border-lavender-border bg-white p-6 space-y-3">
              <h2 class="text-sm font-bold text-navy-900">Quota du plan Gratuit</h2>
              <div class="w-full h-2.5 rounded-full bg-navy-100 overflow-hidden">
                <div
                  class="h-full rounded-full bg-amberwarm-400 transition-all duration-300"
                  [style.width.%]="quotaPercent()"
                ></div>
              </div>
              <p class="text-xs text-navy-700">{{ activeCount() }} / {{ maxTickets() }} tickets actifs</p>
              <a
                routerLink="/app/subscription"
                class="block text-center w-full py-2 rounded-lg border border-lavender-border text-xs font-semibold text-navy-900 hover:bg-navy-50 transition"
              >
                Passer à Pro
              </a>
            </div>
          }
        </aside>
      </div>
    </div>
  `,
})
export class NewTicketComponent {
  private readonly fb = inject(FormBuilder);
  private readonly ticketsService = inject(TicketsService);
  private readonly tenantService = inject(TenantService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly quotaBlocked = signal(false);

  readonly plan = computed(() => this.tenantService.profile()?.plan ?? 'FREE');
  readonly activeCount = computed(() => this.tenantService.profile()?.quota?.activeTicketsCount ?? 0);
  readonly maxTickets = computed(() => this.tenantService.profile()?.quota?.maxActiveTickets ?? 10);
  readonly quotaPercent = computed(() => {
    const max = this.maxTickets();
    return max ? Math.min(100, Math.round((this.activeCount() / max) * 100)) : 0;
  });

  readonly form = this.fb.nonNullable.group({
    clientName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    clientPhone: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(30)]],
    deviceType: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    issueDescription: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(2000)]],
    estimatedPrice: [0, [Validators.required, Validators.min(0)]],
    initialNote: [''],
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.quotaBlocked.set(false);

    const { clientName, clientPhone, deviceType, issueDescription, estimatedPrice, initialNote } =
      this.form.getRawValue();

    this.ticketsService
      .create({
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        deviceType: deviceType.trim(),
        issueDescription: issueDescription.trim(),
        estimatedPrice: Number(estimatedPrice),
      })
      .pipe(
        switchMap((created) => {
          const note = initialNote.trim();
          if (note) {
            return this.ticketsService.addNote(created.id, note).pipe(switchMap(() => of(created)));
          }
          return of(created);
        })
      )
      .subscribe({
        next: (created) => {
          this.submitting.set(false);
          this.tenantService.getMe().subscribe({ error: () => undefined });
          void this.router.navigate(['/app/tickets', created.id, 'created']);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          if (err instanceof HttpErrorResponse && err.status === 403) {
            this.quotaBlocked.set(true);
          } else {
            this.errorMessage.set('Erreur lors de la création du ticket. Vérifiez les champs saisis.');
          }
        },
      });
  }
}
