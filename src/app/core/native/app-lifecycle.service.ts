import { Injectable, inject } from '@angular/core';
import { App } from '@capacitor/app';
import { type Observable, Subject } from 'rxjs';
import { PlatformService } from './platform.service';

/**
 * App lifecycle and deep links from `@capacitor/app`. In a browser nothing is emitted:
 * the OIDC callback arrives as a normal navigation instead.
 */
@Injectable({ providedIn: 'root' })
export class AppLifecycleService {
  private readonly native = inject(PlatformService).isNative;
  private readonly urlOpenSubject = new Subject<string>();
  private readonly resumeSubject = new Subject<void>();
  private readonly pauseSubject = new Subject<void>();

  /** Deep links that opened the app while it was running, e.g. the Keycloak callback. */
  readonly urlOpen$: Observable<string> = this.urlOpenSubject.asObservable();
  readonly resume$: Observable<void> = this.resumeSubject.asObservable();
  readonly pause$: Observable<void> = this.pauseSubject.asObservable();

  constructor() {
    if (!this.native) {
      return;
    }
    void App.addListener('appUrlOpen', ({ url }) => this.urlOpenSubject.next(url));
    void App.addListener('resume', () => this.resumeSubject.next());
    void App.addListener('pause', () => this.pauseSubject.next());
  }

  /** The deep link that cold-started the app (e.g. the OS killed it during sign-in). */
  async launchUrl(): Promise<string | null> {
    if (!this.native) {
      return null;
    }
    return (await App.getLaunchUrl())?.url ?? null;
  }
}
