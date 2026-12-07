# Testing Requirements

Read before writing or running tests.

| Type | What to test |
|---|---|
| Unit (Vitest) | Outbox (retry, backoff, idempotency key reuse, permanent vs transient errors), drafts store, wipe-on-logout, guards, claims parsing, interceptors, ProblemDetails mapping, pipes |
| Component | Pages with mocked stores/API (`HttpTestingController`): result entry states (Saved / Saving / retrying / Needs attention), offline banner, role-based event lists |
| E2E (Playwright, mobile viewport) | Sign in, pick Sports Day, enter results for a heat, go offline mid-heat and come back, app restart with pending drafts |
| Device smoke test (manual, before each release) | Real iPhone and Android phone: login + deep link return, airplane-mode entry, kill and reopen with pending drafts, push (when added), VoiceOver/TalkBack on result entry |

- Native plugins are faked through their `core/native/*` wrappers in unit and e2e tests (fakes in `src/testing/`). Never call real plugins in tests.
- E2E runs against `ng serve` (:3001) in a mobile viewport and needs the backend stack.
- Test names: `should <expected> when <condition>`.
- Every feature ships with tests. Never disable or skip failing tests to make a build pass.
- Keep output small: prefer a compact reporter and report only failures (e.g. `npm test -- --reporter=dot`).
