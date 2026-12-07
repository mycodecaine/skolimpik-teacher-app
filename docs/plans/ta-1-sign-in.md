# Plan: TA-1 Sign-in & session

- Status: Implemented 2026-12-08 (device checks pending). Section 6 changed after the spike: see ADR 0002 revision
- Date: 2026-12-08
- Covers: TA-1.1 to TA-1.5, the sign-out part of TA-9.1/TA-9.4
- Related: `docs/guides/auth.md`, ADR 0002 (system browser), ADR 0004 (secure storage), ADR 0003 (wipe rules)

## 1. Requirement

| TA | Delivered here |
|---|---|
| TA-1.1 | Sign in through Keycloak in the system browser, back to the app via `my.codecaine.sportsday.teacher:/callback` |
| TA-1.2 | Stay signed in across launches: refresh (offline) token in Keychain/Keystore. **Also when the phone has no signal at launch** (see 5) |
| TA-1.3 | "This app is for school staff" screen + sign out for users without `school_id` or without `teacher`/`school_admin` |
| TA-1.4 | Sign out, with the pending-uploads warning (count stays 0 until the outbox lands in TA-5), wiping local data |
| TA-1.5 | Nothing to build: no reset/registration screens. The welcome screen says "Forgot your password? Use Sign in, then 'Forgot password'." |
| TA-9.1/9.4 | A minimal Settings page (name, email, school id, role, sign out). Pending uploads, version and diagnostics come with TA-9 |

**Open questions** (my recommendation in bold; please confirm):

1. **Sign-out without a browser round-trip.** Revoke the refresh token by API call and wipe locally, then force `prompt=login` on the next sign-in so a different teacher on the same phone gets the login form. The alternative opens the browser to Keycloak's end-session page on every sign-out: one more screen, and it fails offline.
2. **Offline session length.** Keycloak client offline session: **30 days idle, 90 days max**. Teachers who use the app once a year sign in again; that's fine.
3. **Android backups off** (`android:allowBackup="false"`). Restored secure-storage values can't be decrypted anyway, and it keeps student data out of Google Drive backups.

## 2. Backend dependency (`skolimpik-api`, small, do first)

No new endpoints. Keycloak and CORS config only:

