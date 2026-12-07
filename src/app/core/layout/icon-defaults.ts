import { type Provider } from '@angular/core';
import { MAT_ICON_DEFAULT_OPTIONS } from '@angular/material/icon';

/**
 * Material Symbols (loaded in index.html) for every `<mat-icon>`. Provided at the root
 * (app.config.ts).
 */
export function provideIconDefaults(): Provider[] {
  return [
    { provide: MAT_ICON_DEFAULT_OPTIONS, useValue: { fontSet: 'material-symbols-outlined' } },
  ];
}
