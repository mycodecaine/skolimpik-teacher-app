# ADR 0002: Sign-in through the system browser

- Status: Proposed
- Date: 2026-12-07

## Context

Keycloak owns identity for SportsDay Cloud (realm `sportsday`), including email/password and "Sign in with Google". The web app uses Authorization Code + PKCE through `angular-auth-oidc-client` with the `sportsday-web` client.

In a mobile app, OAuth login must not run inside the app's own WebView:
- RFC 8252 (OAuth 2.0 for Native Apps) requires an external user agent.
- Google blocks its sign-in inside embedded WebViews.
- App-store reviewers question in-app login pages, and users can't see the real address or use saved passwords.

Teachers should stay signed in for the whole Sports Day (and between Sports Days) without signing in again on the field.

## Decision

1. **Separate Keycloak client `sportsday-teacher-app`.** Public client, Authorization Code + PKCE (S256), scopes `openid profile email offline_access`, with the `sportsday-api` audience mapper. Separate from `sportsday-web`, so redirect URIs, token lifetimes and sessions can be tuned and revoked per app.
2. **Login and logout open in the system browser** with `@capacitor/browser` (SFSafariViewController on iOS, Chrome Custom Tabs on Android). We use `angular-auth-oidc-client`'s `urlHandler` option on `authorize()` and `logoff()` to open the URL.
3. **Return to the app through a custom URL scheme** for v1, in reverse-DNS form based on the bundle ID: `<bundle-id>:/callback` and `<bundle-id>:/logout`. `App.addListener('appUrlOpen')` passes the URL to `checkAuth(url)` and then closes the browser.
4. **Android App Links / iOS Universal Links later**, once we have a stable production domain to host `assetlinks.json` and `apple-app-site-association`. That will get its own ADR.
5. **Tokens:** the refresh token (offline token) is stored in secure storage (ADR 0004), and access and ID tokens are kept in memory only. Because `angular-auth-oidc-client`'s storage API is synchronous, an `AbstractSecurityStorage` implementation keeps an in-memory cache that is loaded from secure storage in an app initializer **before** `checkAuth()` runs, and writes changes through.
6. **Browser dev mode** (`ng serve` on port 3001) uses the normal redirect to `http://localhost:3001` with the same client.
7. **Session expiry:** if the refresh fails (401), keep queued results (ADR 0003), send the user to sign in, and resume the queue only if the same `sub` and `school_id` come back.

Keycloak client settings (added to the `skolimpik-api` realm export):

| Setting | Value |
|---|---|
| Valid redirect URIs | `<bundle-id>:/callback`, `http://localhost:3001/*` |
| Valid post-logout redirect URIs | `<bundle-id>:/logout`, `http://localhost:3001/*` |
| Web origins | `capacitor://localhost`, `https://localhost`, `http://localhost:3001` |
| Offline session idle / max | Cover a full Sports Day plus travel, e.g. 30 days idle (tune with schools) |

## Alternatives considered

- **Login inside the WebView** (same redirect as the web app). Simplest, but breaks Google sign-in, goes against RFC 8252, and risks app-store rejection. Rejected.
- **Resource Owner Password grant** (our own login form). Means handling passwords ourselves, can't support Google or MFA, and is deprecated in OAuth 2.1. Rejected.
- **App Links / Universal Links from day one.** More secure than a custom scheme (another app can't claim the link), but needs a hosted, verified domain and more setup on both platforms. Deferred. PKCE already stops another app from swapping an intercepted code for tokens.
- **A dedicated Capacitor OAuth plugin** (e.g. a community OAuth2 plugin). Another dependency and a second OIDC implementation alongside the one the web app uses. Rejected unless `angular-auth-oidc-client` proves unworkable on a device.
- **Reusing `sportsday-web`.** Mixes web and app redirect URIs and sessions in one client and can't be revoked separately. Rejected.

## Consequences

- Google sign-in, MFA, password reset and the Keycloakify theme all work unchanged, because the pages are still Keycloak's.
- The user sees a browser sheet briefly during sign-in. That's expected on both platforms.
- The bundle ID must be decided before the Keycloak client can be configured.
- The API's `Cors:AllowedOrigins` and the client's web origins must include the WebView origins (`capacitor://localhost` on iOS, `https://localhost` on Android).
- Must test on real devices: login, Google login, logout, app killed during login, and an expired offline session.
