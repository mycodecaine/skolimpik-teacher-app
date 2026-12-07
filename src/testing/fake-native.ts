import { type Provider } from '@angular/core';
import { Subject } from 'rxjs';
import { AppLifecycleService } from '@core/native/app-lifecycle.service';
import { BrowserService } from '@core/native/browser.service';
import { PlatformService } from '@core/native/platform.service';
import { PreferencesService } from '@core/native/preferences.service';
import { SecureStorageService } from '@core/native/secure-storage.service';

/** In-memory stand-in for Keychain/Keystore. */
export class FakeSecureStorage {
  readonly data = new Map<string, string>();

  get = vi.fn(async (key: string) => this.data.get(key) ?? null);
  set = vi.fn(async (key: string, value: string) => {
    this.data.set(key, value);
  });
  remove = vi.fn(async (key: string) => {
    this.data.delete(key);
  });
  clear = vi.fn(async () => {
    this.data.clear();
  });
}

export class FakePreferences {
  readonly data = new Map<string, string>();

  get = vi.fn(async (key: string) => this.data.get(key) ?? null);
  set = vi.fn(async (key: string, value: string) => {
    this.data.set(key, value);
  });
  remove = vi.fn(async (key: string) => {
    this.data.delete(key);
  });
  clear = vi.fn(async () => {
    this.data.clear();
  });
}

export class FakeBrowser {
  readonly finished = new Subject<void>();
  readonly finished$ = this.finished.asObservable();
  open = vi.fn(async (_url: string) => undefined);
  close = vi.fn(async () => undefined);
}

export class FakeAppLifecycle {
  readonly urlOpen = new Subject<string>();
  readonly resume = new Subject<void>();
  readonly pause = new Subject<void>();
  readonly urlOpen$ = this.urlOpen.asObservable();
  readonly resume$ = this.resume.asObservable();
  readonly pause$ = this.pause.asObservable();
  launchUrl = vi.fn(async (): Promise<string | null> => null);
}

export interface FakeNative {
  readonly secureStorage: FakeSecureStorage;
  readonly preferences: FakePreferences;
  readonly browser: FakeBrowser;
  readonly lifecycle: FakeAppLifecycle;
  readonly providers: Provider[];
}

/** Fakes for every core/native wrapper. Tests never call real Capacitor plugins. */
export function provideFakeNative(options: { isNative?: boolean } = {}): FakeNative {
  const secureStorage = new FakeSecureStorage();
  const preferences = new FakePreferences();
  const browser = new FakeBrowser();
  const lifecycle = new FakeAppLifecycle();
  return {
    secureStorage,
    preferences,
    browser,
    lifecycle,
    providers: [
      { provide: PlatformService, useValue: { isNative: options.isNative ?? true } },
      { provide: SecureStorageService, useValue: secureStorage },
      { provide: PreferencesService, useValue: preferences },
      { provide: BrowserService, useValue: browser },
      { provide: AppLifecycleService, useValue: lifecycle },
    ],
  };
}
