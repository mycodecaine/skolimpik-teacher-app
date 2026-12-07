/** Secure storage (Keychain / Keystore). Tokens and identity only. */
export const SecureKeys = {
  /** Keycloak refresh (offline) token. */
  refreshToken: 'auth.refresh_token',
  /** The signed-in user's identity, so the app works offline at launch. */
  identity: 'auth.identity',
  /** The OIDC library's sign-in state (PKCE verifier, state). Tokens are never written here. */
  oidcFlow: 'auth.oidc_flow',
} as const;

/** Preferences: small, non-sensitive flags only. Never personal data or tokens. */
export const PreferenceKeys = {
  /** Set on first launch; missing means a fresh install (the iOS Keychain survives uninstall). */
  installed: 'app.installed',
  /** Ask Keycloak for the login form on the next sign-in (set by sign-out). */
  forceLoginPrompt: 'auth.force_login_prompt',
} as const;
