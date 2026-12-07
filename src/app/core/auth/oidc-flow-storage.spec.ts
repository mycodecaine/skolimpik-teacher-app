import { TestBed } from '@angular/core/testing';
import { SecureKeys } from '@core/storage/storage-keys';
import { provideFakeNative } from '@testing/fake-native';
import { OidcFlowStorage, filterFlowEntries } from './oidc-flow-storage';

const libraryBlob = JSON.stringify({
  codeVerifier: 'verifier',
  authStateControl: 'state',
  authWellKnownEndPoints: { tokenEndpoint: 'http://kc/token' },
  authnResult: { access_token: 'AT', refresh_token: 'RT', id_token: 'IT' },
  authzData: 'AT',
  userData: { email: 'teacher@example.com' },
});

describe('filterFlowEntries', () => {
  it('should keep only sign-in flow keys when given a library blob', () => {
    const kept = JSON.parse(filterFlowEntries(libraryBlob) ?? '{}') as Record<string, unknown>;

    expect(Object.keys(kept).sort()).toEqual([
      'authStateControl',
      'authWellKnownEndPoints',
      'codeVerifier',
    ]);
  });

  it('should return null when nothing is left to keep', () => {
    expect(filterFlowEntries(JSON.stringify({ authzData: 'AT' }))).toBeNull();
    expect(filterFlowEntries('not json')).toBeNull();
  });
});

describe('OidcFlowStorage', () => {
  function setup() {
    const native = provideFakeNative();
    TestBed.configureTestingModule({ providers: native.providers });
    return { storage: TestBed.inject(OidcFlowStorage), native };
  }

  it('should never persist tokens or user data when the library writes them', async () => {
    const { storage, native } = setup();

    storage.write('config-0', libraryBlob);
    await vi.waitFor(() => expect(native.secureStorage.set).toHaveBeenCalled());

    const persisted = native.secureStorage.data.get(SecureKeys.oidcFlow) ?? '';
    expect(persisted).toContain('verifier');
    expect(persisted).not.toContain('AT');
    expect(persisted).not.toContain('RT');
    expect(persisted).not.toContain('IT');
    expect(persisted).not.toContain('teacher@example.com');
    // The library itself still sees everything it wrote, in memory.
    expect(storage.read('config-0')).toBe(libraryBlob);
  });

  it('should restore the sign-in flow when loaded after a restart', async () => {
    const { storage, native } = setup();
    native.secureStorage.data.set(
      SecureKeys.oidcFlow,
      JSON.stringify({ 'config-0': JSON.stringify({ codeVerifier: 'verifier' }) }),
    );

    await storage.load();

    expect(storage.read('config-0')).toContain('verifier');
  });

  it('should remove the persisted flow when the library clears its storage', async () => {
    const { storage, native } = setup();
    storage.write('config-0', libraryBlob);

    storage.clear();

    await vi.waitFor(() =>
      expect(native.secureStorage.remove).toHaveBeenCalledWith(SecureKeys.oidcFlow),
    );
  });
});
