import { ChangeDetectionStrategy, Component, type OnInit, inject } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { AppPaths } from '@core/routing/app-paths';

/** Browser dev mode: Keycloak redirects here with `?code=…`. On a phone it's a deep link. */
@Component({
  selector: 'sd-callback-page',
  imports: [MatProgressSpinnerModule],
  template: `
    <main class="sd-callback" aria-busy="true">
      <mat-progress-spinner mode="indeterminate" diameter="48" aria-hidden="true" />
      <p i18n="@@signIn.callback">Signing you in…</p>
    </main>
  `,
  styles: `
    .sd-callback {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      min-height: 100dvh;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CallbackPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  async ngOnInit(): Promise<void> {
    const signedIn = await this.auth.handleCallback(window.location.href);
    if (!signedIn) {
      await this.router.navigateByUrl(`/${AppPaths.signIn}`);
    }
  }
}
