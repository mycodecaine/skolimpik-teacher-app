/**
 * Accepts only same-app absolute paths (`/dashboard`), never `//evil.example` or full URLs,
 * so a stored return URL cannot become an open redirect.
 */
export function isSafeReturnUrl(url: string | null | undefined): url is string {
  return (
    typeof url === 'string' && url.startsWith('/') && !url.startsWith('//') && !url.includes('\\')
  );
}

/** True when the URL carries an OIDC authorization response (`?code=…&state=…` or `?error=…`). */
export function isAuthCallbackUrl(href: string): boolean {
  try {
    const params = new URL(href).searchParams;
    return params.has('state') && (params.has('code') || params.has('error'));
  } catch {
    return false;
  }
}
