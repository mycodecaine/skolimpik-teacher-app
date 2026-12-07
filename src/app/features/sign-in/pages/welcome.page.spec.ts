import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, type AuthStatus, type SignInError } from '@core/auth/auth.service';
import { WelcomePage } from './welcome.page';

describe('WelcomePage', () => {
  function setup(state: { status?: AuthStatus; error?: SignInError | null; busy?: boolean } = {}) {
    const signIn = vi.fn(async () => undefined);
    TestBed.configureTestingModule({
      imports: [WelcomePage],
      providers: [
        {
          provide: AuthService,
          useValue: {
            status: signal(state.status ?? 'signedOut'),
            signInError: signal(state.error ?? null),
            signingIn: signal(state.busy ?? false),
            signIn,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(WelcomePage);
    fixture.detectChanges();
    return { element: fixture.nativeElement as HTMLElement, signIn };
  }

  it('should open sign-in when the button is tapped', () => {
    const { element, signIn } = setup();

    element.querySelector('button')!.click();

    expect(signIn).toHaveBeenCalled();
  });

  it('should disable the button while the browser is opening', () => {
    const { element } = setup({ busy: true });

    const button = element.querySelector('button')!;
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('Opening sign-in');
  });

  it('should explain an expired session when status is expired', () => {
    const { element } = setup({ status: 'expired' });

    expect(element.textContent).toContain('Your session has expired');
  });

  it('should show the offline message when there is no connection', () => {
    const { element } = setup({ error: 'offline' });

    expect(element.querySelector('[role="alert"]')?.textContent).toContain("You're offline");
  });

  it('should show a retry message when sign-in failed', () => {
    const { element } = setup({ error: 'failed' });

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Please try again');
  });
});
