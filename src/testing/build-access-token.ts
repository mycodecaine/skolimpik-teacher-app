/** Builds an unsigned JWT for tests. Claims default to a School Admin with a school. */
export function buildAccessToken(claims: Record<string, unknown> = {}): string {
  const payload = {
    sub: 'user-1',
    school_id: 'school-1',
    realm_access: { roles: ['school_admin'] },
    name: 'Teacher A',
    email: 'teacher@example.com',
    ...claims,
  };
  return [base64Url({ alg: 'none', typ: 'JWT' }), base64Url(payload), 'signature'].join('.');
}

function base64Url(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
