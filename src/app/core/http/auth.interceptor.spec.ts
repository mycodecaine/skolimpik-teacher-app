import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { TEST_API_BASE_URL, provideTestAppConfig } from '@testing/test-config';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let getAccessToken: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getAccessToken = vi.fn(async (): Promise<string | null> => 'token-1');
    TestBed.configureTestingModule({
      providers: [
        provideTestAppConfig(),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getAccessToken } },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  async function headerFor(url: string): Promise<string | null> {
    const response = firstValueFrom(http.get(url));
    // expectOne removes the request it matches, so wait for it once and keep the result.
    const request = await vi.waitFor(() => controller.expectOne(url));
    request.flush({});
    await response;
    return request.request.headers.get('Authorization');
  }

  it('should add the bearer token when calling the API', async () => {
    expect(await headerFor(`${TEST_API_BASE_URL}/api/v1/sports-days`)).toBe('Bearer token-1');
  });

  it('should not add a token when calling another origin', async () => {
    expect(await headerFor('http://keycloak.test/realms/sportsday/token')).toBeNull();
    expect(await headerFor('http://api.test.evil.example/api/v1/x')).toBeNull();
    expect(getAccessToken).not.toHaveBeenCalled();
  });

  it('should not add a token when calling public live endpoints', async () => {
    expect(await headerFor(`${TEST_API_BASE_URL}/api/v1/public/live/abc`)).toBeNull();
  });

  it('should send the request without a token when offline', async () => {
    getAccessToken.mockResolvedValue(null);

    expect(await headerFor(`${TEST_API_BASE_URL}/api/v1/sports-days`)).toBeNull();
  });
});