| Change | File |
|---|---|
| New client `sportsday-teacher-app`: public, standard flow only (`directAccessGrantsEnabled: false`), PKCE S256, redirect URIs `my.codecaine.sportsday.teacher:/callback` + `http://localhost:3001/*`, post-logout `my.codecaine.sportsday.teacher:/logout` + `http://localhost:3001/*`, web origins `capacitor://localhost`, `https://localhost`, `http://localhost:3001`; copy the `sportsday-api-audience` and `school_id` mappers from `sportsday-web`; `offline_access` as an optional scope; client offline session idle/max per question 2 | `deploy/keycloak/sportsday-realm.json` |
| Add `capacitor://localhost`, `https://localhost`, `http://localhost:3001` to `Cors:AllowedOrigins` | `src/SportsDay.Api/appsettings.Development.json` (staging/prod with their deploys) |
| Check the seeded users get the `offline_access` realm role (Keycloak's default roles normally include it) | Keycloak admin console |

Realm imports only apply to a fresh Keycloak container. Existing dev setups must re-import or add the client by hand.

## 3. Routes & access

| Path (constant in `AppPaths`) | Guard | Screen |
|---|---|---|
| `sign-in` | `signedOutGuard` (signed-in users go home) | Welcome + "Sign in" button |
| `callback` | none | Browser dev mode only: handles the `?code=` redirect, then navigates |
| `not-available` | `authGuard` | TA-1.3 explanation + sign out |
| `''` (shell) | `authGuard` + `staffGuard` | Placeholder home ("My events" arrives in TA-2) and `settings` |

- `authGuard`: allows when a session exists **online or offline** (5). Otherwise → `sign-in`.
- `staffGuard`: needs `school_id` and `teacher` or `school_admin`. Otherwise → `not-available`.
- `super_admin` without a school is "not available" (AGENTS.md).

## 4. State & files

All under `src/app/core/auth/` unless noted. Copy from `skolimpik-fe` where marked (keep in step):

| File | What |
|---|---|
| `roles.ts`, `claims.ts` (+ specs) | **Copy.** `Roles`, `parseClaims`, `claimsFromAccessToken` |
| `oidc.config.ts` | Adapted from web: `redirectUrl` = custom-scheme callback on native, `${origin}/callback` in the browser; `postLogoutRedirectUri` likewise; `useRefreshToken`, `silentRenew` (refresh-token based, no iframe), `secureRoutes: []` |
| `secure-oidc-storage.ts` | `AbstractSecurityStorage`: synchronous in-memory map, write-through to `SecureStorageService`, **filtered** (6) |
| `auth-session.ts` | `IdentitySnapshot { sub, schoolId, roles, displayName, email }` persisted in secure storage so guards work offline |
| `auth.service.ts` | Signals: `status` (`unknown` / `signedOut` / `signedIn` / `signedInOffline` / `expired`), `claims`, `isStaff`. Methods: `init()`, `signIn()`, `signOut()`, `handleCallback(url)`, `refreshIfNeeded()` |
| `auth.guards.ts` | `authGuard`, `staffGuard`, `signedOutGuard` |
| `provide-auth.ts` | `provideAuth(...)` + `provideAppInitializer(() => inject(AuthService).init())` |
| `core/http/auth.interceptor.ts` | **Copy** from web: Bearer only for `apiBaseUrl` origin |
| `core/native/browser.service.ts` | `open(url)`, `close()`, `finished$` (user closed the sheet). Web fallback: `location.assign(url)` |
| `core/native/app-lifecycle.service.ts` | `urlOpen$`, `resume$`, `pause$`, `isNative`. Web fallback: never emits |
| `core/storage/secure-storage.service.ts` | `get/set/remove/clear` over the plugin. Web fallback: in-memory map |
| `core/storage/preferences.service.ts` | Non-sensitive flags only (install marker, "force login prompt") |
| `core/storage/local-data-wiper.ts` | `wipeAll()`: runs every registered wiper (secure storage, preferences now; SQLite registers itself in TA-5) |
| `core/storage/storage-keys.ts` | All key names as constants |
| `features/sign-in/` | Welcome page (button, "Opening sign-in…" state, error state), callback page, not-available page |
| `features/settings/` | Minimal page: account details + sign out with confirmation dialog |
| `core/layout/` | Shell with top app bar + bottom nav placeholder |

## 5. Startup and the offline case (most important design point)

A teacher may open the app on the field with no signal. If startup tries to refresh tokens, the attempt fails, and the app treats that as "signed out", the teacher is locked out of their cached heats and queued results. So `AuthService.init()` (app initializer, before the first route) does this:

1. **Fresh-install check:** if the `installed` marker is missing in Preferences, clear secure storage first (the iOS Keychain survives an uninstall), then set the marker.
2. Load secure storage into the OIDC storage cache and read the `IdentitySnapshot`.
3. **Browser dev mode with `?code=` in the URL:** let the callback route handle it.
4. **No stored refresh token:** `signedOut`.
5. **Refresh token + snapshot:** set `signedInOffline` from the snapshot **immediately** (guards pass, no network wait, fast cold start). Then try `checkAuthIncludingServer()` (refresh grant) in the background:
   - success → `signedIn`, update the snapshot from the new access token;
   - **network error / timeout / 5xx** → stay `signedInOffline`, retry on network-back and resume;
   - **`invalid_grant`** (session expired or revoked) → `expired`: keep the identity snapshot and queued results, show "Your session has expired. Sign in again to send your results." and route to `sign-in`. This follows the 401 rule in `docs/guides/auth.md`.
6. API calls in `signedInOffline`: the outbox (TA-5) treats a missing access token like a network error and holds the item.

## 6. Tokens & storage

- Secure storage holds **only**: the refresh token and what the library needs to refresh (well-known endpoints, auth state control), plus the `IdentitySnapshot`.
- `SecureOidcStorage` **strips `access_token` and `id_token`** from `authnResult` before writing through. They stay in memory. On cold start the library sees no valid access token and refreshes. **Spike this first (step 1)**: if the library refuses to refresh without a stored id_token, persist the id_token too (it's a signed identity assertion, not an API credential) and update ADR 0002. Never persist the access token.
- PKCE `code_verifier` and `state` are written through during sign-in. If the OS kills the app while the browser is open, the callback can still complete. They're cleared after the exchange.
- `IdentitySnapshot` holds the teacher's own name and email (shown in Settings). No student data in auth storage.

## 7. Sign-in flow (native)

1. Welcome → "Sign in" → `authorize(undefined, { urlHandler: url => browser.open(url), customParams: forceLogin ? { prompt: 'login' } : {} })`. Button shows "Opening sign-in…"
2. `App.urlOpen` with `my.codecaine.sportsday.teacher:/callback?...` → `checkAuth(url)` → `browser.close()` (iOS; Android Custom Tabs close by themselves when the app comes forward).
3. `browser.finished$` without a callback (user closed the sheet) → back to idle, no error.
4. On success:
   - read claims;
   - **if a previous `IdentitySnapshot` exists with a different `sub` or `school_id` → `wipeAll()` first** (ADR 0003);
   - same user returning after `expired` → keep the queue and resume it;
   - save the snapshot; navigate to the stored return URL (whitelisted to internal paths) or home; `staffGuard` sends non-staff to `not-available`.
5. Callback error (`error=access_denied`, state mismatch) → welcome page error state with "Try again". Never show raw error text; log the `error` code only.

## 8. Sign-out

1. If `pendingUploads() > 0` (signal from a `PENDING_UPLOADS` token, 0 until TA-5): confirm "N results haven't been sent yet. Sign out anyway?" (`i18n`, plural-aware).
2. Best effort, 5 s timeout: revoke the refresh token at Keycloak (`logoffAndRevokeTokens` without a browser `urlHandler`, or `revokeRefreshToken` + `logoffLocal`).
3. **Always** (also offline): `logoffLocal()`, `wipeAll()`, set the `forceLoginPrompt` preference, navigate to `sign-in`.

## 9. Native config

| Platform | Change |
|---|---|
| Android `AndroidManifest.xml` | Intent filter on `MainActivity` for scheme `my.codecaine.sportsday.teacher` (`VIEW`, `DEFAULT`, `BROWSABLE`); `launchMode="singleTask"` is already set. `android:allowBackup="false"` (question 3). Release: no cleartext |
| iOS `Info.plist` | `CFBundleURLTypes` with scheme `my.codecaine.sportsday.teacher` |
| `capacitor.config.ts` | No change |

The custom scheme is the reverse-DNS bundle ID, so other apps are unlikely to claim it, and PKCE protects the code anyway (ADR 0002).

## 10. Errors & UX states

| State | UI |
|---|---|
| Opening browser | Button busy + "Opening sign-in…" |
| User cancelled | Back to idle, no message |
| Callback error | "Sign-in didn't finish. Try again." + button |
| No network at sign-in | "You're offline. Connect to sign in." (browser can't load Keycloak) |
| Signed in, offline at launch | Normal app + global "Offline" indicator (indicator component arrives with TA-5; text badge now) |
| Session expired | Banner on welcome: "Your session has expired. Sign in again to send your results." |
| Not staff | TA-1.3 screen with sign out |

All text in templates with `i18n`; 48 dp buttons at the bottom; works at 360 px and 200% text.

## 11. Security & privacy checks

- No token in logs, URLs (after the callback is consumed, the URL is replaced), Preferences, SQLite or WebView storage.
- Bearer only to `apiBaseUrl` (copied interceptor + spec).
- Library `logLevel` `None` in production, `Warn` in dev (warnings can contain URLs with codes; dev only).
- Email and name are never logged; the diagnostics export (TA-9) uses `sub` only.
- Return URL validated as an internal path (copy `return-url.ts` from web).

## 12. Tests

**Unit (Vitest):**
- claims: copied specs.
- `SecureOidcStorage`: strips access/id tokens; write-through; loads the cache before `checkAuth`.
- `AuthService.init`: each startup branch in 5, including offline at launch (stays signed in) and `invalid_grant` (expired, snapshot kept). Fresh-install marker clears secure storage.
- Sign-in: different `sub`/`school_id` wipes; same user keeps data; cancel; callback error.
- Sign-out: confirm when pending > 0; wipes even when revoke fails or the phone is offline; sets `forceLoginPrompt`.
- Guards: signed out, `signedInOffline`, no `school_id`, `super_admin`, teacher, school admin.
- Auth interceptor: copied spec.

**Component:** welcome states, not-available page, settings sign-out dialog.

**E2E (browser dev mode):** welcome → Keycloak → back, signed in (needs the backend stack; skips itself without credentials, like the web app). Not-available screen with a seeded user without a school.

**Manual device checks:** login with email and with Google on iPhone and Android; app killed while the browser is open; airplane mode at launch (still signed in); revoke the session in the Keycloak admin console (shows "expired" on next launch online); sign out then sign in as another teacher (login form shown, data wiped); reinstall on iOS (no old session).

## 13. Implementation order

1. **Backend config** (section 2) in `skolimpik-api`.
2. **Install packages** (needs approval): `angular-auth-oidc-client@22.0.2`, `@capacitor/app@9.0.2`, `@capacitor/browser@9.0.2`, `@capacitor/preferences@9.0.2`, `capacitor-secure-storage-plugin@0.15.0`.
3. **Spike:** `SecureOidcStorage` stripping + refresh on cold start in browser dev mode (6). Adjust and update ADR 0002 if needed.
4. Native wrappers + storage services + `LocalDataWiper` + fakes in `src/testing/`.
5. Copy roles/claims/interceptor/return-url; `oidc.config.ts`; `AuthService` + startup (5); guards.
6. Sign-in feature pages; not-available page; shell + minimal settings.
7. Native config (section 9); `npx cap sync`; Android emulator test.
8. Tests; lint; build. iOS device check on a Mac.

Each step builds and passes tests on its own.

## 14. Risks & trade-offs

| Risk | Mitigation |
|---|---|
| `angular-auth-oidc-client` assumes browser redirects | `urlHandler` + `checkAuth(url)` are supported; the step 3 spike confirms refresh works without a stored id_token |
| Telling `invalid_grant` apart from network errors in the library's refresh error | Inspect the error in the spike; if the library hides it, call the token endpoint for the refresh ourselves (small, well-defined) |
| Community secure-storage plugin | ADR 0004 fallback choice (`@aparajita/...` still requires Capacitor 8). Pinned version, wrapped in one service, can be swapped |
| iOS Keychain survives uninstall | Fresh-install marker in Preferences clears it (5.1) |
| Custom scheme can be claimed by another app | PKCE; App/Universal Links later (ADR 0002) |
| SSO cookie in the system browser signs the next teacher in silently | `prompt=login` after sign-out (question 1) |

**Simpler alternative considered:** treat "no network at launch" as signed out and only use cached data after an online sign-in. Rejected: it breaks the core promise on the field.

## Later (not in TA-1)

App Links / Universal Links, biometric unlock, the full Settings page (TA-9), the pending-uploads list (TA-5/TA-9).
