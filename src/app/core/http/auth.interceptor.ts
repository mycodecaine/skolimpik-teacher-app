import { type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { APP_CONFIG } from '@core/config/app-config.token';
import { isApiUrl, isPublicApiUrl } from './api-url';

/**
 * Attaches `Authorization: Bearer` only to requests for the configured API origin.
 * Never to Keycloak, public endpoints or any other origin. Without a token (offline, expired)
 * the request goes out unauthenticated and the caller sees 401 or a network error.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const { apiBaseUrl } = inject(APP_CONFIG);
  if (!isApiUrl(req.url, apiBaseUrl) || isPublicApiUrl(req.url, apiBaseUrl)) {
    return next(req);
  }
  return from(inject(AuthService).getAccessToken()).pipe(
    switchMap((token) =>
      next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req),
    ),
  );
};
