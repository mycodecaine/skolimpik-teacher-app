import { isRole, type Role } from './roles';

/** The access-token claims the frontend uses (see docs/backend-api-contract.md). */
export interface UserClaims {
  readonly sub: string;
  /** Tenant id. `null` right after sign-up, until the school is registered. */
  readonly schoolId: string | null;
  readonly roles: readonly Role[];
  /** Display only. */
  readonly displayName: string;
  /** Display only. Never log it. */
  readonly email: string | null;
}

/**
 * Decodes the payload of a JWT without verifying it. Verification is the backend's job;
 * the frontend only reads claims to shape the UI.
 */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const segment = token.split('.')[1];
  if (!segment) {
    return null;
  }
  try {
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return isRecord(payload) ? payload : null;
  } catch {
    return null;
  }
}

/** Parses claims from a decoded access-token payload. Returns `null` without a `sub`. */
export function parseClaims(payload: unknown): UserClaims | null {
  if (!isRecord(payload)) {
    return null;
  }
  const sub = nonEmptyString(payload['sub']);
  if (!sub) {
    return null;
  }
  const email = nonEmptyString(payload['email']);
  return {
    sub,
    schoolId: nonEmptyString(payload['school_id']),
    roles: parseRealmRoles(payload['realm_access']),
    displayName:
      nonEmptyString(payload['name']) ??
      nonEmptyString(payload['preferred_username']) ??
      email ??
      '',
    email,
  };
}

export function claimsFromAccessToken(token: string | null | undefined): UserClaims | null {
  return token ? parseClaims(decodeJwtPayload(token)) : null;
}

function parseRealmRoles(realmAccess: unknown): readonly Role[] {
  if (!isRecord(realmAccess) || !Array.isArray(realmAccess['roles'])) {
    return [];
  }
  return [...new Set(realmAccess['roles'].filter(isRole))];
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
