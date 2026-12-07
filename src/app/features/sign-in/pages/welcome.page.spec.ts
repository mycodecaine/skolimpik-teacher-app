import { TestBed } from '@angular/core/testing';
import { WelcomePage } from './welcome.page';

describe('WelcomePage', () => {
  it('should show the app name when rendered', async () => {
    const fixture = TestBed.createComponent(WelcomePage);
    await fixture.whenStable();

    const heading = (fixture.nativeElement as HTMLElement).querySelector('h1');
    expect(heading?.textContent).toContain('SportsDay Teacher');
  });
});
