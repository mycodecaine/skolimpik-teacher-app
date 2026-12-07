import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { buildAccessToken } from '@testing/build-access-token';
import { provideTestAppConfig, testAppConfig } from '@testing/test-config';
import { TokenClient, accessTokenExpiry, toTokenSet } from './token-client';

const discoveryUrl = `${testAppConfig.keycloak.authority}/.well-known/openid-configuration`;
const tokenUrl = 'http://keycloak.test/token';
const revokeUrl = 'http://keycloak.test/revoke';

describe('TokenClient', () => {
  let client: TokenClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTestAppConfig(), provideHttpClient(), provideHttpClientTesting()],
    });
    client = TestBed.inject(TokenClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // expectOne removes the request it matches, so wait for it once and keep the result.
  const next = (url: string) => vi.waitFor(() => http.expectOne(url));

  async function answerDiscovery(): Promise<void> {
    (await next(discoveryUrl)).flush({ token_endpoint: tokenUrl, revocation_endpoint: revokeUrl });
  }

  async function tokenRequest() {
    await answerDiscovery();
    return next(tokenUrl);
  }

  it('should return new tokens when the refresh succeeds', async () => {
    const accessToken = buildAccessToken({ exp: 2_000_000_000 });
    const result = client.refresh('old-rt');

    const request = await tokenRequest();
    expect(request.request.body).toContain('grant_type=refresh_token');
    expect(request.request.body).toContain('refresh_token=old-rt');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ access_token: accessToken, refresh_token: 'new-rt' });

    expect(await result).toEqual({
      kind: 'ok',
      tokens: { accessToken, refreshToken: 'new-rt', accessTokenExpiresAt: 2_000_000_000_000 },
    });
  });

  it('should report expired when Keycloak answers invalid_grant', async () => {
    const result = client.refresh('old-rt');

    (await tokenRequest()).flush(
      { error: 'invalid_grant' },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(await result).toEqual({ kind: 'expired' });
  });

  it('should report transient when Keycloak answers 5xx', async () => {
    const result = client.refresh('old-rt');

    (await tokenRequest()).flush('down', { status: 503, statusText: 'Unavailable' });

    expect(await result).toEqual({ kind: 'transient' });
  });

  it('should report transient when the phone is offline', async () => {
    const result = client.refresh('old-rt');

    (await next(discoveryUrl)).error(new ProgressEvent('error'));

    expect(await result).toEqual({ kind: 'transient' });
  });

  it('should report transient when Keycloak rate-limits the refresh', async () => {
    const result = client.refresh('old-rt');

    (await tokenRequest()).flush({}, { status: 429, statusText: 'Too Many Requests' });

    expect(await result).toEqual({ kind: 'transient' });
  });

  it('should not throw when revocation fails', async () => {
    const result = client.revoke('rt');

    await answerDiscovery();
    (await next(revokeUrl)).flush('down', { status: 500, statusText: 'Error' });

    await expect(result).resolves.toBeUndefined();
  });
});

describe('toTokenSet', () => {
  it('should keep the previous refresh token when Keycloak does not rotate it', () => {
    const tokens = toTokenSet({ access_token: buildAccessToken() }, 'previous');

    expect(tokens?.refreshToken).toBe('previous');
  });

  it('should return null when there is no access token', () => {
    expect(toTokenSet({ refresh_token: 'rt' }, 'previous')).toBeNull();
  });
});

describe('accessTokenExpiry', () => {
  it('should treat a token without exp as already expired', () => {
    expect(accessTokenExpiry(buildAccessToken({ exp: undefined }))).toBe(0);
  });
});
