import { InjectionToken, type Signal, signal } from '@angular/core';

/**
 * Number of results waiting to upload. Sign-out warns when it is above 0 (TA-1.4).
 * The outbox (TA-5) provides the real count; until then it is always 0.
 */
export const PENDING_UPLOADS = new InjectionToken<Signal<number>>('PENDING_UPLOADS', {
  providedIn: 'root',
  factory: () => signal(0).asReadonly(),
});
