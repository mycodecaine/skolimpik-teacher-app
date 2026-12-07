import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideTeacherAuth } from '@core/auth/provide-auth';
import { type AppConfig } from '@core/config/app-config.model';
import { APP_CONFIG } from '@core/config/app-config.token';
import { authInterceptor } from '@core/http/auth.interceptor';
import { provideIconDefaults } from '@core/layout/icon-defaults';
import { routes } from './app.routes';

/** Root providers. `config` is the bundled app config validated in main.ts. */
export function createAppConfig(config: AppConfig): ApplicationConfig {
  return {
    providers: [
      provideBrowserGlobalErrorListeners(),
      { provide: APP_CONFIG, useValue: config },
      provideHttpClient(withInterceptors([authInterceptor])),
      provideRouter(routes, withComponentInputBinding()),
      provideTeacherAuth(),
      provideIconDefaults(),
    ],
  };
}
