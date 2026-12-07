import { AppConfigError, loadAppConfig, parseAppConfig } from './app-config.loader';

const validConfig = {
  apiBaseUrl: 'http://localhost:5086/',
  keycloak: {
    authority: 'http://localhost:8180/realms/sportsday',
    clientId: 'sportsday-teacher-app',
  },
};

describe('parseAppConfig', () => {
  it('should strip trailing slashes when the config is valid', () => {
    const config = parseAppConfig(validConfig);

    expect(config.apiBaseUrl).toBe('http://localhost:5086');
    expect(config.keycloak).toEqual({
      authority: 'http://localhost:8180/realms/sportsday',
      clientId: 'sportsday-teacher-app',
    });
  });

  it('should throw when apiBaseUrl is not an http(s) URL', () => {
    expect(() => parseAppConfig({ ...validConfig, apiBaseUrl: 'javascript:alert(1)' })).toThrow(
      AppConfigError,
    );
  });

  it('should throw when keycloak.clientId is missing', () => {
    expect(() =>
      parseAppConfig({ ...validConfig, keycloak: { authority: validConfig.keycloak.authority } }),
    ).toThrow(/clientId/);
  });

  it('should throw when the payload is not an object', () => {
    expect(() => parseAppConfig(null)).toThrow(AppConfigError);
  });
});

describe('loadAppConfig', () => {
  it('should fetch app-config.json relative to the base URI when loading', async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify(validConfig)));

    const config = await loadAppConfig('http://localhost:3000/', fetchFn);

    expect(fetchFn).toHaveBeenCalledWith(new URL('http://localhost:3000/app-config.json'), {
      cache: 'no-store',
    });
    expect(config.apiBaseUrl).toBe('http://localhost:5086');
  });

  it('should throw when the config file cannot be fetched', async () => {
    const fetchFn = vi.fn(async () => new Response('', { status: 404 }));

    await expect(loadAppConfig('http://localhost:3000/', fetchFn)).rejects.toThrow(/HTTP 404/);
  });
});
