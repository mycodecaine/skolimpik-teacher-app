# SportsDay Cloud Teacher App: Requirements

> Version: v1 (draft) · Platforms: iOS and Android · Date: 7 Dec 2026
> Builds on: `sports-day-saas-mvp1-requirements.md` (web MVP1). FR numbers like FR-9.1 refer to that document.

## 1. Overview

### 1.1 Problem
On Sports Day, teachers stand at the track or field with a phone. They need to know which events are theirs, see who is in each heat, and record results quickly and reliably, often with weak mobile signal. The web app's result entry works in a phone browser (FR-9.1), but browsers lose state when the phone locks or the tab is closed, need the address to be found and bookmarked, and can't send notifications.

### 1.2 Goal
A small, dependable app for school staff on the day: **sign in once, see my events, enter results, never lose one.**

### 1.3 Users

| Role | In the app |
|---|---|
| Teacher (`teacher`) | Sees and enters results for **assigned events only** |
| School Admin (`school_admin`) | Same screens, but sees **every event** in the programme |
| Super Admin, new sign-ups without a school | Not supported. Shown a message pointing them to the web app |

### 1.4 Not the web app
Setup, student import, houses, categories, events, registration, heats editing, schedule editing, print centre, staff invites, live-page settings, YouTube, records management, billing and the Super Admin panel all **stay in the web app**.

---

## 2. Functional Requirements

### 2.1 Sign in & account (TA-1)
- **TA-1.1** Sign in through Keycloak in the phone's system browser (email/password or Google), returning to the app automatically.
- **TA-1.2** Stay signed in between app launches (refresh token in secure storage) until sign-out or the session expires on the server.
- **TA-1.3** Users without a `school_id`, or without the `teacher` or `school_admin` role, see an explanation and a sign-out button. No onboarding in the app.
- **TA-1.4** Sign out from Settings. If results are waiting to upload, warn first. Signing out removes all school and student data from the phone.
- **TA-1.5** Password reset, registration and account changes happen on Keycloak / the web app, not in the app.

### 2.2 Sports Day & my events (TA-2)
- **TA-2.1** After sign-in, open today's Sports Day automatically if there is exactly one. Otherwise show a list (newest first) to choose from.
- **TA-2.2** "My events" lists the teacher's assigned events (`/my-events`), grouped by time, showing name, category, gender, scheduled time and progress (results recorded / entries).
- **TA-2.3** School admins see all events from the programme, with a filter for "Assigned to me".
- **TA-2.4** Events that are complete (all results recorded) or approved are clearly marked.
- **TA-2.5** Pull to refresh. Data also refreshes when the app comes back to the foreground.

### 2.3 Heats & start lists (TA-3)
- **TA-3.1** For an event, show its heats (and finals) with lanes or order, student display name, house (house-chip colour) and bib number.
- **TA-3.2** Start lists are cached on the phone so they stay viewable offline once opened.
- **TA-3.3** Only the fields shown are stored. No date of birth, IC/student ID number or class.

