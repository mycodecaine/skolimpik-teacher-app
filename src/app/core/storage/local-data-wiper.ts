import { Injectable, inject } from '@angular/core';
import { PreferenceKeys } from './storage-keys';
import { PreferencesService } from '../native/preferences.service';
import { SecureStorageService } from '../native/secure-storage.service';

export type Wiper = () => Promise<void>;

/**
 * Removes all school, student and session data from the phone (docs/guides/offline-sync.md):
 * on sign-out and when a different user or school signs in. Stores that keep local data
 * (SQLite in TA-5) register their own wiper.
 */
@Injectable({ providedIn: 'root' })
export class LocalDataWiper {
  private readonly secureStorage = inject(SecureStorageService);
  private readonly preferences = inject(PreferencesService);
  private readonly wipers = new Map<string, Wiper>();

  register(name: string, wiper: Wiper): void {
    this.wipers.set(name, wiper);
  }

  /** Runs every wiper; one failing doesn't stop the others. Keeps the install marker. */
  async wipeAll(): Promise<void> {
    const results = await Promise.allSettled([
      ...[...this.wipers.values()].map((wipe) => wipe()),
      this.secureStorage.clear(),
      this.clearPreferencesKeepingInstallMarker(),
    ]);
    const failed = results.filter((result) => result.status === 'rejected').length;
    if (failed > 0) {
      console.error(`[storage] ${failed} local data wiper(s) failed.`);
    }
  }

  private async clearPreferencesKeepingInstallMarker(): Promise<void> {
    await this.preferences.clear();
    await this.preferences.set(PreferenceKeys.installed, '1');
  }
}
