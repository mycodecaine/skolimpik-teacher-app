import { HttpBackend, HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { APP_CONFIG } from '@core/config/app-config.token';
import { decodeJwtPayload } from './claims';

export interface TokenSet {
  readonly accessToken: string;
  readonly refreshToken: string;
  /** Epoch ms when the access token expires. */
  readonly accessTokenExpiresAt: number;
}

/**
 * `expired`: Keycloak says the session is gone (sign in again, keep queued results).
 * `transient`: offline, timeout, 429 or 5xx (stay signed in, try again later).
 */
export type RefreshResult =
  | { readonly kind: 'ok'; readonly tokens: TokenSet }
  | { readonly kind: 'expired' }
  | { readonly kind: 'transient' };

interface Discovery {
  readonly tokenEndpoint: string;
  readonly revocationEndpoint: string | null;
}

const REFRESH_TIMEOUT_MS = 15_000;
const REVOKE_TIMEOUT_MS = 5_000;

/**
 * Refresh and revoke against Keycloak. Uses `HttpBackend`, so no interceptor ever sees these
 * requests (and no API token is attached). Tokens and response bodies are never logged.
 */
@Injectable({ providedIn: 'root' })
export class TokenClient {
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly config = inject(APP_CONFIG);
  private discovery: Promise<Discovery> | null = null;

  async refresh(refreshToken: string): Promise<RefreshResult> {
    try {
      const { tokenEndpoint } = await this.discover();
      const body = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: this.config.keycloak.clientId,
        refresh_token: refreshToken,
      });
      const response = await firstValueFrom(
        this.http
          .post<unknown>(tokenEndpoint, body.toString(), { headers: formHeaders() })
          .pipe(timeout(REFRESH_TIMEOUT_MS)),
      );
      const tokens = toTokenSet(response, refreshToken);
      return tokens ? { kind: 'ok', tokens } : { kind: 'transient' };
    } catch (error: unknown) {
      return isSessionGone(error) ? { kind: 'expired' } : { kind: 'transient' };
    }
  }

  /** Best effort: never throws. The local sign-out happens whether or not this succeeds. */
  async revoke(refreshToken: string): Promise<void> {
    try {
      const { revocationEndpoint } = await this.discover();
      if (!revocationEndpoint) {
        return;
      }
      const body = new URLSearchParams({
        client_id: this.config.keycloak.clientId,
        token: refreshToken,
        token_type_hint: 'refresh_token',
      });
      await firstValueFrom(
        this.http
          .post(revocationEndpoint, body.toString(), { headers: formHeaders() })
          .pipe(timeout(REVOKE_TIMEOUT_MS)),
      );
    } catch {
      console.warn('[auth] Token revocation failed; signed out locally.');
    }
  }

  private discover(): Promise<Discovery> {
    this.discovery ??= firstValueFrom(
      this.http
        .get<unknown>(`${this.config.keycloak.authority}/.well-known/openid-configuration`)
        .pipe(timeout(REFRESH_TIMEOUT_MS)),
    )
      .then(parseDiscovery)
      .catch((error: unknown) => {
        this.discovery = null;
        throw error;
      });
    return this.discovery;
  }
}

function formHeaders(): HttpHeaders {
  return new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
}

/** Keycloak answers 400 `invalid_grant` for an expired, revoked or reused refresh token. */
export function isSessionGone(error: unknown): boolean {
  if (!(error instanceof HttpErrorResponse)) {
    return false;
  }
  if (error.status === 400 || error.status === 401) {
    const body: unknown = error.error;
    const code = isRecord(body) ? body['error'] : null;
    return code === 'invalid_grant' || code === 'unauthorized_client' || error.status === 401;
  }
  return false;
}

function parseDiscovery(raw: unknown): Discovery {
  if (!isRecord(raw) || typeof raw['token_endpoint'] !== 'string') {
    throw new Error('Invalid OpenID discovery document.');
  }
  const revocation = raw['revocation_endpoint'];
  return {
    tokenEndpoint: raw['token_endpoint'],
    revocationEndpoint: typeof revocation === 'string' ? revocation : null,
  };
}

/** Keycloak may rotate the refresh token; keep the old one when it doesn't send a new one. */
export function toTokenSet(raw: unknown, previousRefreshToken: string): TokenSet | null {
  if (!isRecord(raw) || typeof raw['access_token'] !== 'string') {
    return null;
  }
  const accessToken = raw['access_token'];
  const refreshToken =
    typeof raw['refresh_token'] === 'string' ? raw['refresh_token'] : previousRefreshToken;
  return { accessToken, refreshToken, accessTokenExpiresAt: accessTokenExpiry(accessToken) };
}

/** Epoch ms from the token's `exp`; 0 (already expired) when it can't be read. */
export function accessTokenExpiry(accessToken: string): number {
  const exp = decodeJwtPayload(accessToken)?.['exp'];
  return typeof exp === 'number' ? exp * 1000 : 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
