import { type Routes } from '@angular/router';
import { AppPaths } from '@core/routing/app-paths';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: AppPaths.signIn },
  {
    path: AppPaths.signIn,
    loadChildren: () => import('./features/sign-in/sign-in.routes').then((m) => m.signInRoutes),
  },
  { path: '**', redirectTo: AppPaths.signIn },
];
