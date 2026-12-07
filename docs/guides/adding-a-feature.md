# How to Add a Feature (Checklist)

1. Check it's in `docs/teacher-app-requirements.md`. If not, it probably belongs in the web app. Ask.
2. Find the endpoints in OpenAPI. If one is missing, stop and say so (`api.md`).
3. `npm run api:generate`.
4. Add `features/<area>/data/<area>.store.ts` (signals) wrapping the API client.
5. Add pages and presentational components; wire lazy routes + guards.
6. Decide the offline behaviour: what's cached, what's queued, what the user sees when offline (`offline-sync.md`).
7. Map ProblemDetails; add loading, empty, offline and error states.
8. Apply theme tokens; check 360 px width, large text, VoiceOver/TalkBack (`ui.md`).
9. Tests: unit + component; e2e for critical flows (`testing.md`).
10. `npm run lint`, `npm test`, `npm run build`, `npx cap sync` before finishing.
