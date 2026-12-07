import { isApiUrl, isPublicApiUrl } from './api-url';

describe('isApiUrl', () => {
  const base = 'http://localhost:5086';

  it('should match requests on the API origin', () => {
    expect(isApiUrl('http://localhost:5086/api/v1/schools', base)).toBe(true);
  });

  it('should not match other origins', () => {
    expect(isApiUrl('http://localhost:8180/realms/sportsday/protocol', base)).toBe(false);
    expect(isApiUrl('https://www.youtube-nocookie.com/embed/abc', base)).toBe(false);
    expect(isApiUrl('https://localhost:5086/api/v1/schools', base)).toBe(false);
  });

  it('should not match lookalike hosts or ports', () => {
    expect(isApiUrl('http://localhost:50861/api', base)).toBe(false);
    expect(isApiUrl('http://localhost:5086.evil.test/api', base)).toBe(false);
    expect(isApiUrl('http://localhost:5086@evil.test/api', base)).toBe(false);
  });

  it('should not match relative URLs served from the app origin', () => {
    expect(isApiUrl('/app-config.json', base)).toBe(false);
  });

  it('should respect a base path when the API is mounted under one', () => {
    const mounted = 'https://example.test/sportsday';

    expect(isApiUrl('https://example.test/sportsday/api/v1/schools', mounted)).toBe(true);
    expect(isApiUrl('https://example.test/sportsday-other/api', mounted)).toBe(false);
    expect(isApiUrl('https://example.test/other', mounted)).toBe(false);
  });
});

describe('isPublicApiUrl', () => {
  it('should match the public live endpoints only', () => {
    const base = 'http://localhost:5086';

    expect(isPublicApiUrl('http://localhost:5086/api/v1/public/live/sk-example', base)).toBe(true);
    expect(isPublicApiUrl('http://localhost:5086/api/v1/schools', base)).toBe(false);
  });
});
