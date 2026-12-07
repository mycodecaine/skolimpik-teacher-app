import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { firstValueFrom } from 'rxjs';
import { AppLifecycleService } from '@core/native/app-lifecycle.service';
import { BrowserService } from '@core/native/browser.service';
import { PreferencesService } from '@core/native/preferences.service';
import { SecureStorageService } from '@core/native/secure-storage.service';
import { AppPaths } from '@core/routing/app-paths';
import { LocalDataWiper } from '@core/storage/local-data-wiper';
import { PreferenceKeys, SecureKeys } from '@core/storage/storage-keys';
import { claimsFromAccessToken } from './claims';
import { type Identity, isSameUser, isStaff, parseIdentity, serializeIdentity } from './identity';
import { NativeRedirects } from './oidc.config';
import { OidcFlowStorage } from './oidc-flow-storage';
import { isSafeReturnUrl } from './return-url';
import { type RefreshResult, TokenClient, accessTokenExpiry } from './token-client';

/**
 * - `signedIn`: valid tokens.
 * - `signedInOffline`: a stored session we couldn't refresh yet (no signal). The app works
 *   from cached data and queues results.
 * - `expired`: Keycloak ended the session. Queued results are kept for the same user.
 */
export type AuthStatus = 'unknown' | 'signedOut' | 'signedIn' | 'signedInOffline' | 'expired';

export type SignInError = 'failed' | 'offline';

