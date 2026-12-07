import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '@core/auth/auth.service';

/** TA-1.3: signed in, but not school staff. No onboarding in the app. */
@Component({
  selector: 'sd-not-available-page',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <main class="sd-not-available">
      <div class="sd-not-available__body">
        <mat-icon class="sd-not-available__icon" aria-hidden="true">badge</mat-icon>
        <h1 i18n="@@notAvailable.heading">This app is for school staff</h1>
        <p i18n="@@notAvailable.message">
          Ask your school admin to invite you, or register your school on the web.
        </p>
      </div>
      <button
        mat-flat-button
        type="button"
        class="sd-not-available__button"
        [disabled]="signingOut()"
        (click)="signOut()"
        i18n="@@action.signOut"
      >
        Sign out
      </button>
    </main>
  `,
  styles: `
    .sd-not-available {
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
      padding: 24px;
      gap: 24px;
    }
    .sd-not-available__body {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 8px;
    }
    .sd-not-available__icon {
      width: 48px;
      height: 48px;
      font-size: 48px;
      color: var(--mat-sys-primary);
    }
    .sd-not-available__button {
      min-height: 56px;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotAvailablePage {
  private readonly auth = inject(AuthService);
  protected readonly signingOut = signal(false);

  protected async signOut(): Promise<void> {
    this.signingOut.set(true);
    await this.auth.signOut();
  }
}
