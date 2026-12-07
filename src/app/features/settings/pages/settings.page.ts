import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { Roles } from '@core/auth/roles';
import { PENDING_UPLOADS } from '@core/sync/pending-uploads';
import {
  ConfirmDialogComponent,
  type ConfirmDialogData,
} from '@shared/ui/confirm-dialog/confirm-dialog.component';

/** Minimal Settings (TA-9.1, TA-9.4). Pending uploads, version and diagnostics come with TA-9. */
@Component({
  selector: 'sd-settings-page',
  imports: [MatButtonModule],
  templateUrl: './settings.page.html',
  styleUrl: './settings.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly pendingUploads = inject(PENDING_UPLOADS);

  protected readonly identity = this.auth.identity;
  protected readonly signingOut = signal(false);
  protected readonly roleLabel = computed(() =>
    this.identity()?.roles.includes(Roles.SchoolAdmin)
      ? $localize`:@@role.schoolAdmin:School admin`
      : $localize`:@@role.teacher:Teacher`,
  );

  protected async signOut(): Promise<void> {
    const pending = this.pendingUploads();
    if (pending > 0 && !(await this.confirmLosePending(pending))) {
      return;
    }
    this.signingOut.set(true);
    await this.auth.signOut();
  }

  private async confirmLosePending(pending: number): Promise<boolean> {
    const data: ConfirmDialogData = {
      heading: $localize`:@@signOut.pendingHeading:Results not sent`,
      message: $localize`:@@signOut.pendingMessage:${pending}:count: result(s) haven't been sent yet. Sign out anyway? They will be deleted from this phone.`,
      confirmLabel: $localize`:@@signOut.confirm:Sign out anyway`,
      destructive: true,
      icon: 'warning',
    };
    const ref = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(
      ConfirmDialogComponent,
      { data },
    );
    return (await firstValueFrom(ref.afterClosed())) === true;
  }
}
