import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { type LoginResponse, OidcSecurityService } from 'angular-auth-oidc-client';
import { of, throwError } from 'rxjs';
import { LocalDataWiper } from '@core/storage/local-data-wiper';
import { PreferenceKeys, SecureKeys } from '@core/storage/storage-keys';
import { buildAccessToken } from '@testing/build-access-token';
import { type FakeNative, provideFakeNative } from '@testing/fake-native';
import { provideTestAppConfig } from '@testing/test-config';
import { AuthService } from './auth.service';
import { claimsFromAccessToken } from './claims';
import { serializeIdentity } from './identity';
import { NativeRedirects } from './oidc.config';
import { type RefreshResult, TokenClient } from './token-client';

const FUTURE_EXP = Math.floor(Date.now() / 1000) + 3600;
const accessToken = (claims: Record<string, unknown> = {}) =>
  buildAccessToken({ realm_access: { roles: ['teacher'] }, exp: FUTURE_EXP, ...claims });
const teacher = claimsFromAccessToken(accessToken())!;
const callbackUrl = `${NativeRedirects.callback}?code=abc&state=xyz`;

function loginResponse(token: string, isAuthenticated = true): LoginResponse {
  return { isAuthenticated, accessToken: token, idToken: 'id', userData: null };
}

describe('AuthService', () => {
  let native: FakeNative;
  let oidc: {
    authorize: ReturnType<typeof vi.fn>;
    checkAuth: ReturnType<typeof vi.fn>;
    getRefreshToken: ReturnType<typeof vi.fn>;
    logoffLocal: ReturnType<typeof vi.fn>;
  };
  let tokenClient: { refresh: ReturnType<typeof vi.fn>; revoke: ReturnType<typeof vi.fn> };
  let wipeAll: ReturnType<typeof vi.fn>;

  function setup(refresh: RefreshResult = { kind: 'transient' }) {
    native = provideFakeNative();
    native.preferences.data.set(PreferenceKeys.installed, '1');
    oidc = {
      authorize: vi.fn(),
      checkAuth: vi.fn(() => of(loginResponse(accessToken()))),
      getRefreshToken: vi.fn(() => of('rt-from-login')),
      logoffLocal: vi.fn(),
    };
    tokenClient = {
      refresh: vi.fn(async () => refresh),
      revoke: vi.fn(async () => undefined),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideTestAppConfig(),
        ...native.providers,
        { provide: OidcSecurityService, useValue: oidc },
        { provide: TokenClient, useValue: tokenClient },
      ],
    });
    wipeAll = vi.spyOn(TestBed.inject(LocalDataWiper), 'wipeAll').mockResolvedValue();
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    return TestBed.inject(AuthService);
  }

  function storeSession(identity = teacher, refreshToken = 'stored-rt') {
    native.secureStorage.data.set(SecureKeys.refreshToken, refreshToken);
    native.secureStorage.data.set(SecureKeys.identity, serializeIdentity(identity));
  }

  describe('init', () => {
    it('should be signed out when nothing is stored', async () => {
      const auth = setup();

      await auth.init();

      expect(auth.status()).toBe('signedOut');
    });

    it('should stay signed in offline when the refresh fails for lack of signal', async () => {
      const auth = setup({ kind: 'transient' });
      storeSession();

      await auth.init();
      await auth.refreshNow();

      expect(auth.status()).toBe('signedInOffline');
      expect(auth.isSignedIn()).toBe(true);
      expect(auth.identity()?.sub).toBe(teacher.sub);
    });

    it('should be signed in when the stored session refreshes', async () => {
      const token = accessToken();
      const auth = setup({
        kind: 'ok',
        tokens: { accessToken: token, refreshToken: 'rotated', accessTokenExpiresAt: 0 },
      });
      storeSession();

      await auth.init();
      await auth.refreshNow();

      expect(auth.status()).toBe('signedIn');
      expect(native.secureStorage.data.get(SecureKeys.refreshToken)).toBe('rotated');
    });

    it('should mark the session expired but keep the identity when Keycloak rejects it', async () => {
      const auth = setup({ kind: 'expired' });
      storeSession();

      await auth.init();
      await auth.refreshNow();

      expect(auth.status()).toBe('expired');
      expect(auth.isSignedIn()).toBe(false);
      expect(native.secureStorage.data.has(SecureKeys.refreshToken)).toBe(false);
      expect(native.secureStorage.data.has(SecureKeys.identity)).toBe(true);
      expect(wipeAll).not.toHaveBeenCalled();
    });

    it('should clear secure storage when the app was freshly installed', async () => {
      const auth = setup();
      native.preferences.data.delete(PreferenceKeys.installed);
      storeSession();

      await auth.init();

      expect(native.secureStorage.clear).toHaveBeenCalled();
      expect(auth.status()).toBe('signedOut');
      expect(native.preferences.data.get(PreferenceKeys.installed)).toBe('1');
    });

    it('should finish sign-in when the app was cold-started by the callback link', async () => {
      const auth = setup();
      native.lifecycle.launchUrl.mockResolvedValue(callbackUrl);

      await auth.init();

      await vi.waitFor(() => expect(auth.status()).toBe('signedIn'));
      expect(oidc.checkAuth).toHaveBeenCalledWith(callbackUrl);
    });
  });

  describe('signIn', () => {
    it('should open Keycloak in the system browser when online', async () => {
      const auth = setup();
      await auth.init();
      oidc.authorize.mockImplementation(
        (_id: unknown, options: { urlHandler: (url: string) => void }) =>
          options.urlHandler('http://keycloak.test/auth'),
      );

      await auth.signIn();

      expect(native.browser.open).toHaveBeenCalledWith('http://keycloak.test/auth');
      expect(auth.signingIn()).toBe(true);
    });

    it('should ask for the login form when the previous user signed out', async () => {
      const auth = setup();
      await auth.init();
      native.preferences.data.set(PreferenceKeys.forceLoginPrompt, '1');

      await auth.signIn();

      expect(oidc.authorize).toHaveBeenCalledWith(
        undefined,
        expect.objectContaining({ customParams: { prompt: 'login' } }),
      );
    });

    it('should show the offline error when the phone has no connection', async () => {
      const auth = setup();
      await auth.init();
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

      await auth.signIn();

      expect(auth.signInError()).toBe('offline');
      expect(oidc.authorize).not.toHaveBeenCalled();
    });
  });

  describe('handleCallback', () => {
    it('should store the session and close the browser when sign-in succeeds', async () => {
      const auth = setup();
      await auth.init();

      expect(await auth.handleCallback(callbackUrl)).toBe(true);

      expect(auth.status()).toBe('signedIn');
      expect(native.browser.close).toHaveBeenCalled();
      expect(native.secureStorage.data.get(SecureKeys.refreshToken)).toBe('rt-from-login');
      expect(oidc.logoffLocal).toHaveBeenCalled();
      expect(native.preferences.data.has(PreferenceKeys.forceLoginPrompt)).toBe(false);
    });

    it('should wipe local data when a different teacher signs in', async () => {
      const auth = setup({ kind: 'expired' });
      storeSession({ ...teacher, sub: 'previous-teacher' });
      await auth.init();

      await auth.handleCallback(callbackUrl);

      expect(wipeAll).toHaveBeenCalled();
    });

    it('should wipe local data when the same teacher signs in for another school', async () => {
      const auth = setup({ kind: 'expired' });
      storeSession({ ...teacher, schoolId: 'other-school' });
      await auth.init();

      await auth.handleCallback(callbackUrl);

      expect(wipeAll).toHaveBeenCalled();
    });

    it('should keep local data when the same teacher signs back in after expiry', async () => {
      const auth = setup({ kind: 'expired' });
      storeSession();
      await auth.init();
      await auth.refreshNow();

      await auth.handleCallback(callbackUrl);

      expect(wipeAll).not.toHaveBeenCalled();
      expect(auth.status()).toBe('signedIn');
    });

    it('should show an error when Keycloak returns an error', async () => {
      const auth = setup();
      await auth.init();
      oidc.checkAuth.mockReturnValue(of(loginResponse('', false)));

      expect(await auth.handleCallback(`${callbackUrl}&error=access_denied`)).toBe(false);

      expect(auth.signInError()).toBe('failed');
      expect(auth.status()).toBe('signedOut');
    });

    it('should show an error when the code exchange throws', async () => {
      const auth = setup();
      await auth.init();
      oidc.checkAuth.mockReturnValue(throwError(() => new Error('state mismatch')));

      expect(await auth.handleCallback(callbackUrl)).toBe(false);
      expect(auth.signInError()).toBe('failed');
    });
  });

  describe('getAccessToken', () => {
    it('should return null without a refresh when signed out', async () => {
      const auth = setup();
      await auth.init();

      expect(await auth.getAccessToken()).toBeNull();
      expect(tokenClient.refresh).not.toHaveBeenCalled();
    });

    it('should reuse the access token while it is valid', async () => {
      const auth = setup();
      await auth.init();
      await auth.handleCallback(callbackUrl);

      expect(await auth.getAccessToken()).toBe(accessToken());
      expect(tokenClient.refresh).not.toHaveBeenCalled();
    });

    it('should refresh only once when several requests need a token at the same time', async () => {
      const auth = setup({ kind: 'transient' });
      storeSession();
      await auth.init();
      tokenClient.refresh.mockClear();

      await Promise.all([auth.getAccessToken(), auth.getAccessToken(), auth.getAccessToken()]);

      expect(tokenClient.refresh).toHaveBeenCalledTimes(1);
    });
  });

  describe('signOut', () => {
    it('should revoke, wipe and force the login form next time', async () => {
      const auth = setup();
      await auth.init();
      await auth.handleCallback(callbackUrl);

      await auth.signOut();

      expect(tokenClient.revoke).toHaveBeenCalledWith('rt-from-login');
      expect(wipeAll).toHaveBeenCalled();
      expect(native.preferences.data.get(PreferenceKeys.forceLoginPrompt)).toBe('1');
      expect(auth.status()).toBe('signedOut');
      expect(auth.identity()).toBeNull();
    });

    it('should still sign out locally when offline', async () => {
      const auth = setup({ kind: 'transient' });
      storeSession();
      await auth.init();
      tokenClient.revoke.mockResolvedValue(undefined); // revoke swallows its own failures

      await auth.signOut();

      expect(wipeAll).toHaveBeenCalled();
      expect(auth.status()).toBe('signedOut');
    });
  });

  it('should retry the refresh when the app resumes while offline', async () => {
    const auth = setup({ kind: 'transient' });
    storeSession();
    await auth.init();
    await auth.refreshNow();
    tokenClient.refresh.mockClear();

    native.lifecycle.resume.next();

    expect(tokenClient.refresh).toHaveBeenCalledTimes(1);
  });
});
