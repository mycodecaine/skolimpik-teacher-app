# ADR 0003: Offline storage, outbox and data retention

- Status: Proposed
- Date: 2026-12-07

## Context

The app's most important promise is that a result a teacher typed is never lost (TA-5), even if the phone has no signal, the app is killed, the phone restarts or the session expires. Teachers should also be able to view a start list they opened earlier while offline (TA-3.2).

The web app keeps drafts in `sessionStorage`, holding IDs, status, mark and the `Idempotency-Key` but never a name. That works in a browser tab. On a phone it doesn't: the OS can kill the app at any time, and WebView storage (`localStorage`, IndexedDB) can be evicted by iOS under storage pressure.

Start lists contain student names, so caching them on a phone is personal data on a device and falls under PDPA.

## Decision

1. **SQLite through `@capacitor-community/sqlite`** for drafts, the outbox and cached start lists. It lives in app-private native storage, not WebView storage.
2. **Encrypted database.** Use the plugin's encryption (SQLCipher), with the passphrase generated on first launch and held by the plugin's secure store (Keychain/Keystore). This keeps cached names protected even on a rooted or backed-up device.
3. **Tables** (names as constants in `core/storage`):
   - `result_draft`: `entry_id` (PK), `sports_day_id`, `event_id`, `heat_id`, `status`, `mark`, `idempotency_key`, `state` (`pending` | `sending` | `needs_attention`), `last_error_code`, `last_error_detail`, `attempts`, `updated_at`, `user_sub`, `school_id`. **No student names.**
   - `cached_heat`: heat and lane data needed by the screen only: `heat_id`, `event_id`, `sports_day_id`, lane/order, `entry_id`, student display name, house id/name/colour, bib, `cached_at`, `user_sub`, `school_id`. **No date of birth, IC/student ID or class**, even if the API returns them.
   - `meta`: schema version, last wipe time.
4. **Migrations** are numbered and run at startup before anything reads the database.
5. **Outbox rules:** a draft is written to SQLite **before** the request is sent, and deleted only after the server confirms (2xx). Retries reuse the same `Idempotency-Key`; editing the value writes a new key. Backoff is exponential with jitter, 2 s to 60 s, reset when the network comes back (`@capacitor/network`) or the app resumes. Transient errors (network, timeout, 5xx, 429) are retried. Permanent errors (400, 403, 404, 409) move the draft to `needs_attention` with the server's `detail`.
6. **Identity check:** the outbox only sends drafts whose `user_sub` and `school_id` match the signed-in user.
7. **Wipe** all tables (and secure storage, and Preferences) on sign-out, when a different `sub` or `school_id` signs in, and remove cached Sports Days 7 days after their date. Signing out with pending drafts asks for confirmation first.
8. **Web fallback:** in the browser (`ng serve`, tests) the storage service uses an in-memory implementation behind the same interface. We don't add a browser SQLite emulator such as `jeep-sqlite` unless dev work needs persistence across reloads.
9. `@capacitor/preferences` holds only small non-sensitive settings (e.g. last selected Sports Day ID). It never holds tokens or student data.

## Alternatives considered

- **IndexedDB / localStorage in the WebView.** No extra plugin, and the same code as the web app, but iOS can evict WebView storage and it isn't encrypted. Too risky for "never lose a result". Rejected.
- **`@capacitor/preferences` for drafts.** Native and persistent, but key-value only. Querying, ordering and state changes for a growing queue get awkward, and it isn't encrypted. Rejected for drafts; kept for settings.
- **Unencrypted SQLite.** Simpler and the files are still app-private, but device backups and rooted devices could expose cached student names. Encryption is cheap here. Rejected.
- **No start-list cache** (names in memory only). Smallest privacy footprint, but a teacher who reopens the app offline sees nothing next to their unsaved results. Rejected. Drafts alone (IDs only) are enough to upload, but not to show the teacher what they typed.

## Consequences

- One community plugin carries the most critical data. Pin its version, check it supports each new Capacitor major before upgrading, and cover the storage service with tests against the in-memory implementation.
- The database must be migrated carefully. Losing drafts in a bad migration breaks the app's main promise, so migrations get unit tests and a device test with pending drafts.
- Encryption adds a small start-up cost. Measure it against the 3-second cold start target.
- Privacy labels for the stores must say that student names are stored on the device, encrypted, and removed on sign-out and after the event.
- The backend must keep idempotency keys for at least 24 hours, so a result typed offline in the morning and sent later is still recognised as a retry (requirements section 5).
