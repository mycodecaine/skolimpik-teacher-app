import { isAuthCallbackUrl, isSafeReturnUrl } from './return-url';

describe('isSafeReturnUrl', () => {
  it('should accept in-app paths', () => {
    expect(isSafeReturnUrl('/staff')).toBe(true);
    expect(isSafeReturnUrl('/dashboard?tab=1')).toBe(true);
  });

  it('should reject open-redirect attempts', () => {
    expect(isSafeReturnUrl('//evil.example')).toBe(false);
    expect(isSafeReturnUrl('/\\evil.example')).toBe(false);
    expect(isSafeReturnUrl('https://evil.example')).toBe(false);
    expect(isSafeReturnUrl('')).toBe(false);
    expect(isSafeReturnUrl(null)).toBe(false);
  });
});

describe('isAuthCallbackUrl', () => {
  it('should detect the Keycloak authorization response', () => {
    expect(isAuthCallbackUrl('http://localhost:3000/?code=abc&state=xyz')).toBe(true);
    expect(isAuthCallbackUrl('http://localhost:3000/?error=access_denied&state=xyz')).toBe(true);
  });

  it('should ignore ordinary URLs', () => {
    expect(isAuthCallbackUrl('http://localhost:3000/dashboard')).toBe(false);
    expect(isAuthCallbackUrl('http://localhost:3000/?code=abc')).toBe(false);
  });
});
