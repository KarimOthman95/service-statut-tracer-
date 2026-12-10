import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/landing/landing.component').then((m) => m.LandingComponent),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'track',
    loadComponent: () =>
      import('./features/public/track-entry.component').then((m) => m.TrackEntryComponent),
  },
  {
    path: 'track/:code',
    loadComponent: () =>
      import('./features/public/public-ticket.component').then((m) => m.PublicTicketComponent),
  },
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/merchant/merchant-shell.component').then((m) => m.MerchantShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/merchant/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'tickets/new',
        loadComponent: () =>
          import('./features/merchant/new-ticket.component').then((m) => m.NewTicketComponent),
      },
      {
        path: 'tickets/:id/created',
        loadComponent: () =>
          import('./features/merchant/ticket-created.component').then((m) => m.TicketCreatedComponent),
      },
      {
        path: 'tickets/:id',
        loadComponent: () =>
          import('./features/merchant/ticket-detail.component').then((m) => m.TicketDetailComponent),
      },
      {
        path: 'archives',
        loadComponent: () =>
          import('./features/merchant/archive-ticket.component').then((m) => m.ArchiveTicketComponent),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/merchant/settings.component').then((m) => m.SettingsComponent),
      },
      {
        path: 'subscription',
        loadComponent: () =>
          import('./features/merchant/subscription.component').then((m) => m.SubscriptionComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
