# ADR 0004: Secure storage plugin for tokens

- Status: Proposed (plugin version to confirm at install time)
- Date: 2026-12-07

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
