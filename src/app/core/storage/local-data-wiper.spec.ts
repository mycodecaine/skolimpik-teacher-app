import { TestBed } from '@angular/core/testing';
import { provideFakeNative } from '@testing/fake-native';
import { LocalDataWiper } from './local-data-wiper';
import { PreferenceKeys, SecureKeys } from './storage-keys';

describe('LocalDataWiper', () => {
  function setup() {
    const native = provideFakeNative();
    TestBed.configureTestingModule({ providers: native.providers });
    return { wiper: TestBed.inject(LocalDataWiper), native };
  }

  it('should clear secure storage, preferences and registered stores when wiping', async () => {
    const { wiper, native } = setup();
    native.secureStorage.data.set(SecureKeys.refreshToken, 'rt');
    native.preferences.data.set(PreferenceKeys.forceLoginPrompt, '1');
    const sqliteWipe = vi.fn(async () => undefined);
    wiper.register('sqlite', sqliteWipe);

    await wiper.wipeAll();

    expect(native.secureStorage.data.size).toBe(0);
    expect(native.preferences.data.has(PreferenceKeys.forceLoginPrompt)).toBe(false);
    expect(sqliteWipe).toHaveBeenCalled();
  });

  it('should keep the install marker when wiping', async () => {
    const { wiper, native } = setup();
    native.preferences.data.set(PreferenceKeys.installed, '1');

    await wiper.wipeAll();

    expect(native.preferences.data.get(PreferenceKeys.installed)).toBe('1');
  });

  it('should run the other wipers when one fails', async () => {
    const { wiper, native } = setup();
    native.secureStorage.data.set(SecureKeys.refreshToken, 'rt');
    wiper.register('broken', async () => {
      throw new Error('disk');
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await wiper.wipeAll();

    expect(native.secureStorage.data.size).toBe(0);
  });
});
