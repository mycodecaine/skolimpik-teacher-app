import { type Provider } from '@angular/core';
import { type AppConfig } from '@core/config/app-config.model';
import { APP_CONFIG } from '@core/config/app-config.token';

export const TEST_API_BASE_URL = 'http://api.test';

export const testAppConfig: AppConfig = {
  apiBaseUrl: TEST_API_BASE_URL,
  keycloak: {
    authority: 'http://keycloak.test/realms/sportsday',
    clientId: 'sportsday-teacher-app',
  },
};

export function provideTestAppConfig(config: AppConfig = testAppConfig): Provider[] {
  return [{ provide: APP_CONFIG, useValue: config }];
}
