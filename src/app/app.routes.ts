import { type Routes } from '@angular/router';
import { authGuard, signedOutGuard, staffGuard } from '@core/auth/auth.guards';
import { AppPaths } from '@core/routing/app-paths';

export const routes: Routes = [
  {
    path: AppPaths.signIn,
    canActivate: [signedOutGuard],
    loadChildren: () => import('./features/sign-in/sign-in.routes').then((m) => m.signInRoutes),
  },
  {
    // Browser dev mode only; on a phone the callback is a deep link handled by AuthService.
    path: AppPaths.callback,
    loadChildren: () =>
      import('./features/sign-in/sign-in.routes').then((m) => m.signInCallbackRoutes),
  },
  {
    path: AppPaths.notAvailable,
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/sign-in/sign-in.routes').then((m) => m.notAvailableRoutes),
  },
  {
    path: '',
    canActivate: [authGuard, staffGuard],
    loadComponent: () => import('./core/layout/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: AppPaths.myEvents },
      {
        path: AppPaths.myEvents,
        loadChildren: () =>
          import('./features/my-events/my-events.routes').then((m) => m.myEventsRoutes),
      },
      {
        path: AppPaths.settings,
        loadChildren: () =>
          import('./features/settings/settings.routes').then((m) => m.settingsRoutes),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
