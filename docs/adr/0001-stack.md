# ADR 0001: Stack for the Teacher App

- Status: Proposed
- Date: 2026-12-07

## Context

SportsDay Cloud needs an iOS and Android app for teachers on Sports Day: sign in, see assigned events and start lists, enter results that are never lost on a weak connection, see the schedule and leaderboard (`docs/teacher-app-requirements.md`). It is a separate repo from the web app (`skolimpik-fe`) and the API (`skolimpik-api`).

What we already have and know:

- Web app: Angular 22, standalone components, signals, zoneless, Angular Material 3 with the "Track Day" theme, `angular-auth-oidc-client`, `ng-openapi-gen`, `@microsoft/signalr`, Vitest, Playwright.
- The web app's result entry is already mobile-first, with idempotent saves and drafts kept in `sessionStorage`.
- The team works in TypeScript/Angular and C#. Nobody on it works in React, Dart or Swift/Kotlin day to day.

The app's needs on the native side are modest: system-browser login with a deep link back, secure token storage, local database, network status, haptics, keep-awake, and later push notifications. There is no heavy animation, camera, maps or background processing.

## Decision

- **Angular + Capacitor.** Angular on the same major as `skolimpik-fe` (22 today), pinned exact. Capacitor on its latest stable major at scaffold time (check `npm view @capacitor/core dist-tags` and record the version here when accepted). The `ios/` and `android/` projects are committed.
- **Angular Material 3 with the "Track Day" theme. No Ionic UI components.** The app looks like the rest of SportsDay Cloud, and we reuse the theme tokens and know-how.
- **Same patterns as the web app:** signals stores, generated API client, ProblemDetails mapping, `sd-` selectors, Vitest + Playwright, angular-eslint + Prettier.
- **Native features through official `@capacitor/*` plugins first**, each wrapped in `core/native/*` with a web fallback so the app also runs under `ng serve` and in tests.
- Workspace options: standalone, zoneless, SCSS, no SSR, `strict` + `strictTemplates`, selector prefix `sd`.

## Alternatives considered

- **Ionic Framework UI on Capacitor.** Gives a native iOS/Android look, but clashes with Material 3 and the web app's design system, and adds a second component library to learn. Rejected; we can revisit if teachers find Material unnatural on iOS.
- **React Native (Expo).** A real native UI and good push and offline support, but it means learning React and rebuilding the theme, API client setup and patterns from scratch. No feature we need justifies that. Rejected.
- **Flutter.** Same as React Native, plus Dart. Rejected.
- **.NET MAUI.** Same language as the backend, but still a full UI rewrite and a weaker UI ecosystem. Rejected.
- **Angular + NativeScript.** Native UI from Angular, but a small community and Material 3 doesn't apply. Rejected.
- **PWA only (web app's result entry + service worker).** Cheapest, and still worth doing on the web app. But iOS limits push to home-screen web apps, storage can be cleared by the OS, there's no app-store presence, and teachers have to find and bookmark a URL. Not enough on its own.

## Consequences

- Developers move between the web app and this app without switching language, framework or patterns.
- The app runs in a WebView: fine for forms and lists, but scroll and transition feel is slightly less native than React Native/Flutter. Mitigation: keep screens simple, avoid heavy animation, test on a mid-range Android phone.
- Each Angular major upgrade happens in both repos. Do the web app first, then this one.
- Every Capacitor plugin must support the installed Capacitor major. Check before upgrading Capacitor.
- iOS builds need macOS (see ADR 0005).
