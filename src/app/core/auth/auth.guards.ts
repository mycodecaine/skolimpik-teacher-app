import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AppPaths } from '@core/routing/app-paths';
import { AuthService } from './auth.service';

/** Signed in, online or offline (a stored session counts: the field may have no signal). */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isSignedIn() || inject(Router).createUrlTree([`/${AppPaths.signIn}`]);
};

/** Teachers and school admins with a school (TA-1.3). UI convenience; the API enforces access. */
export const staffGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isStaff() || inject(Router).createUrlTree([`/${AppPaths.notAvailable}`]);
};

/** The welcome screen is for signed-out users only. */
export const signedOutGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.isSignedIn()) {
    return true;
  }
  return inject(Router).createUrlTree([auth.isStaff() ? '/' : `/${AppPaths.notAvailable}`]);
};
