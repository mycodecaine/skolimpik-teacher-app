# Suggested changes to `skolimpik-fe/docs/sports-day-saas-mvp1-requirements.md`

Only needed once the Teacher App is approved. These are doc changes; nothing in the web app's code changes.

## Section 5 "Out of Scope for MVP1": replace

```
- Native mobile apps (iOS/Android)
```

with

```
- Native mobile apps for admins, parents or students. A focused **Teacher App** (iOS/Android)
  is planned after MVP1 in a separate repo; see section 12.
```

## Add a new section at the end

```
## 12. After MVP1: Teacher App (iOS & Android)

A separate mobile app (repo `skolimpik-teacher`) for teachers and school admins on the day:
sign in, see assigned events, view start lists, enter results offline-safe, see the schedule
and the house leaderboard. It uses the same backend, Keycloak realm and theme. Setup, imports,
heats editing, printing, staff and billing stay in this web app.

Requirements: `skolimpik-teacher/docs/teacher-app-requirements.md`.
```
