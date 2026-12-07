# SportsDay Cloud Teacher App

The iOS and Android app teachers use on Sports Day: see their assigned events, view heat start lists and enter results at the track, even with weak or no signal.

It is part of SportsDay Cloud:

| Repo | What it is |
|---|---|
| `skolimpik-api` | ASP.NET Core backend: business rules, permissions, data |
| `skolimpik-fe` | Angular web app for school admins, the public live page and Super Admin |
| **this repo** | Teacher App (Angular + Capacitor) |

Setup, imports, heats editing, printing, staff and billing stay in the web app. This app's scope is in [docs/teacher-app-requirements.md](docs/teacher-app-requirements.md).

> **Status:** Phase 0 (foundations). The app builds and runs; sign-in (TA-1) is next.

## Tech stack

Angular 22 (standalone, signals, zoneless) · Angular Material 3 ("Track Day" theme) · Capacitor 9 · Keycloak OIDC with system-browser login · SQLite outbox for offline results · SignalR · Vitest · Playwright.

## Prerequisites

| For | You need |
|---|---|
| Web development | Node.js ≥ 22.12 (CI uses 24), npm 11 |
| Android | Android Studio (SDK + emulator) and JDK 21 |
| iOS | macOS with Xcode (iOS builds can't run on Windows) |
| Real data | The backend stack from `skolimpik-api` (see below) |

## Getting started

```bash
npm ci
npm start          # http://localhost:3001
```

The app runs in a normal browser for development. Native features use web fallbacks there.

### Backend (optional for now, needed for sign-in and real data)

In `skolimpik-api`:

```bash
docker compose up -d                          # Keycloak, database, ...
dotnet run --project src/SportsDay.Api        # API on http://localhost:5086
```

Then `npm run api:generate` here regenerates the API client from the running backend.

## Running on a phone or emulator

```bash
npm run build:dev          # or npm run build (production config)
npx cap sync
npx cap run android        # emulator or USB device
npx cap run ios            # macOS + Xcode only
npx cap run android -l --external   # live reload on a device (dev only)
```

A phone can't reach `localhost` on your PC. For device testing, put your PC's LAN IP in `config/development/app-config.json` (don't commit it) and add that origin to the API's CORS settings and the Keycloak client.

## Configuration

Each environment has its own config file, bundled at build time:

| Command | Config |
|---|---|
| `npm start`, `npm run build:dev` | `config/development/app-config.json` |
| `npm run build:staging` | `config/staging/app-config.json` |
| `npm run build` | `config/production/app-config.json` |

Staging and production currently hold placeholder URLs. See [config/README.md](config/README.md).

## Scripts

| Script | What it does |
|---|---|
| `npm start` | Dev server on port 3001 |
| `npm run build` | Production web build (input to Capacitor) |
| `npm test` | Unit and component tests (Vitest) |
| `npm run e2e` | Playwright tests in phone viewports (run `npx playwright install chromium webkit` once first) |
| `npm run lint` | ESLint, including architecture boundary rules |
| `npm run format` / `format:check` | Prettier |
| `npm run api:generate` | Regenerate `src/app/core/api/` from the backend's OpenAPI document |
| `npx cap sync` | Copy the web build and plugins into `android/` and `ios/` |

Before pushing: `npm run lint`, `npm run format:check`, `npm test`, `npm run build`. CI runs the same checks on every push.

## Project layout

```
src/app/core/      app-wide services: auth, API client (generated), storage, sync, native wrappers
src/app/shared/    presentational UI, pipes, utils
src/app/features/  one lazy-loaded folder per screen area
config/            per-environment app config
android/, ios/     Capacitor native projects (configuration changes only)
docs/              requirements, guides, ADRs, theme
```

Full tree and dependency rules: [docs/guides/project-structure.md](docs/guides/project-structure.md).

## Documentation

| Doc | What's in it |
|---|---|
| [AGENTS.md](AGENTS.md) | Core rules for developers and AI agents. **Read this first** |
| [docs/teacher-app-requirements.md](docs/teacher-app-requirements.md) | What the app must do (TA-* requirements) |
| [docs/guides/](docs/guides/) | Auth, API, offline sync, real-time, UI, testing, releasing |
| [docs/adr/](docs/adr/) | Architecture decisions |
| [docs/theme.md](docs/theme.md) | "Track Day" design system |

## Key rules (summary)

- **A result a teacher typed must never be lost.** Drafts persist in SQLite and are only removed after the server confirms them.
- Login always runs in the system browser, never inside the app.
- Tokens live only in secure storage (refresh token) and memory (access token).
- No student date of birth or IC/student ID is stored or shown, and no personal data is logged.
- Ask before adding any npm package or Capacitor plugin.

## Releases

Signing keys, store accounts and other secrets are never committed; they live in CI secrets. See [docs/guides/releasing.md](docs/guides/releasing.md).
