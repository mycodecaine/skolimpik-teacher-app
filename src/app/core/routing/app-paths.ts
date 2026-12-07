/** Route path segments. Never write these as string literals elsewhere. */
export const AppPaths = {
  signIn: 'sign-in',
  /** Browser dev mode only: Keycloak redirects here. On a phone the callback is a deep link. */
  callback: 'callback',
  notAvailable: 'not-available',
  myEvents: 'my-events',
  settings: 'settings',
} as const;
