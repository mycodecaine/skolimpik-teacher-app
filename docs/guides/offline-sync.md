# Offline & Sync (the most important part of this app)

Read before touching `core/sync`, `core/storage`, result entry, cached start lists, or sign-out. Rationale: `docs/adr/0003-offline-storage.md`.

Sports Day happens on a field with weak signal. **A result a teacher typed must never be lost**, even if the app is killed, the phone restarts or the session expires.

## Drafts & outbox

- Drafts and outbox live in SQLite, not in memory, `sessionStorage` or `localStorage` (the WebView may clear those). The database is encrypted (SQLCipher, passphrase in Keychain/Keystore).
- A draft holds **IDs, status and mark only**: `sportsDayId`, `eventId`, `heatId`, `entryId`, `status`, `mark`, `idempotencyKey`, `updatedAt`, `userSub`, `schoolId`. **Never a student name.**
- Persist the draft **before** sending; remove it only after the server confirms.
- Every logical submission gets a UUID v4 `Idempotency-Key`, **reused on every retry**. Editing the value creates a new key.

## Retry

- Exponential backoff plus jitter (for example 2s → 60s max). Retry straight away when `@capacitor/network` reports the connection is back, or when the app resumes.
- Transient errors (network, timeout, 5xx, 429) → retry. Permanent errors (400, 403, 404, 409) → stop, keep the draft, mark it "Needs attention" and show the server's `detail`.
- On 401: keep the queue; resume only if the same `sub` and `school_id` sign back in (`auth.md`).

## What the user sees

- Each row shows its state: **Saved** / **Saving…** / **Not saved – retrying** / **Needs attention**. A global badge shows the number of pending uploads. Settings lists them.
- Signing out with pending uploads asks first: "3 results haven't been sent yet. Sign out anyway?" Signing out wipes them.

## Cached start lists

May be stored in SQLite (heats, lanes, names, houses, bibs) so a teacher can still see the heat offline. Store only the fields the screen shows. **Never** date of birth, IC/student ID number or other fields the screen doesn't need, even if the API returns them.

## Wipe all local data (SQLite, secure storage, Preferences) on

- sign-out,
- a different `sub` or `school_id` signing in,
- cached Sports Days older than 7 days after their date.
