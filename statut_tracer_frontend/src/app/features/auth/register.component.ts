import {
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import gsap from 'gsap';
import { AuthService } from '../../core/services/auth.service';
import { BrandLogoComponent } from '../../shared/components/brand-logo.component';

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, BrandLogoComponent],
  template: `
    <div class="min-h-screen grid lg:grid-cols-2 bg-white">
      <!-- Left branding panel -->
      <div
        #brandPanel
        class="hidden lg:flex relative flex-col justify-between bg-navy-50 p-10 border-r border-lavender-border overflow-hidden"
      >
        <app-brand-logo class="absolute left-[109.74px] top-[10.36px]" />
        <div class="h-[53px]" aria-hidden="true"></div>

        <div class="max-w-md mx-auto">
          <h2 class="text-3xl font-extrabold text-navy-900 leading-tight">
            Suivez chaque commande en temps réel.
          </h2>
          <p class="mt-3 text-sm text-navy-700 leading-relaxed">
            Un lien numérique entre votre atelier et vos clients.
            Sans application, sans compte pour le client.
          </p>

          <div
            #previewCard
            class="mt-8 relative overflow-hidden rounded-2xl bg-navy-950 p-8 text-white shadow-xl border border-white/10 select-none flex flex-col items-center justify-center min-h-[220px]"
          >
            <!-- Cursor spotlight -->
            <div
              #spotlight
              class="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300"
              style="background: radial-gradient(240px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(255, 107, 61, 0.24), transparent 70%);"
            ></div>

            <div class="relative flex items-center justify-center">
              <!-- StatusTracker mark: outer orbits and inner ring counter-rotate -->
              <svg
                viewBox="0 0 53 53"
                class="w-48 h-48 overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <mask
                    id="register-logo-mask"
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width="53"
                    height="53"
                  >
                    <rect width="53" height="53" fill="white" />
                    <rect
                      x="25.4365"
                      y="14.9746"
                      width="1.6411"
                      height="21.1284"
                      fill="black"
                    />
                    <path
                      d="M18.667 25.2309L20.7183 23.1796L25.6414 28.1027L35.2825 17.436L38.7697 15.7949L25.6414 32.2053L18.667 25.2309Z"
                      fill="black"
                    />
                  </mask>
                </defs>

                <g mask="url(#register-logo-mask)">
                  <!-- External broken orbit (clockwise) -->
                  <g #logoOuter>
                    <path
                      d="M20.9972 13.1664C27.8871 10.2618 35.8271 13.4925 38.7317 20.3824M31.5158 38.1169C24.6259 41.0217 16.6859 37.7909 13.7812 30.901"
                      fill="none"
                      stroke="#A5B4FC"
                      stroke-opacity="0.75"
                      stroke-width="2.25643"
                    />
                  </g>

                  <!-- Inner ring with a traveling gap (counterclockwise) -->
                  <g #logoInner>
                    <path
                      d="M18.526 20.229A9.436 9.436 0 1 1 18.526 31.053"
                      fill="none"
                      stroke="#FF6B3D"
                      stroke-width="2.0513"
                      stroke-linecap="round"
                    />
                  </g>
                </g>

                <!-- Static checkmark -->
                <path
                  d="M18.667 25.2309L20.7183 23.1796L25.6414 28.1027L35.2825 17.436L38.7697 15.7949L25.6414 32.2053L18.667 25.2309Z"
                  fill="#F8FAFC"
                />
                <path
                  d="M25.6416 28.1027L35.2827 17.436L38.7699 15.7949L29.5391 24.2053L25.6416 28.1027Z"
                  fill="#60A5FA"
                />
              </svg>
            </div>

            <p class="relative mt-2 text-xs font-medium text-white/70 tracking-wide">
              Surveillance active de vos réparations en temps réel
            </p>
          </div>
        </div>

        <p class="text-xs text-navy-600">© 2026 StatusTracker</p>
      </div>

      <!-- Right form panel -->
      <div class="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div class="lg:hidden mb-8">
          <app-brand-logo />
        </div>

        <div class="w-full max-w-md mx-auto">
          <h1 class="text-2xl font-extrabold text-navy-900">Créer votre compte</h1>
          <p class="mt-1 text-sm text-navy-600">Espace commerçant — gratuit jusqu'à 10 tickets actifs.</p>

          <!-- Segmented tabs -->
          <div class="mt-6 grid grid-cols-2 rounded-lg border border-lavender-border p-1 bg-white">
            <a
              routerLink="/login"
              class="text-center py-2 rounded-md text-sm font-medium text-navy-600 hover:text-navy-900 transition"
            >
              Connexion
            </a>
            <span class="text-center py-2 rounded-md bg-navy-50 border border-navy-200 text-sm font-semibold text-navy-900">
              Inscription
            </span>
          </div>

          @if (errorMessage()) {
            <div
              role="alert"
              class="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {{ errorMessage() }}
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="mt-6 space-y-4">
            <div>
              <label for="reg-shop" class="block text-xs font-semibold text-navy-900 mb-1.5">
                Nom de l'atelier *
              </label>
              <input
                id="reg-shop"
                type="text"
                formControlName="shopName"
                placeholder="Ex. Atelier Mobile Plus"
                class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
              />
              @if (form.controls.shopName.touched && form.controls.shopName.invalid) {
                <p class="mt-1 text-xs text-red-600">Le nom de l'atelier doit contenir au moins 2 caractères.</p>
              }
            </div>

            <div>
              <label for="reg-email" class="block text-xs font-semibold text-navy-900 mb-1.5">
                Adresse e-mail *
              </label>
              <input
                id="reg-email"
                type="email"
                formControlName="email"
                autocomplete="email"
                placeholder="nom@exemple.com"
                class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
              />
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <p class="mt-1 text-xs text-red-600">Veuillez saisir une adresse e-mail valide.</p>
              }
            </div>

            <div>
              <label for="reg-password" class="block text-xs font-semibold text-navy-900 mb-1.5">
                Mot de passe *
              </label>
              <input
                id="reg-password"
                type="password"
                formControlName="password"
                autocomplete="new-password"
                placeholder="8 caractères minimum"
                class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
              />
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <p class="mt-1 text-xs text-red-600">Le mot de passe doit contenir au moins 8 caractères.</p>
              }
            </div>

            <div>
              <label for="reg-confirm" class="block text-xs font-semibold text-navy-900 mb-1.5">
                Confirmer le mot de passe *
              </label>
              <input
                id="reg-confirm"
                type="password"
                formControlName="confirmPassword"
                autocomplete="new-password"
                placeholder="••••••••"
                class="w-full rounded-lg border border-lavender-border px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-600"
              />
              @if (form.controls.confirmPassword.touched && form.hasError('mismatch')) {
                <p class="mt-1 text-xs text-red-600">Les mots de passe ne correspondent pas.</p>
              }
            </div>

            <label class="flex items-center gap-2.5 text-xs text-navy-700 cursor-pointer">
              <input
                type="checkbox"
                formControlName="acceptTerms"
                class="rounded border-lavender-border text-navy-900 focus:ring-navy-600"
              />
              <span>J'accepte les conditions d'utilisation</span>
            </label>
            @if (form.controls.acceptTerms.touched && form.controls.acceptTerms.invalid) {
              <p class="text-xs text-red-600">Vous devez accepter les conditions d'utilisation.</p>
            }

            <button
              type="submit"
              [disabled]="loading()"
              class="w-full py-2.5 rounded-lg bg-coral-500 hover:bg-coral-600 disabled:opacity-60 text-white text-sm font-semibold transition"
            >
              {{ loading() ? 'Création en cours...' : 'Créer mon compte' }}
            </button>
          </form>

          <p class="mt-6 text-center text-xs text-navy-600">
            Déjà un compte ?
            <a routerLink="/login" class="font-semibold text-navy-900 hover:underline">Se connecter</a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly brandPanel = viewChild<ElementRef<HTMLElement>>('brandPanel');
  private readonly previewCard = viewChild<ElementRef<HTMLElement>>('previewCard');
  private readonly spotlight = viewChild<ElementRef<HTMLElement>>('spotlight');
  private readonly logoOuter = viewChild<ElementRef<SVGGElement>>('logoOuter');
  private readonly logoInner = viewChild<ElementRef<SVGGElement>>('logoInner');

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group(
    {
      shopName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
      confirmPassword: ['', [Validators.required]],
      acceptTerms: [false, [Validators.requiredTrue]],
    },
    { validators: passwordsMatchValidator }
  );

  constructor() {
    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return;
      this.initCardAnimation();
    });
  }

  private initCardAnimation(): void {
    const panel = this.brandPanel()?.nativeElement;
    const card = this.previewCard()?.nativeElement;
    const spot = this.spotlight()?.nativeElement;
    const outerRing = this.logoOuter()?.nativeElement;
    const innerRing = this.logoInner()?.nativeElement;
    if (!panel || !card || !spot || !outerRing || !innerRing) return;

    let outerSpin: gsap.core.Tween | null = null;
    let innerSpin: gsap.core.Tween | null = null;

    const ctx = gsap.context(() => {
      gsap.from(card, {
        y: 18,
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
      });

      outerSpin = gsap.to(outerRing, {
        rotation: 360,
        duration: 16,
        repeat: -1,
        ease: 'none',
        svgOrigin: '26.256 25.641',
      });

      innerSpin = gsap.to(innerRing, {
        rotation: -360,
        duration: 10,
        repeat: -1,
        ease: 'none',
        svgOrigin: '26.256 25.641',
      });
    }, panel);

    const onMouseMove = (e: MouseEvent) => {
      const cardRect = card.getBoundingClientRect();
      spot.style.setProperty('--spot-x', `${e.clientX - cardRect.left}px`);
      spot.style.setProperty('--spot-y', `${e.clientY - cardRect.top}px`);
      spot.style.opacity = '1';
    };

    const onMouseLeave = () => {
      spot.style.opacity = '0';
    };

    const onCardEnter = () => {
      outerSpin?.timeScale(2.2);
      innerSpin?.timeScale(2.2);
    };

    const onCardLeave = () => {
      outerSpin?.timeScale(1);
      innerSpin?.timeScale(1);
    };

    panel.addEventListener('mousemove', onMouseMove);
    panel.addEventListener('mouseleave', onMouseLeave);
    card.addEventListener('mouseenter', onCardEnter);
    card.addEventListener('mouseleave', onCardLeave);

    this.destroyRef.onDestroy(() => {
      panel.removeEventListener('mousemove', onMouseMove);
      panel.removeEventListener('mouseleave', onMouseLeave);
      card.removeEventListener('mouseenter', onCardEnter);
      card.removeEventListener('mouseleave', onCardLeave);
      ctx.revert();
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const { shopName, email, password } = this.form.getRawValue();
    this.auth.register({ shopName, email, password }).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/app/dashboard']);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.errorMessage.set('Cette adresse e-mail est déjà utilisée.');
        } else {
          this.errorMessage.set("Impossible de créer le compte. Vérifiez les informations saisies.");
        }
      },
    });
  }
}
