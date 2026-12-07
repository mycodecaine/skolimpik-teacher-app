import { Injectable, inject } from '@angular/core';
import { type AbstractSecurityStorage } from 'angular-auth-oidc-client';
import { SecureStorageService } from '@core/native/secure-storage.service';
import { SecureKeys } from '@core/storage/storage-keys';

/**
 * Only these library entries survive an app restart: what's needed to finish a sign-in if the
 * OS kills the app while the browser is open. Tokens and user data are never persisted here.
 */
const PERSISTED_FLOW_KEYS: readonly string[] = [
  'codeVerifier',
  'authStateControl',
  'storageCodeFlowInProgress',
  'storageCustomParamsAuthRequest',
  'authWellKnownEndPoints',
];

/**
 * Storage for `angular-auth-oidc-client`. Its storage API is synchronous, so it works on an
 * in-memory map that `load()` fills from secure storage before any sign-in callback runs
 * (app initializer). Writes go through to secure storage, filtered to the sign-in flow keys.
 */
@Injectable({ providedIn: 'root' })
export class OidcFlowStorage implements AbstractSecurityStorage {
  private readonly secureStorage = inject(SecureStorageService);
  private readonly memory = new Map<string, string>();

  async load(): Promise<void> {
    const raw = await this.secureStorage.get(SecureKeys.oidcFlow);
    if (!raw) {
      return;
    }
    try {
      const entries: unknown = JSON.parse(raw);
      if (isRecord(entries)) {
        for (const [key, value] of Object.entries(entries)) {
          if (typeof value === 'string') {
            this.memory.set(key, value);
          }
        }
      }
    } catch {
      await this.secureStorage.remove(SecureKeys.oidcFlow);
    }
  }

  read(key: string): string | null {
    return this.memory.get(key) ?? null;
  }

  write(key: string, value: string): void {
    this.memory.set(key, value);
    this.persist();
  }

  remove(key: string): void {
    this.memory.delete(key);
    this.persist();
  }

  clear(): void {
    this.memory.clear();
    this.persist();
  }

  private persist(): void {
    const persisted: Record<string, string> = {};
    for (const [key, value] of this.memory) {
      const filtered = filterFlowEntries(value);
      if (filtered) {
        persisted[key] = filtered;
      }
    }
    const write =
      Object.keys(persisted).length === 0
        ? this.secureStorage.remove(SecureKeys.oidcFlow)
        : this.secureStorage.set(SecureKeys.oidcFlow, JSON.stringify(persisted));
    write.catch(() => console.error('[auth] Could not save the sign-in state.'));
  }
}

/** Keeps only the sign-in flow keys of one library config blob (JSON). */
export function filterFlowEntries(blob: string): string | null {
  try {
    const parsed: unknown = JSON.parse(blob);
    if (!isRecord(parsed)) {
      return null;
    }
    const kept = Object.fromEntries(
      Object.entries(parsed).filter(([key]) => PERSISTED_FLOW_KEYS.includes(key)),
    );
    return Object.keys(kept).length > 0 ? JSON.stringify(kept) : null;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
