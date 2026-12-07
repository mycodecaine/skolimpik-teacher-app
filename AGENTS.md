# AGENTS.md

Core rules for AI agents and developers on the **SportsDay Cloud Teacher App**: the iOS/Android app teachers use on Sports Day to see their assigned events and enter results at the track. This file is loaded every session, so it holds only the rules. Details live in topic guides, which you read **only when the task touches that topic**.

## Where to read more (on demand)

| Topic | Read when… |
|---|---|
| `docs/teacher-app-requirements.md` | checking a feature is in scope (TA-* numbers) |
| `docs/guides/project-structure.md` | creating folders/files; full source tree |
| `docs/guides/auth.md` | `core/auth`, interceptors, guards, roles, sign-out |
| `docs/guides/api.md` | stores, endpoints, ProblemDetails, dates, CORS, local backend |
| `docs/guides/realtime.md` | SignalR, pause/resume, merging pushed updates |
| `docs/guides/offline-sync.md` | drafts, outbox, retry, cached start lists, wipe rules |
| `docs/guides/ui.md` + `docs/theme.md` | building or styling screens, accessibility |
| `docs/guides/testing.md` | writing or running tests |
| `docs/guides/adding-a-feature.md` | starting a new feature (checklist) |
| `docs/guides/releasing.md` | store builds |
| `docs/adr/` | the reasoning behind a decision |

Other sources: backend contract = the API's OpenAPI document (`/openapi/v1.json`), source of truth (`skolimpik-fe/docs/backend-api-contract.md` is a summary that may lag). Whole-product requirements: `skolimpik-fe/docs/sports-day-saas-mvp1-requirements.md`. `docs/theme.md` is copied from `skolimpik-fe/docs/theme.md`; keep the two in step.

**Token hygiene:** read the one guide you need, not all of them. Grep `src/app/core/api/` (generated, large) for the type/operation you need instead of reading it. Don't browse `skolimpik-api` C# code when OpenAPI answers the question.

---

## Scope

Repos: `skolimpik-api` (ASP.NET Core; owns all business rules, permissions, data), `skolimpik-fe` (Angular web app for admins, public live page, Super Admin), **this repo** (Teacher App).

The backend owns all rules. This app presents them, checks input shape, gives fast feedback and **never loses a result a teacher typed**. Setup, imports, registration, heats editing, printing, staff management, billing and Super Admin stay in the web app. If a feature isn't in `docs/teacher-app-requirements.md`, it belongs in the web app: ask.

## Stack

| Concern | Choice |
|---|---|
| Framework | Angular, same major as `skolimpik-fe` (currently 22). Pin exact versions |
| Native shell | Capacitor (latest stable major). `ios/` and `android/` committed |
| Language | TypeScript `strict`, `strictTemplates` |
| Components | Standalone, `OnPush`, zoneless |
| State | Signals (`signal`, `computed`, `linkedSignal`, `resource`). RxJS only for streams. No NgRx |
| Templates | `@if` / `@for` / `@switch` / `@defer` |
| Forms | Typed reactive forms |
| UI | Angular Material 3 + CDK, "Track Day" theme. **No Ionic UI** |
| Auth | Keycloak OIDC + PKCE via `angular-auth-oidc-client`, login in the **system browser** |
| API client | Generated with `ng-openapi-gen` into `core/api/`. Never hand-write types it can produce |
| Real-time | `@microsoft/signalr` to `/hubs/live` |
| Storage | SQLite (encrypted) for drafts + cached start lists; `@capacitor/preferences` for small non-sensitive settings; Keychain/Keystore for the refresh token |
| Tests | Vitest + `HttpTestingController`; Playwright e2e (mobile viewport, native plugins faked) |
| Lint / format | `angular-eslint` + Prettier (same config as `skolimpik-fe`) |
| Package manager | npm, commit `package-lock.json` |

**Ask before adding any npm package or Capacitor plugin**, even ones planned in the stack. Prefer official `@capacitor/*` plugins.

## Structure & dependency rules (strict)

`src/app/{core,shared,features}`; features are lazy-loaded, each with `data/` (signal stores wrapping the API client), `pages/`, `components/`. Full tree: `docs/guides/project-structure.md`.

