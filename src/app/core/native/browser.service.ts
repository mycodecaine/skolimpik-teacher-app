import { Injectable, inject } from '@angular/core';
import { Browser } from '@capacitor/browser';
import { type Observable, Subject } from 'rxjs';
import { PlatformService } from './platform.service';

/**
 * The system browser (SFSafariViewController / Chrome Custom Tabs) for Keycloak sign-in.
 * Never a WebView. In a browser, it navigates the current tab instead.
 */
@Injectable({ providedIn: 'root' })
export class BrowserService {
  private readonly platform = inject(PlatformService);
  private readonly finishedSubject = new Subject<void>();

  /** The user closed the browser sheet (also fires after a successful callback on iOS). */
  readonly finished$: Observable<void> = this.finishedSubject.asObservable();

  constructor() {
    if (this.platform.isNative) {
      void Browser.addListener('browserFinished', () => this.finishedSubject.next());
    }
  }

  async open(url: string): Promise<void> {
    if (this.platform.isNative) {
      await Browser.open({ url, presentationStyle: 'popover' });
    } else {
      window.location.assign(url);
    }
  }

  /** Closes the sheet on iOS. Android Custom Tabs close themselves when the app comes forward. */
  async close(): Promise<void> {
    if (!this.platform.isNative) {
      return;
    }
    try {
      await Browser.close();
    } catch {
      // Already closed (or Android, where close() is not supported). Nothing to do.
    }
  }
}
