import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  type CanActivateFn,
  type RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { AuthService, type AuthStatus } from './auth.service';
import { authGuard, signedOutGuard, staffGuard } from './auth.guards';

function run(guard: CanActivateFn, status: AuthStatus, staff: boolean): string | true {
  const statusState = signal(status);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: AuthService,
        useValue: {
          status: statusState,
          isSignedIn: computed(() => ['signedIn', 'signedInOffline'].includes(statusState())),
          isStaff: signal(staff),
        },
      },
    ],
  });
  const result = TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  );
  return result instanceof UrlTree ? result.toString() : (result as true);
}

describe('auth guards', () => {
  it('should let a signed-in user in when offline', () => {
    expect(run(authGuard, 'signedInOffline', true)).toBe(true);
  });

  it('should send signed-out and expired users to sign in', () => {
    expect(run(authGuard, 'signedOut', false)).toBe('/sign-in');
    TestBed.resetTestingModule();
    expect(run(authGuard, 'expired', true)).toBe('/sign-in');
  });

  it('should send users who are not school staff to the not-available screen', () => {
    expect(run(staffGuard, 'signedIn', false)).toBe('/not-available');
  });

  it('should let staff in', () => {
    expect(run(staffGuard, 'signedIn', true)).toBe(true);
  });

  it('should send signed-in staff away from the welcome screen', () => {
    expect(run(signedOutGuard, 'signedIn', true)).toBe('/');
    TestBed.resetTestingModule();
    expect(run(signedOutGuard, 'signedIn', false)).toBe('/not-available');
  });

  it('should show the welcome screen when the session expired', () => {
    expect(run(signedOutGuard, 'expired', true)).toBe(true);
  });
});