- `features/*` may import `core` and `shared`. **Never import one feature from another.**
- `shared` must not import `core` or `features`.
- Only `features/*/data` and `core` use `core/api`. Components never call `HttpClient`, the API client or a Capacitor plugin directly.
- Capacitor plugins only through `core/native/*` wrappers, each with a web fallback.
- No code imports from `skolimpik-fe`. Copy on purpose and keep in step; propose a shared package via ADR, don't set one up quietly.

## Non-negotiable rules

**Auth & tenancy**
- No login/sign-up/password screens. Keycloak login runs in the system browser (`@capacitor/browser`), never in the WebView. Client `sportsday-teacher-app`, not `sportsday-web`.
- Refresh token only in secure storage; access token only in memory. Never in SQLite, Preferences, `localStorage`, URLs, logs.
- Bearer token only to `apiBaseUrl`. SignalR hub is anonymous.
- Allowed users: `teacher` or `school_admin` **with** `school_id`; others get the "for school staff" screen. No onboarding.
- Roles parsed only in `core/auth/claims.ts`; use constants (`Roles.Teacher`).
- **Never send `schoolId` in request bodies.** UI role checks are convenience, not security.

**Results must never be lost** (`docs/guides/offline-sync.md`)
- Drafts/outbox in SQLite, persisted before sending, removed only after server confirmation.
- One UUID v4 `Idempotency-Key` per logical submission, reused on every retry; new key when the value changes.
- Transient (network, timeout, 5xx, 429) → retry with backoff. Permanent (400, 403, 404, 409) → keep draft, "Needs attention".
- 401 keeps the queue; resume only for the same `sub` + `school_id`.
- Pushed updates never overwrite an unsaved draft silently.

**API** (`docs/guides/api.md`)
- Missing endpoint in OpenAPI → **stop and say so**. No mocks in production code.
- Errors are ProblemDetails → typed `ApiError`. Never show stack traces or response bodies.
- Show dates in the school's time zone, not the phone's.

**Privacy (PDPA)**
- Drafts hold IDs/status/mark only, never names. Cached start lists hold only displayed fields: never DOB, IC/student ID.
- Never log personal data (names, emails, tokens) anywhere. Log IDs only.
- Wipe SQLite, secure storage and Preferences on sign-out or a different `sub`/`school_id`.

**UI** (`docs/guides/ui.md`)
- Theme tokens only (`--mat-sys-*`, `--sd-*`), no hard-coded colours. 48 dp targets, actions at the bottom, safe areas, 360 px min width, WCAG 2.2 AA, `i18n` attributes on user-facing text.

## Coding conventions

- Standalone, `OnPush`, `inject()`, `input()` / `output()` / `model()`, `viewChild()`.
- File names `kebab-case.type.ts` (`result-entry.page.ts`, `outbox.service.ts`). Selectors prefixed `sd-`.
- No `any`; narrow `unknown`. No business logic in templates (use `computed()`). No direct DOM access; no `innerHTML` except via a sanitizing pipe.
- No magic strings: routes, roles, storage keys, SQLite tables, hub methods, deep-link paths are constants.
- `ios/` and `android/` change only for configuration (deep links, permissions, icons, splash).
- Crash reporting or telemetry needs an ADR.
- Every feature ships with tests. Test names: `should <expected> when <condition>`. Never skip or disable failing tests.

## Commands

```bash
npm ci                    # install
npm start                 # ng serve --port 3001
npm run api:generate      # regenerate API client from the running backend (commit result)
npm test                  # unit + component
npm run e2e               # Playwright, mobile viewport
npm run lint              # angular-eslint
npm run format:check      # prettier --check
npm run build             # production web build
npx cap sync              # copy build + plugins into ios/ and android/
npx cap run android|ios   # run on emulator/device (iOS needs macOS + Xcode)
```

Before finishing a change: `npm run lint`, `npm test`, `npm run build`, `npx cap sync`.

## Don't

- Build login/sign-up/password screens or run Keycloak login inside the WebView.
- Add setup, import, heats editing, printing, staff, billing or Super Admin features.
- Add Ionic UI, NgModules, `*ngIf`/`*ngFor`, NgRx, Tailwind, Bootstrap or vendor telemetry SDKs without approval.
- Edit generated code in `core/api/`.
- Disable or skip failing tests to make a build pass.
