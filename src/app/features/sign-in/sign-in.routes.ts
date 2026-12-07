import { type Routes } from '@angular/router';

export const signInRoutes: Routes = [
  {
    path: '',
    title: $localize`:@@signIn.pageTitle:Sign in · SportsDay Teacher`,
    loadComponent: () => import('./pages/welcome.page').then((m) => m.WelcomePage),
  },
];

export const signInCallbackRoutes: Routes = [
  {
    path: '',
    title: $localize`:@@signIn.callbackTitle:Signing in · SportsDay Teacher`,
    loadComponent: () => import('./pages/callback.page').then((m) => m.CallbackPage),
  },
];

export const notAvailableRoutes: Routes = [
  {
    path: '',
    title: $localize`:@@notAvailable.pageTitle:Not available · SportsDay Teacher`,
    loadComponent: () => import('./pages/not-available.page').then((m) => m.NotAvailablePage),
  },
];
