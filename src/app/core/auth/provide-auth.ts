import {
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import {
  AbstractSecurityStorage,
  StsConfigLoader,
  StsConfigStaticLoader,
  provideAuth,
} from 'angular-auth-oidc-client';
import { APP_CONFIG } from '@core/config/app-config.token';
import { PlatformService } from '@core/native/platform.service';
import { AuthService } from './auth.service';
import { buildOidcConfig } from './oidc.config';
import { OidcFlowStorage } from './oidc-flow-storage';

/** Keycloak sign-in in the system browser, session restore before the first route. */
export function provideTeacherAuth(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideAuth({
      loader: {
        provide: StsConfigLoader,
        useFactory: () =>
          new StsConfigStaticLoader(
            buildOidcConfig(inject(APP_CONFIG), {
              isNative: inject(PlatformService).isNative,
              origin: location.origin,
            }),
          ),
      },
    }),
    { provide: AbstractSecurityStorage, useExisting: OidcFlowStorage },
    provideAppInitializer(() => inject(AuthService).init()),
  ]);
}