/** Refresh this long before the access token expires. */
const EXPIRY_MARGIN_MS = 30_000;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly oidc = inject(OidcSecurityService);
  private readonly flowStorage = inject(OidcFlowStorage);
  private readonly tokenClient = inject(TokenClient);
  private readonly secureStorage = inject(SecureStorageService);
  private readonly preferences = inject(PreferencesService);
  private readonly wiper = inject(LocalDataWiper);
  private readonly browser = inject(BrowserService);
  private readonly lifecycle = inject(AppLifecycleService);
  private readonly router = inject(Router);

  private readonly statusState = signal<AuthStatus>('unknown');
  private readonly identityState = signal<Identity | null>(null);
  private readonly signingInState = signal(false);
  private readonly signInErrorState = signal<SignInError | null>(null);

  readonly status = this.statusState.asReadonly();
  readonly identity = this.identityState.asReadonly();
  readonly signingIn = this.signingInState.asReadonly();
  readonly signInError = this.signInErrorState.asReadonly();
  readonly isSignedIn = computed(() => {
    const status = this.statusState();
    return status === 'signedIn' || status === 'signedInOffline';
  });
  readonly isStaff = computed(() => isStaff(this.identityState()));

  private accessToken: string | null = null;
  private accessTokenExpiresAt = 0;
  private refreshToken: string | null = null;
  private refreshInFlight: Promise<RefreshResult['kind']> | null = null;
  private callbackInFlight: Promise<boolean> | null = null;
  private returnUrl: string | null = null;

  /** App initializer: runs before the first navigation. Never waits for the network. */
  async init(): Promise<void> {
    await this.clearIfFreshInstall();
    await this.flowStorage.load();
    const [refreshToken, rawIdentity] = await Promise.all([
      this.secureStorage.get(SecureKeys.refreshToken),
      this.secureStorage.get(SecureKeys.identity),
    ]);
    this.refreshToken = refreshToken;
    this.identityState.set(parseIdentity(rawIdentity));

    this.lifecycle.urlOpen$.subscribe((url) => void this.handleNativeUrl(url));
    this.lifecycle.resume$.subscribe(() => {
      if (this.statusState() === 'signedInOffline') {
        void this.refreshNow();
      }
    });
    this.browser.finished$.subscribe(() => this.signingInState.set(false));

    if (this.refreshToken && this.identityState()) {
      this.statusState.set('signedInOffline');
      void this.refreshNow();
    } else {
      this.statusState.set(this.identityState() ? 'expired' : 'signedOut');
    }

    const launchUrl = await this.lifecycle.launchUrl();
    if (launchUrl) {
      void this.handleNativeUrl(launchUrl);
    }
  }

  /** Opens Keycloak in the system browser (TA-1.1). */
  async signIn(returnUrl?: string): Promise<void> {
    this.signInErrorState.set(null);
    if (!navigator.onLine) {
      this.signInErrorState.set('offline');
      return;
    }
    this.returnUrl = isSafeReturnUrl(returnUrl) ? returnUrl : null;
    this.signingInState.set(true);
    const forceLogin = (await this.preferences.get(PreferenceKeys.forceLoginPrompt)) === '1';
    this.oidc.authorize(undefined, {
      customParams: forceLogin ? { prompt: 'login' } : {},
      urlHandler: (url) => {
        this.browser.open(url).catch(() => {
          this.signingInState.set(false);
          this.signInErrorState.set('failed');
        });
      },
    });
  }

  /**
   * Finishes sign-in from the redirect URL (deep link on a phone, `/callback` in a browser).
   * Returns true when signed in.
   */
  handleCallback(url: string): Promise<boolean> {
    this.callbackInFlight ??= this.completeSignIn(url).finally(() => {
      this.callbackInFlight = null;
    });
    return this.callbackInFlight;
  }

  /** A valid access token for API calls, refreshing first if needed. Null when offline. */
  async getAccessToken(): Promise<string | null> {
    if (this.accessToken && Date.now() < this.accessTokenExpiresAt - EXPIRY_MARGIN_MS) {
      return this.accessToken;
    }
    if (!this.refreshToken) {
      return null;
    }
    const result = await this.refreshNow();
    return result === 'ok' ? this.accessToken : null;
  }

  /** Refreshes now. Deduplicates concurrent calls. */
  refreshNow(): Promise<RefreshResult['kind']> {
    this.refreshInFlight ??= this.doRefresh().finally(() => {
      this.refreshInFlight = null;
    });
    return this.refreshInFlight;
  }

  /**
   * Signs out (TA-1.4): revokes the session (best effort), wipes all local data, and makes the
   * next sign-in show the login form. Works offline. The caller confirms pending uploads first.
   */
  async signOut(): Promise<void> {
    const refreshToken = this.refreshToken;
    this.clearTokens();
    if (refreshToken) {
      await this.tokenClient.revoke(refreshToken);
    }
    this.oidc.logoffLocal();
    await this.wiper.wipeAll();
    await this.preferences.set(PreferenceKeys.forceLoginPrompt, '1');
    this.identityState.set(null);
    this.statusState.set('signedOut');
    await this.router.navigateByUrl(`/${AppPaths.signIn}`);
  }

  private async doRefresh(): Promise<RefreshResult['kind']> {
    const refreshToken = this.refreshToken;
    if (!refreshToken) {
      return 'expired';
    }
    const result = await this.tokenClient.refresh(refreshToken);
    if (this.refreshToken !== refreshToken) {
      // Signed out (or in as someone else) while the request was running.
      return result.kind;
    }
    switch (result.kind) {
      case 'ok':
        await this.storeSession(result.tokens.accessToken, result.tokens.refreshToken);
        break;
      case 'transient':
        if (this.statusState() === 'signedIn' && !this.hasValidAccessToken()) {
          this.statusState.set('signedInOffline');
        }
        break;
      case 'expired':
        // Keep the identity: queued results resume if the same user signs back in.
        this.clearTokens();
        await this.secureStorage.remove(SecureKeys.refreshToken);
        this.statusState.set('expired');
        await this.router.navigateByUrl(`/${AppPaths.signIn}`);
        break;
    }
    return result.kind;
  }

  private async completeSignIn(url: string): Promise<boolean> {
    try {
      const response = await firstValueFrom(this.oidc.checkAuth(url));
      await this.browser.close();
      const refreshToken = response.isAuthenticated
        ? await firstValueFrom(this.oidc.getRefreshToken())
        : null;
      const identity = claimsFromAccessToken(response.accessToken);
      if (!response.isAuthenticated || !refreshToken || !identity) {
        this.failSignIn(url);
        return false;
      }

      const previous = this.identityState();
      if (previous && !isSameUser(previous, identity)) {
        await this.wiper.wipeAll();
      }
      await this.storeSession(response.accessToken, refreshToken);
      await this.preferences.remove(PreferenceKeys.forceLoginPrompt);
      // The library's copy of the tokens isn't needed any more; ours are in memory.
      this.oidc.logoffLocal();
      this.signingInState.set(false);
      await this.router.navigateByUrl(this.returnUrl ?? '/');
      this.returnUrl = null;
      return true;
    } catch {
      this.failSignIn(url);
      return false;
    }
  }

  private async storeSession(accessToken: string, refreshToken: string): Promise<void> {
    const identity = claimsFromAccessToken(accessToken);
    this.accessToken = accessToken;
    this.accessTokenExpiresAt = accessTokenExpiry(accessToken);
    this.refreshToken = refreshToken;
    await this.secureStorage.set(SecureKeys.refreshToken, refreshToken);
    if (identity) {
      this.identityState.set(identity);
      await this.secureStorage.set(SecureKeys.identity, serializeIdentity(identity));
    }
    this.statusState.set('signedIn');
  }

  private failSignIn(url: string): void {
    this.signingInState.set(false);
    this.signInErrorState.set('failed');
    // OAuth error code only (e.g. access_denied); never the URL, which may contain a code.
    const code = safeErrorParam(url);
    console.warn(`[auth] Sign-in did not complete${code ? ` (${code})` : ''}.`);
  }

  private async handleNativeUrl(url: string): Promise<void> {
    if (url.startsWith(NativeRedirects.callback)) {
      await this.handleCallback(url);
    }
  }

  private hasValidAccessToken(): boolean {
    return !!this.accessToken && Date.now() < this.accessTokenExpiresAt;
  }

  private clearTokens(): void {
    this.accessToken = null;
    this.accessTokenExpiresAt = 0;
    this.refreshToken = null;
  }

  /** The iOS Keychain survives an uninstall; a fresh install must not inherit a session. */
  private async clearIfFreshInstall(): Promise<void> {
    if ((await this.preferences.get(PreferenceKeys.installed)) === '1') {
      return;
    }
    await this.secureStorage.clear();
    await this.preferences.set(PreferenceKeys.installed, '1');
  }
}

function safeErrorParam(url: string): string | null {
  try {
    const error = new URL(url).searchParams.get('error');
    return error && /^[a-z_]{1,40}$/.test(error) ? error : null;
  } catch {
    return null;
  }
}
