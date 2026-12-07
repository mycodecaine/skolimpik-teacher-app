import { type Routes } from '@angular/router';

export const settingsRoutes: Routes = [
  {
    path: '',
    title: $localize`:@@settings.pageTitle:Settings · SportsDay Teacher`,
    loadComponent: () => import('./pages/settings.page').then((m) => m.SettingsPage),
  },
];
