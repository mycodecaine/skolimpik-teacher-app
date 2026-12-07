# Talking to the API

Read before adding a store, an endpoint call, an interceptor, or error handling.

- `apiBaseUrl`, Keycloak authority and client id come from `app-config.json`, bundled per environment (dev, staging, prod) at build time by a Capacitor/Angular build configuration. A device can't change it at runtime.
- Regenerate the client after backend changes: `npm run api:generate`. Commit the result. Never edit `core/api/` by hand.
- **Finding things in the generated client:** grep for the operation or type name you need; don't read `core/api/` wholesale (it's large).

## Endpoints this app uses

Check OpenAPI (`/openapi/v1.json`) for exact shapes.

| Use | Endpoint |
|---|---|
| Sports Days list / detail | `GET /api/v1/sports-days`, `GET /api/v1/sports-days/{sportsDayId}` |
| Teacher's assigned events | `GET /api/v1/sports-days/{sportsDayId}/my-events` |
| Full programme (admin, schedule) | `GET /api/v1/sports-days/{sportsDayId}/programme` |
| Heats and lanes for an event | `GET /api/v1/sports-days/{sportsDayId}/events/{eventId}/heats` |
| Save one result | `PUT /api/v1/sports-days/{sportsDayId}/events/{eventId}/heats/entries/{entryId}/result` with `Idempotency-Key` |
| Recent changes (catch-up) | `GET /api/v1/sports-days/{sportsDayId}/events/{eventId}/heats/result-changes` |
| House leaderboard | Public live endpoints under `/api/v1/public/live/{publicSlug}` (anonymous) |

If a feature needs an endpoint that isn't in OpenAPI yet, **stop and say so**. Don't fake it with mocks in production code.

## Errors (RFC 9457 ProblemDetails → typed `ApiError`, same rules as the web app)

- 400 with `errors` → field errors on the form. Otherwise show `detail`.
- 401 → see `auth.md` (session expiry). 403 → "You're not assigned to this event" state. 404 → not-found state. 409 → show `detail` (e.g. heat already approved).
- 5xx / network / timeout → **transient**: keep the draft and retry from the outbox (`offline-sync.md`).
- Never show stack traces or response bodies. The backend `code` goes to the debug log only.

## Dates

Dates arrive in UTC; show them in the school's time zone (default `Asia/Kuala_Lumpur`) with the shared pipe, **not** the phone's time zone.

## CORS

Requests come from the WebView origin: `capacitor://localhost` (iOS) and `https://localhost` (Android). The API's `Cors:AllowedOrigins` and the Keycloak client's web origins must include them. Don't work around CORS with `CapacitorHttp` without an ADR.

## Local backend

In `skolimpik-api`: `docker compose up -d` then `dotnet run --project src/SportsDay.Api` (API on :5086). A phone can't reach `localhost` on your PC: use the PC's LAN IP in the dev `app-config.json`, and add it to API CORS and Keycloak.
