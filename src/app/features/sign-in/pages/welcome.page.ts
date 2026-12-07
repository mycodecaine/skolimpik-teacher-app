import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Welcome screen (TA-1). The "Sign in" button that opens Keycloak in the system browser
 * is added with the auth work; see docs/guides/auth.md.
 */
@Component({
  selector: 'sd-welcome-page',
  template: `
    <main class="welcome">
      <h1 i18n="@@signIn.heading">SportsDay Teacher</h1>
      <p i18n="@@signIn.tagline">See your events and enter results at the track.</p>
    </main>
  `,
  styles: `
    .welcome {
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-height: 100dvh;
      padding: 24px;
      gap: 8px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomePage {}
