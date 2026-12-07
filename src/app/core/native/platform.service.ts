import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';

/** Which runtime the app is in. Native = the iOS/Android shell; otherwise a browser (dev, e2e). */
@Injectable({ providedIn: 'root' })
export class PlatformService {
  readonly isNative = Capacitor.isNativePlatform();
}
