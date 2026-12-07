/// <reference types="@angular/localize" />

import { bootstrapApplication } from '@angular/platform-browser';
import { loadAppConfig } from '@core/config/app-config.loader';
import { createAppConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// Config is bundled per environment (config/README.md) and validated before bootstrap.
loadAppConfig(document.baseURI)
  .then((config) => bootstrapApplication(AppComponent, createAppConfig(config)))
  .catch((error: unknown) => {
    console.error('[startup] SportsDay Teacher failed to start.', error);
    document.body.textContent = 'SportsDay could not start. Please close the app and try again.';
  });
