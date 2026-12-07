import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
  readonly heading: string;
  readonly message: string;
  readonly confirmLabel: string;
  /** Styles the confirm button as destructive. */
  readonly destructive?: boolean;
  readonly icon?: string;
}

/** Yes/no confirmation. Closes with `true` when confirmed; anything else means cancelled. */
@Component({
  selector: 'sd-confirm-dialog',
  imports: [MatButtonModule, MatDialogModule, MatIconModule],
  template: `
    <h2 mat-dialog-title class="sd-confirm-dialog__title">
      @if (data.icon) {
        <mat-icon
          aria-hidden="true"
          [class.sd-confirm-dialog__icon--destructive]="data.destructive"
          >{{ data.icon }}</mat-icon
        >
      }
      {{ data.heading }}
    </h2>
    <mat-dialog-content>
      <p class="sd-confirm-dialog__message">{{ data.message }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="false" i18n="@@action.cancel">
        Cancel
      </button>
      <button
        mat-flat-button
        type="button"
        [class.sd-confirm-dialog__confirm--destructive]="data.destructive"
        [mat-dialog-close]="true"
        cdkFocusInitial
      >
        {{ data.confirmLabel }}
      </button>
    </mat-dialog-actions>
  `,
  styleUrl: './confirm-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  protected readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
}
