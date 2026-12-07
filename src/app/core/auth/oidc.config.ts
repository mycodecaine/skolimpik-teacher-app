import { isDevMode } from '@angular/core';
import { LogLevel, type OpenIdConfiguration } from 'angular-auth-oidc-client';
import { type AppConfig } from '@core/config/app-config.model';
import { AppPaths } from '@core/routing/app-paths';

export const OIDC_SCOPES = 'openid profile email offline_access';

/** Custom-scheme redirects (ADR 0002). Registered in AndroidManifest.xml and Info.plist. */
export const NativeRedirects = {
  scheme: 'my.codecaine.sportsday.teacher',
  callback: 'my.codecaine.sportsday.teacher:/callback',
  logout: 'my.codecaine.sportsday.teacher:/logout',
} as const;

/**
 * The library does sign-in only: authorize (PKCE S256) and the code exchange. Refreshing and
 * revoking tokens is ours (token-client.ts), because the library treats a Keycloak 5xx during
 * refresh as a lost session and deletes it (see ADR 0002 revision).
 */
export function buildOidcConfig(
  config: AppConfig,
  runtime: { isNative: boolean; origin: string },
): OpenIdConfiguration {
  const redirect = runtime.isNative
    ? NativeRedirects.callback
    : `${runtime.origin}/${AppPaths.callback}`;
  return {
    authority: config.keycloak.authority,
    clientId: config.keycloak.clientId,
    redirectUrl: redirect,
    postLogoutRedirectUri: runtime.isNative ? NativeRedirects.logout : runtime.origin,
    responseType: 'code',
    scope: OIDC_SCOPES,
    useRefreshToken: true,
    silentRenew: false,
    autoUserInfo: false,
    renewUserInfoAfterTokenRenew: false,
    // We attach tokens ourselves (core/http/auth.interceptor.ts) with a strict origin check.
    secureRoutes: [],
    // The library must not navigate after the callback; AuthService does.
    triggerAuthorizationResultEvent: true,
    logLevel: isDevMode() ? LogLevel.Warn : LogLevel.None,
  };
}
