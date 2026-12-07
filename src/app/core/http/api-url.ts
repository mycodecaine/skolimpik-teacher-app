/** API route prefixes the frontend needs to recognise. */
export const ApiPaths = {
  /** Anonymous, rate-limited public live endpoints. Never send a token. */
  publicPrefix: '/api/v1/public/',
} as const;

/**
 * True only when `requestUrl` is under `apiBaseUrl`: same scheme, host and port, and
 * inside its base path. Lookalike hosts (`api.example.com.evil.test`) and relative
 * URLs (served from the app origin) never match.
 */
export function isApiUrl(requestUrl: string, apiBaseUrl: string): boolean {
  let target: URL;
  let base: URL;
  try {
    target = new URL(requestUrl);
    base = new URL(apiBaseUrl);
  } catch {
    return false;
  }
  if (target.origin !== base.origin) {
    return false;
  }
  const basePath = base.pathname.replace(/\/+$/, '');
  return (
    basePath === '' || target.pathname === basePath || target.pathname.startsWith(`${basePath}/`)
  );
}

export function isPublicApiUrl(requestUrl: string, apiBaseUrl: string): boolean {
  if (!isApiUrl(requestUrl, apiBaseUrl)) {
    return false;
  }
  const basePath = new URL(apiBaseUrl).pathname.replace(/\/+$/, '');
  return new URL(requestUrl).pathname.startsWith(`${basePath}${ApiPaths.publicPrefix}`);
}
