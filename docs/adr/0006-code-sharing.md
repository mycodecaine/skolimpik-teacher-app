# ADR 0006: Sharing code with the web app

- Status: Proposed
- Date: 2026-12-07

## Context

The Teacher App and the web app (`skolimpik-fe`) are separate repos but use the same Angular major, theme, API and patterns. Some code is useful in both:

| Code | In `skolimpik-fe` |
|---|---|
| Theme | `src/styles/` (`_theme.scss`, `_tokens.scss`, `_typography.scss`), `docs/theme.md` |
| House chip | `shared/ui/house-chip` |
| Pipes | race-time, distance, initials, school-time-zone date |
| Result mark parsing | `features/results-entry/data/result-mark.ts` |
| Errors | ProblemDetails model and `ApiError` mapping in `core/errors` |
| Auth | claims parsing (`core/auth/claims.ts`), role constants |
| HTTP | idempotency context/interceptor |
| API client | generated from the same OpenAPI document |

Options are to copy it, publish a shared package, or merge the repos.

## Decision

1. **Copy for v1.** Copy the files above into the same places in this repo (`src/styles/`, `shared/`, `core/`), with their tests. Add a header comment to each copied file: `Copied from skolimpik-fe/<path>. Keep in step.`
2. **Generate the API client in each repo** from the same OpenAPI document with `ng-openapi-gen`. Don't copy generated code between repos.
3. **Keep a list** of copied files in `docs/shared-with-web.md`, with the `skolimpik-fe` commit they were copied from. Check the list when either side changes one of them.
4. **Revisit** this ADR and move to a shared package when any of these happens:
   - more than about 10 files are kept in step, or
   - a copied file has been changed in both repos more than twice in a quarter, or
   - a third app needs the same code.

   The likely next step is a private npm package (`@sportsday/shared`, built with ng-packagr and published to GitHub Packages) holding the theme, shared UI, pipes and error mapping.

## Alternatives considered

- **Shared npm package now.** No drift, but needs a library build, versioning, publishing and an extra release step for every small change while both apps are still moving fast. Too much overhead for v1.
- **Git submodule.** Shares source without publishing, but submodules are easy to get wrong (detached heads, forgotten updates) and break `ng` tooling assumptions. Rejected.
- **Merge into one repo (monorepo).** Easiest sharing, but the decision was to keep the mobile app separate, so it doesn't affect the web app's agents, CI and releases. Rejected for now. Could be revisited together with the shared-package option.

## Consequences

- Fast start: the app gets a working theme, pipes and error handling on day one.
- Copies can drift. Mitigation: the shared-files list, header comments, and running the copied tests in both repos.
- A theme change in the web app (`docs/theme.md`, `src/styles/`) must be copied here too. Agents in both repos should mention it when they touch those files.
