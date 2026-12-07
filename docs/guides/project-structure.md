# Project Structure

Read when creating new folders/files or unsure where something belongs. The dependency rules themselves are in `AGENTS.md`.

```
skolimpik-teacher/
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── auth/             # OIDC config, system-browser login, deep-link callback, AuthService, guards, claims
│   │   │   ├── api/              # GENERATED client (ng-openapi-gen). Do not edit by hand
│   │   │   ├── http/             # Interceptors: auth (API origin only), problem-details, idempotency
│   │   │   ├── errors/           # ProblemDetails model and mapping
│   │   │   ├── realtime/         # LiveResultsService (SignalR) incl. app pause/resume handling
│   │   │   ├── native/           # Thin wrappers around Capacitor plugins (one service per plugin)
│   │   │   ├── storage/          # SQLite setup, migrations, SecureStorage, storage keys, wipe-on-logout
│   │   │   ├── sync/             # Outbox: queued result submissions, retry with backoff, network awareness
│   │   │   ├── config/           # Runtime config (app-config.json bundled per environment)
│   │   │   └── layout/           # App shell: top app bar, bottom navigation, safe-area handling
│   │   ├── shared/
│   │   │   ├── ui/               # house-chip, result-time, sync-status-badge, empty-state ...
│   │   │   ├── pipes/            # race-time, distance, initials, school-time-zone date
│   │   │   └── utils/
│   │   ├── features/             # One folder per area, lazy-loaded
│   │   │   ├── sign-in/          # Welcome screen + "Sign in" button (opens Keycloak). No login form
│   │   │   ├── sports-days/      # Pick the Sports Day (usually today's)
│   │   │   ├── my-events/        # Assigned events, with progress
│   │   │   ├── heat/             # Heat start list (lanes, names, houses, bibs)
│   │   │   ├── result-entry/     # Enter results for one heat
│   │   │   ├── schedule/         # Today's programme, own events highlighted
│   │   │   ├── leaderboard/      # House points (read-only)
│   │   │   └── settings/         # Account, sign out, pending uploads, app version, diagnostics
│   │   ├── app.config.ts
│   │   └── app.routes.ts
│   ├── styles/                   # Copied from skolimpik-fe/src/styles (see docs/guides/ui.md)
│   └── testing/                  # Fakes for native wrappers, test builders
├── public/                       # Static assets (favicon)
├── config/<env>/app-config.json  # Per-environment config, bundled at build time (config/README.md)
├── ios/                          # Capacitor iOS project (committed)
├── android/                      # Capacitor Android project (committed)
├── capacitor.config.ts
├── e2e/
├── docs/
│   ├── teacher-app-requirements.md
│   ├── guides/                   # Topic guides split out of AGENTS.md
│   └── adr/
└── .claude/agents/
```

Feature folders follow the web app's layout: `data/` (stores wrapping the API client), `pages/` (routed smart components), `components/` (presentational).

## Native plugins in the stack

`@capacitor/app`, `@capacitor/browser`, `@capacitor/network`, `@capacitor/haptics`, `@capacitor/splash-screen`, `@capacitor/status-bar`; later `@capacitor/push-notifications` and a keep-awake plugin. SQLite via `@capacitor-community/sqlite`; `@capacitor/preferences` for small non-sensitive settings only; secure storage plugin per `docs/adr/0004-secure-storage-plugin.md`. Ask before installing any of them.
