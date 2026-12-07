import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { claimsFromAccessToken } from '@core/auth/claims';
import { PENDING_UPLOADS } from '@core/sync/pending-uploads';
import { buildAccessToken } from '@testing/build-access-token';
import { SettingsPage } from './settings.page';

describe('SettingsPage', () => {
  function setup(pending: number, confirm = false) {
    const signOut = vi.fn(async () => undefined);
    const open = vi.fn(() => ({ afterClosed: () => of(confirm) }));
    TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: [
        {
          provide: AuthService,
          useValue: {
            identity: signal(claimsFromAccessToken(buildAccessToken())),
            signOut,
          },
        },
        { provide: PENDING_UPLOADS, useValue: signal(pending) },
      ],
    });
    TestBed.overrideProvider(MatDialog, { useValue: { open } });
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    return { element, signOut, open };
  }

  function clickSignOut(element: HTMLElement): void {
    [...element.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('Sign out'))!
      .click();
  }

  it('should show the signed-in teacher when rendered', () => {
    const { element } = setup(0);

    expect(element.textContent).toContain('Teacher A');
    expect(element.textContent).toContain('School admin');
  });

  it('should sign out without asking when nothing is pending', async () => {
    const { element, signOut, open } = setup(0);

    clickSignOut(element);

    await vi.waitFor(() => expect(signOut).toHaveBeenCalled());
    expect(open).not.toHaveBeenCalled();
  });

  it('should not sign out when results are pending and the teacher cancels', async () => {
    const { element, signOut, open } = setup(3, false);

    clickSignOut(element);

    await vi.waitFor(() => expect(open).toHaveBeenCalled());
    expect(signOut).not.toHaveBeenCalled();
  });

  it('should sign out when results are pending and the teacher confirms', async () => {
    const { element, signOut } = setup(3, true);

    clickSignOut(element);

    await vi.waitFor(() => expect(signOut).toHaveBeenCalled());
  });
});
