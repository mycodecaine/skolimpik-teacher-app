import { type AppConfig } from './app-config.model';

export const APP_CONFIG_PATH = 'app-config.json';

export class AppConfigError extends Error {
  override readonly name = 'AppConfigError';
}

/** Fetches and validates the runtime config. Runs before Angular bootstraps. */
export async function loadAppConfig(
  baseUri: string,
  fetchFn: typeof fetch = fetch,
): Promise<AppConfig> {
  const response = await fetchFn(new URL(APP_CONFIG_PATH, baseUri), { cache: 'no-store' });
  if (!response.ok) {
    throw new AppConfigError(`Could not load ${APP_CONFIG_PATH} (HTTP ${response.status}).`);
  }
  return parseAppConfig(await response.json());
}

export function parseAppConfig(raw: unknown): AppConfig {
  if (!isRecord(raw) || !isRecord(raw['keycloak'])) {
    throw new AppConfigError(`${APP_CONFIG_PATH} must contain "apiBaseUrl" and "keycloak".`);
  }
  const keycloak = raw['keycloak'];
  const clientId = keycloak['clientId'];
  if (typeof clientId !== 'string' || clientId.trim() === '') {
    throw new AppConfigError('"keycloak.clientId" is required.');
  }
  return {
    apiBaseUrl: requireHttpUrl(raw['apiBaseUrl'], 'apiBaseUrl'),
    keycloak: {
      authority: requireHttpUrl(keycloak['authority'], 'keycloak.authority'),
      clientId: clientId.trim(),
    },
  };
}

function requireHttpUrl(value: unknown, key: string): string {
  if (typeof value === 'string') {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' || url.protocol === 'http:') {
        return url.href.replace(/\/+$/, '');
      }
    } catch {
      // fall through to the error below
    }
  }
  throw new AppConfigError(`"${key}" must be an absolute http(s) URL.`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
