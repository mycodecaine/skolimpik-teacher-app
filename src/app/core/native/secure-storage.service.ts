import { Injectable, inject } from '@angular/core';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { PlatformService } from './platform.service';

/**
 * Keychain (iOS) / Keystore (Android) via `capacitor-secure-storage-plugin` (ADR 0004).
 * In a browser it is an in-memory map: tokens never go to localStorage or sessionStorage.
 */
@Injectable({ providedIn: 'root' })
export class SecureStorageService {
  private readonly native = inject(PlatformService).isNative;
  private readonly memory = new Map<string, string>();

  async get(key: string): Promise<string | null> {
    if (!this.native) {
      return this.memory.get(key) ?? null;
    }
    try {
      return (await SecureStoragePlugin.get({ key })).value;
    } catch {
      // The plugin rejects for a missing key and for values it can no longer decrypt.
      return null;
    }
  }

  async set(key: string, value: string): Promise<void> {
    if (!this.native) {
      this.memory.set(key, value);
      return;
    }
    await SecureStoragePlugin.set({ key, value });
  }

  async remove(key: string): Promise<void> {
    if (!this.native) {
      this.memory.delete(key);
      return;
    }
    try {
      await SecureStoragePlugin.remove({ key });
    } catch {
      // Missing key: already removed.
    }
  }

  async clear(): Promise<void> {
    if (!this.native) {
      this.memory.clear();
      return;
    }
    await SecureStoragePlugin.clear();
  }
}
