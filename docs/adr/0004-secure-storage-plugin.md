# ADR 0004: Secure storage plugin for tokens

- Status: Proposed (revised 2026-12-08: switched to the fallback plugin, see "Revision")
- Date: 2026-12-07

## Revision (2026-12-08)

The install-time check failed for `@aparajita/capacitor-secure-storage`: its latest release (8.0.1, Sep 2026) depends on `@capacitor/core` ^8, and this app is on Capacitor 9. As this ADR says, we use the fallback **`capacitor-secure-storage-plugin@0.15.0`** instead (MIT, released 2026-12-01, peer `@capacitor/core >=9`). What its docs state:

- iOS: Keychain generic passwords (service `cap_sec`), not synced to iCloud, readable only after first unlock. **Keychain items survive an uninstall**, so the app clears secure storage on the first launch after install (install marker in Preferences; see `docs/plans/ta-1-sign-in.md` section 5).
- Android: encrypted with an AndroidKeyStore key, ciphertext in the `cap_sec.xml` SharedPreferences. Auto Backup would copy the ciphertext but not the key, so restored values can't be decrypted. We set `android:allowBackup="false"`.

The sections below still describe the original choice and are kept for history.

## Context

ADR 0002 keeps the Keycloak refresh (offline) token across app launches. It must be stored in iOS Keychain / Android Keystore-backed storage, never in SQLite, Preferences, WebView storage or files. Capacitor has no official secure-storage plugin. The options are community plugins or a paid enterprise product.

## Decision

Use **`@aparajita/capacitor-secure-storage`**:
- iOS: Keychain, with accessibility set to "after first unlock, this device only", so the token is available when the app resumes in the background but isn't included in backups or moved to other devices.
- Android: values encrypted with a key held in the Android Keystore.
- Small key-value API, wrapped in `core/storage/secure-storage.service.ts` with an in-memory web fallback.

Only these keys are stored: the OIDC library's refresh token and the session data it needs to restore a session. Key names are constants. Everything is cleared on sign-out (ADR 0003, wipe rules).

Before accepting this ADR, confirm:
- the plugin's latest release supports the installed Capacitor major
- it's actively maintained (recent releases, issues answered)
- its licence is compatible (MIT expected)

If any check fails, use the alternative below and update this ADR.

## Alternatives considered

- **`capacitor-secure-storage-plugin`** (another community plugin). Similar features. Kept as the fallback if the chosen plugin lags behind Capacitor releases.
- **Ionic Identity Vault.** Biometric unlock and enterprise support, but paid and more than we need. Rejected.
- **`@capacitor/preferences`.** Not encrypted. Rejected for tokens.
- **No persisted token** (sign in on every launch). Most secure, but teachers on a field with weak signal would have to sign in through the browser repeatedly. Rejected.

## Consequences

- One small community dependency holds the session. Pin its version and check it before every Capacitor upgrade.
- On a new or restored phone, users sign in again (tokens are device-only). That's expected.
- Biometric unlock isn't in v1. If schools ask for it, revisit this ADR.
