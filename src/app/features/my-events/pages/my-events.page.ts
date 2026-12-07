import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Placeholder until TA-2 (assigned events). */
@Component({
  selector: 'sd-my-events-page',
  template: `
    <h1 i18n="@@myEvents.heading">My events</h1>
    <p i18n="@@myEvents.comingSoon">Your assigned events will appear here.</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyEventsPage {}
