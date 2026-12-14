import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TenantService } from '../../core/services/tenant.service';
import { resolveAssetUrl } from '../../core/models/api.models';
import { environment } from '../../../environments/environment.prod';
import { StatusStepperComponent } from '../../shared/components/status-stepper.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [ReactiveFormsModule, StatusStepperComponent],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-navy-900">Paramètres de l'atelier</h1>
        <p class="text-sm text-navy-600 mt-0.5">Personnalisez ce que voient vos clients</p>
      </div>

      @if (savedMessage()) {
        <div role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {{ savedMessage() }}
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
          class="lg:col-span-2 rounded-2xl border border-lavender-border bg-white p-6 space-y-5"
        >
          <h2 class="text-sm font-bold text-navy-900">Identité</h2>

          <!-- Logo upload -->
          <div class="flex items-center gap-5">
            @if (previewLogoUrl()) {
              <img
                [src]="previewLogoUrl()"
                alt="Logo de l'atelier"
                class="w-20 h-20 rounded-2xl object-cover border border-navy-200 bg-white"
              />
            } @else {
              <div class="w-20 h-20 rounded-2xl border border-navy-200 bg-navy-50 flex items-center justify-center text-lg font-bold text-navy-900">
                {{ shopInitials() }}
              </div>
            }

            <div>
              <label
                for="logo-upload"
                class="inline-block cursor-pointer px-4 py-2 rounded-lg border border-lavender-border text-xs font-semibold text-navy-900 hover:bg-navy-50 transition"
              >
                Téléverser un logo
              </label>
              <input
                id="logo-upload"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                class="sr-only"
                (change)="onFileSelected($event)"
              />
              <p class="mt-1.5 text-xs text-navy-600">PNG, JPG ou WebP, 2 Mo max.</p>
            </div>
          </div>

          <div>
            <label for="shop-name" class="block text-xs font-semibold text-navy-900 mb-1.5">
              Nom de l'atelier *
            </label>
            <input
              id="shop-name"
              type="text"
              formControlName="name"
              placeholder="Ex. Atelier Mobile Plus"
              class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
            />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <p class="mt-1 text-xs text-red-600">Le nom doit contenir entre 2 et 100 caractères.</p>
            }
          </div>

          <div>
            <label for="shop-whatsapp" class="block text-xs font-semibold text-navy-900 mb-1.5">
              Numéro WhatsApp
            </label>
            <input
              id="shop-whatsapp"
              type="tel"
              formControlName="whatsappNumber"
              placeholder="+216 20 000 000"
              class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
            />
            <p class="mt-1 text-xs text-navy-600">Utilisé pour le bouton « Contacter » sur la page client.</p>
          </div>

          <div class="pt-4 border-t border-lavender-border flex justify-end gap-3">
            <button
              type="submit"
              [disabled]="saving()"
              class="px-6 py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 disabled:opacity-60 text-white text-sm font-semibold transition"
            >
              {{ saving() ? 'Enregistrement...' : 'Enregistrer' }}
            </button>
          </div>
        </form>

        <!-- Live preview -->
        <aside class="rounded-2xl border border-lavender-border bg-white p-5 space-y-4">
          <h2 class="text-sm font-bold text-navy-600">Aperçu de la page client</h2>

          <div class="rounded-xl border border-lavender-border overflow-hidden">
            <div class="bg-navy-50 px-3 py-2 flex items-center gap-1.5 border-b border-lavender-border">
              <span class="w-2.5 h-2.5 rounded-full border border-navy-200 bg-white"></span>
              <span class="w-2.5 h-2.5 rounded-full border border-navy-200 bg-white"></span>
              <span class="w-2.5 h-2.5 rounded-full border border-navy-200 bg-white"></span>
            </div>

            <div class="p-4 space-y-5 bg-white">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  @if (previewLogoUrl()) {
                    <img
                      [src]="previewLogoUrl()"
                      alt="Aperçu logo"
                      class="w-8 h-8 rounded-lg object-cover border border-lavender-border shrink-0"
                    />
                  } @else {
                    <div class="w-8 h-8 rounded-lg border border-navy-200 bg-navy-50 flex items-center justify-center text-xs font-bold text-navy-900 shrink-0">
                      {{ shopInitials() }}
                    </div>
                  }
                  <span class="text-xs font-bold text-navy-900 truncate">
                    {{ form.controls.name.value || 'Mon Atelier' }}
                  </span>
                </div>

                @if (form.controls.whatsappNumber.value) {
                  <span class="px-2.5 py-1 rounded-md border border-lavender-border text-[11px] font-semibold text-navy-900 shrink-0">
                    WhatsApp
                  </span>
                }
              </div>

              <div>
                <p class="text-sm font-extrabold text-navy-900 mb-3">Commande SRV-104</p>
                <app-status-stepper status="READY" [showTimestamps]="false" />
              </div>

              <div class="rounded-xl border border-lavender-border bg-navy-50/40 p-3.5">
                <p class="text-[11px] text-navy-600">Montant à payer</p>
                <p class="text-lg font-extrabold text-navy-900 mt-0.5">120 TND</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  `,
})
export class SettingsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly tenantService = inject(TenantService);

  readonly saving = signal(false);
  readonly savedMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly selectedFile = signal<File | null>(null);
  readonly localLogoPreview = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    whatsappNumber: [''],
  });

  readonly previewLogoUrl = computed(() => {
    return (
      this.localLogoPreview() ??
      resolveAssetUrl(this.tenantService.profile()?.logoUrl, environment.apiUrl)
    );
  });

  readonly shopInitials = computed(() => {
    const n = this.form.controls.name.value.trim() || 'MA';
    return n.slice(0, 2).toUpperCase();
  });

  ngOnInit(): void {
    this.tenantService.getMe().subscribe({
      next: (profile) => {
        this.form.patchValue({
          name: profile.name,
          whatsappNumber: profile.whatsappNumber ?? '',
        });
      },
      error: () => undefined,
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      this.errorMessage.set('Le logo ne doit pas dépasser 2 Mo.');
      return;
    }

    this.errorMessage.set(null);
    this.selectedFile.set(file);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.localLogoPreview.set(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.savedMessage.set(null);
    this.errorMessage.set(null);

    const { name, whatsappNumber } = this.form.getRawValue();
    this.tenantService
      .updateSettings({
        name: name.trim(),
        whatsappNumber: whatsappNumber.trim(),
        logo: this.selectedFile(),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.selectedFile.set(null);
          this.savedMessage.set('Paramètres enregistrés avec succès.');
        },
        error: () => {
          this.saving.set(false);
          this.errorMessage.set("Impossible d'enregistrer les paramètres.");
        },
      });
  }
}
