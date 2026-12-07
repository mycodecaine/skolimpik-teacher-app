import { type Routes } from '@angular/router';

export const signInRoutes: Routes = [
  {
    path: '',
    title: $localize`:@@signIn.pageTitle:SportsDay Teacher`,
    loadComponent: () => import('./pages/welcome.page').then((m) => m.WelcomePage),
  },
];
