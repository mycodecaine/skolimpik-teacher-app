/**
 * App configuration loaded from the bundled `app-config.json` before bootstrap.
 * The file is chosen per environment at build time (see config/README.md).
 */
export interface AppConfig {
  /** Absolute API origin (and optional base path), without a trailing slash. */
  readonly apiBaseUrl: string;
  readonly keycloak: {
    readonly authority: string;
    readonly clientId: string;
  };
}
