# Authentication, Roles & Tenancy

Read before touching `core/auth`, `core/http` interceptors, guards, or sign-out. Rationale: `docs/adr/0002-auth-system-browser.md`, `docs/adr/0004-secure-storage-plugin.md`.

- **Keycloak owns identity.** No login, sign-up, password or reset screens in this app. The sign-in screen shows one button that opens Keycloak.
- **Login runs in the system browser**, never inside the app's WebView: `@capacitor/browser` opens SFSafariViewController on iOS and Chrome Custom Tabs on Android. Google sign-in and app-store review both require this.

## Flow

1. `oidcSecurityService.authorize(undefined, { urlHandler: (url) => browser.open(url) })`.
2. Keycloak redirects to the app's redirect URI (custom scheme `<bundle-id>:/callback`, or an Android App Link / iOS Universal Link once those are set up).
3. `App.addListener('appUrlOpen')` receives it → `checkAuth(url)` → close the browser → navigate.
4. Sign-out has no browser round-trip: revoke the refresh token (best effort, works offline), wipe local data (see `offline-sync.md`), and set `prompt=login` for the next sign-in so another teacher on the same phone gets the login form.

## Client & tokens

- Keycloak client: **`sportsday-teacher-app`** (public, PKCE S256, scopes `openid profile email offline_access`). Do not reuse `sportsday-web`. Redirect URIs and web origins are listed in `docs/teacher-app-requirements.md`.
- The refresh token lives only in secure storage (Keychain / Keystore). Access tokens stay in memory. Never put tokens in SQLite, Preferences, `localStorage`, URLs, logs or crash reports.
- `angular-auth-oidc-client` does sign-in only. **Refresh and revoke go through `core/auth/token-client.ts`**, never the library (it deletes the session on a Keycloak 5xx; see ADR 0002 revision). Its storage (`oidc-flow-storage.ts`) persists only the PKCE/state flow keys, loaded in the app initializer before any callback.
- Startup never waits for the network: a stored session opens as `signedInOffline`, then refreshes in the background. Only `invalid_grant` means expired.
- The auth interceptor adds `Authorization: Bearer` only for the configured `apiBaseUrl`. Never for Keycloak, YouTube or any other origin. The SignalR hub is anonymous: no token.

## Roles & access

- Roles come from `realm_access.roles`, parsed in one place (`core/auth/claims.ts`), exposed as `AuthService.roles()`. Use constants (`Roles.Teacher`), never raw strings.
- **Who can use the app:** `teacher` and `school_admin` with a `school_id` claim.
  - No `school_id`, or neither role (for example a new sign-up, or a `super_admin`): show "This app is for school staff. Ask your school admin to invite you, or register your school on the web." with a sign-out button. **No onboarding in this app.**
  - Teachers see only their assigned events (`/my-events`). School admins see every event in the programme. The API enforces this; UI filtering is convenience only.
- **Never send `schoolId` in request bodies.** The backend takes it from the token. Route IDs (`sportsDayId`, `eventId`, `heatId`, `entryId`) are fine.

## Session expiry

A 401 after a refresh attempt means the session is gone. **Keep queued results**, send the user to sign in, and resume the queue after sign-in **only if the same `sub` and `school_id` come back**.
