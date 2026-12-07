import { type Routes } from '@angular/router';

export const myEventsRoutes: Routes = [
  {
    path: '',
    title: $localize`:@@myEvents.pageTitle:My events · SportsDay Teacher`,
    loadComponent: () => import('./pages/my-events.page').then((m) => m.MyEventsPage),
  },
];
