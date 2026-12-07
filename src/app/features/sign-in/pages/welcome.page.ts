import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '@core/auth/auth.service';

/** Welcome screen (TA-1.1, TA-1.5): one button that opens Keycloak. No login form. */
@Component({
  selector: 'sd-welcome-page',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './welcome.page.html',
  styleUrl: './welcome.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomePage {
  private readonly auth = inject(AuthService);

  protected readonly signingIn = this.auth.signingIn;
  protected readonly error = this.auth.signInError;
  protected readonly expired = computed(() => this.auth.status() === 'expired');

  protected signIn(): void {
    void this.auth.signIn();
  }
}
