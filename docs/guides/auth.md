# Authentication, Roles & Tenancy

Read before touching `core/auth`, `core/http` interceptors, guards, or sign-out. Rationale: `docs/adr/0002-auth-system-browser.md`, `docs/adr/0004-secure-storage-plugin.md`.

- **Keycloak owns identity.** No login, sign-up, password or reset screens in this app. The sign-in screen shows one button that opens Keycloak.
- **Login runs in the system browser**, never inside the app's WebView: `@capacitor/browser` opens SFSafariViewController on iOS and Chrome Custom Tabs on Android. Google sign-in and app-store review both require this.

## Flow

1. `oidcSecurityService.authorize(undefined, { urlHandler: (url) => browser.open(url) })`.
2. Keycloak redirects to the app's redirect URI (custom scheme `<bundle-id>:/callback`, or an Android App Link / iOS Universal Link once those are set up).
3. `App.addListener('appUrlOpen')` receives it → `checkAuth(url)` → close the browser → navigate.
4. Logout works the same way through `logoff` with a `urlHandler`, and then wipes local data (see `offline-sync.md`).

## Client & tokens

- Keycloak client: **`sportsday-teacher-app`** (public, PKCE S256, scopes `openid profile email offline_access`). Do not reuse `sportsday-web`. Redirect URIs and web origins are listed in `docs/teacher-app-requirements.md`.
- The refresh token lives only in secure storage (Keychain / Keystore). Access tokens stay in memory. `angular-auth-oidc-client` storage is synchronous, so implement `AbstractSecurityStorage` with an in-memory cache that is loaded from secure storage **before** `checkAuth` runs at startup (APP_INITIALIZER). Never put tokens in SQLite, Preferences, `localStorage`, URLs, logs or crash reports.
- The auth interceptor adds `Authorization: Bearer` only for the configured `apiBaseUrl`. Never for Keycloak, YouTube or any other origin. The SignalR hub is anonymous: no token.

## Roles & access

- Roles come from `realm_access.roles`, parsed in one place (`core/auth/claims.ts`), exposed as `AuthService.roles()`. Use constants (`Roles.Teacher`), never raw strings.
- **Who can use the app:** `teacher` and `school_admin` with a `school_id` claim.
  - No `school_id`, or neither role (for example a new sign-up, or a `super_admin`): show "This app is for school staff. Ask your school admin to invite you, or register your school on the web." with a sign-out button. **No onboarding in this app.**
  - Teachers see only their assigned events (`/my-events`). School admins see every event in the programme. The API enforces this; UI filtering is convenience only.
- **Never send `schoolId` in request bodies.** The backend takes it from the token. Route IDs (`sportsDayId`, `eventId`, `heatId`, `entryId`) are fine.

## Session expiry

A 401 after a refresh attempt means the session is gone. **Keep queued results**, send the user to sign in, and resume the queue after sign-in **only if the same `sub` and `school_id` come back**.
