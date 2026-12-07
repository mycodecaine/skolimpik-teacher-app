import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

/**
 * Small, non-sensitive settings (`@capacitor/preferences`; localStorage in a browser).
 * Never store tokens, names, emails or student data here.
 */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  async get(key: string): Promise<string | null> {
    return (await Preferences.get({ key })).value;
  }

  async set(key: string, value: string): Promise<void> {
    await Preferences.set({ key, value });
  }

  async remove(key: string): Promise<void> {
    await Preferences.remove({ key });
  }

  async clear(): Promise<void> {
    await Preferences.clear();
  }
}
