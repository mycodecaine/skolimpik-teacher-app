import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { AppPaths } from '@core/routing/app-paths';

/** Signed-in app frame: top bar, content, bottom navigation within thumb reach. */
@Component({
  selector: 'sd-shell',
  imports: [MatIconModule, MatToolbarModule, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellComponent {
  private readonly auth = inject(AuthService);

  protected readonly paths = AppPaths;
  protected readonly offline = computed(() => this.auth.status() === 'signedInOffline');
}