### 2.4 Result entry (TA-4), core
- **TA-4.1** Enter a result per lane/entry: time `mm:ss.00` for track events, metres for field events (FR-9.2).
- **TA-4.2** DNS, DNF and DQ as large toggle buttons (FR-9.3).
- **TA-4.3** Each result saves on its own as soon as it is complete (no single "submit all" that can fail as a whole).
- **TA-4.4** Each row shows **Saved**, **Saving…**, **Not saved – retrying** or **Needs attention** (with the server's reason).
- **TA-4.5** Placings and points are calculated by the server (FR-9.4) and shown after saving.
- **TA-4.6** Results already approved by a School Admin (FR-9.5) are read-only, with a note saying so.
- **TA-4.7** If someone else changes a result while the teacher has an unsaved edit for it, keep the teacher's edit and show "Changed by someone else" so they can decide.
- **TA-4.8** Haptic confirmation on save; the screen stays awake while a heat is open.
- **TA-4.9** Usable with one hand: large targets (≥ 48 dp), primary actions at the bottom of the screen, numeric keypad.

### 2.5 Offline & sync (TA-5), core
- **TA-5.1** Results typed while offline are kept on the phone and sent automatically when the connection returns.
- **TA-5.2** Unsent results survive the app being closed, the phone restarting and the session expiring.
- **TA-5.3** Every submission carries an `Idempotency-Key` that's reused on retries, so a result is never recorded twice.
- **TA-5.4** A badge shows how many results are waiting to upload; Settings lists them.
- **TA-5.5** Unsent results are only uploaded for the same user and school that typed them.
- **TA-5.6** A banner shows when the phone is offline.

### 2.6 Schedule (TA-6)
- **TA-6.1** Today's programme in time order, with the teacher's own events highlighted and a "Next up" card.
- **TA-6.2** Times shown in the school's time zone, not the phone's.

### 2.7 Leaderboard (TA-7)
- **TA-7.1** Read-only house points leaderboard, updating live (same data as the public live page, FR-10.2).
- **TA-7.2** Shows new school records when they happen (FR-10.4).

### 2.8 Notifications (TA-8): v1.1, needs backend work
- **TA-8.1** "Your event starts in 10 minutes" reminder for assigned events.
- **TA-8.2** Notice when a School Admin assigns or unassigns an event to the teacher.
- **TA-8.3** Notifications contain event names and times only, never student names.
- **TA-8.4** Users can turn notifications off in Settings and in the phone's settings.

### 2.9 Settings (TA-9)
- **TA-9.1** Shows signed-in name, email, school and role.
- **TA-9.2** Pending uploads list, with "Retry now".
- **TA-9.3** App version and a "Copy diagnostics" action (IDs, versions, connection state: no personal data).
- **TA-9.4** Sign out.

---

## 3. Non-Functional Requirements

| Area | Requirement |
|---|---|
| **Platforms** | iOS 16+ and Android 8.0 (API 26)+, phones first; usable on small tablets |
| **Reliability** | No result lost once typed: 100% of drafts either uploaded or still listed as pending after kill/restart/offline |
| **Speed** | Cold start to "My events" in under 3 s on a mid-range Android phone with cached data; a saved result reaches the live page within 5 s when online (same as web NFR) |
| **Offline** | All of TA-3 and TA-4 work offline for start lists already opened |
| **Security** | OIDC + PKCE in the system browser; refresh token in Keychain / Keystore only; no tokens in logs or storage; TLS only (no cleartext traffic in release builds) |
| **Privacy (PDPA)** | Store only the student fields shown (display name, house, bib, lane, result), in an encrypted on-device database. Never date of birth, IC/student ID or class. Wipe on sign-out, on a change of user or school, and 7 days after the Sports Day. Notifications and logs contain no student names |
| **Accessibility** | WCAG 2.2 AA; VoiceOver and TalkBack; font scaling to 200%; readable in sunlight |
| **Language** | English for v1; text prepared for Bahasa Melayu and Chinese |
| **App size** | Under 30 MB download |
| **Store compliance** | Privacy policy URL; accurate App Store privacy labels and Google Play data-safety form |

---

## 4. Out of Scope for v1

- Everything listed in section 1.4 (stays in the web app).
- Result **approval** by School Admins (FR-9.5): web only for v1; candidate for v1.1.
- Photo / video capture, timing hardware integration, start-gun or photo-finish features.
- Parent or student accounts.
- Tablet-specific layouts, offline sign-in, multiple schools per user.
- Push notifications (TA-8) until the backend supports them (v1.1).

---

## 5. Backend & Infrastructure Changes Needed

| Change | Where | For |
|---|---|---|
| New Keycloak client `sportsday-teacher-app` (public, PKCE S256, `offline_access`); redirect URIs `<bundle-id>:/callback`, `<bundle-id>:/logout` and the dev URL `http://localhost:3001/*`; web origins `capacitor://localhost`, `https://localhost`, `http://localhost:3001` | `skolimpik-api/deploy/keycloak` realm export | TA-1 |
| API audience mapper (`sportsday-api`) on the new client | Keycloak | TA-1 |
| Add `capacitor://localhost`, `https://localhost`, `http://localhost:3001` to `Cors:AllowedOrigins` (per environment) | `skolimpik-api` appsettings | All |
| Confirm the result `PUT` honours `Idempotency-Key` for retries up to at least 24 h | `skolimpik-api` | TA-5.3 |
| Document SignalR server→client message names and shapes | `backend-api-contract.md` | TA-4.7, TA-7 |
| Teacher-friendly access to the leaderboard without a public slug (or expose the slug on the Sports Day response) | `skolimpik-api` | TA-7 |
| Device token registration (`POST/DELETE /api/v1/me/devices`), FCM + APNs sending, event-start reminder job | `skolimpik-api` | TA-8 (v1.1) |

---

## 6. Key Screens

1. Welcome / Sign in
2. Not available (no school or role)
3. Choose Sports Day
4. My events (home)
5. Event → heats list
6. Heat start list + result entry
7. Schedule
8. Leaderboard
9. Settings (incl. pending uploads)

---

## 7. Release Plan (Estimate)

| Phase | Scope | Duration |
|---|---|---|
| 0. Foundations | Repo, Capacitor, theme, auth with deep link, config per environment, CI, ADRs | 1 week |
| 1. Core | TA-1, TA-2, TA-3, TA-4, TA-5, TA-9 | 3 weeks |
| 2. Nice-to-have | TA-6, TA-7 | 1 week |
| 3. Beta | TestFlight + Google Play internal testing with 1–2 pilot schools on a real Sports Day | 2 weeks |
| 4. v1.1 | TA-8 notifications, approvals | 2 weeks |

---

## 8. Success Criteria

- Pilot schools record **all** results for their Sports Day through the app or web with **zero lost results**.
- At least 80% of results at pilot schools are entered through the app.
- Teachers can enter a heat's results in under 1 minute after the race.
- Crash-free sessions ≥ 99.5% during the pilot.

---

## 9. Decisions to Record as ADRs

1. `0001-stack.md`: Angular + Capacitor with Material 3 (no Ionic UI), same Angular major as the web app.
2. `0002-auth-system-browser.md`: system-browser OIDC, custom scheme vs App Links / Universal Links, token storage.
3. `0003-offline-storage.md`: SQLite outbox and cache, retention and wipe rules.
4. `0004-secure-storage-plugin.md`: which Keychain/Keystore plugin.
5. `0005-ios-build.md`: local Mac vs cloud Mac CI for iOS builds and signing.
6. `0006-code-sharing.md`: copy vs shared package for theme, pipes and house-chip.
