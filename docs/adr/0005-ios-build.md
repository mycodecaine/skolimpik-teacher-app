# ADR 0005: Building, signing and releasing the apps

- Status: Proposed
- Date: 2026-12-07

## Context

Android apps can be built on any OS. iOS apps can only be built and signed with Xcode on macOS. The team develops on Windows. The web app already uses GitHub Actions for lint, test, build and e2e.

We need:
- repeatable builds for both platforms
- signing keys and store credentials kept out of the repo
- test builds for pilot schools (TestFlight, Google Play internal testing) before each Sports Day season

## Decision

1. **GitHub Actions for both platforms.**
   - `ci.yml` (every PR, Ubuntu runner): lint, unit tests, web build, `npx cap sync`, Android debug build.
   - `release-android.yml` (manual or on tag, Ubuntu runner): signed AAB → Google Play internal testing track.
   - `release-ios.yml` (manual or on tag, **macOS runner**): signed IPA → TestFlight.
2. **fastlane** in each native project for signing, building and uploading (`fastlane/` folders committed, no secrets).
3. **Secrets in GitHub Actions secrets only:** Android upload keystore (base64) and passwords, App Store Connect API key, iOS distribution certificate and provisioning profile (or fastlane `match` with a private certificates repo, decided when setting up). Never in the repo, never in logs.
4. **Google Play App Signing** on, so Google holds the app signing key and we only hold the upload key (which can be reset if lost).
5. **Versioning:** `package.json` semantic version drives the user-visible version. Build numbers come from the CI run number, so every upload is higher than the last.
6. **Local iOS work** (simulator, debugging on a device) needs a Mac when it's really needed. Day-to-day development happens in the browser and on Android from Windows.
7. **Accounts:** Apple Developer Program (organisation account, so the app is published under the company name) and a Google Play developer account, both owned by the company, not a person.

## Alternatives considered

- **Codemagic or Bitrise** (mobile CI services). Good Capacitor support and easy signing, but a second CI system with its own billing next to GitHub Actions. Fallback if macOS runner minutes on GitHub get too expensive.
- **Building iOS on a local Mac only.** No CI cost, but tied to one machine and one person, and not repeatable. Rejected for releases; fine for debugging.
- **Manual uploads through Xcode and Play Console.** Fine for the very first upload, but error-prone after that. Rejected.

## Consequences

- macOS runners cost more per minute than Linux. iOS builds run only for releases and on demand, not on every PR.
- The first iOS release still needs some manual steps in App Store Connect (app record, privacy labels, review notes with a test account).
- Reviewers need a **test account** (a demo school with a teacher user and a demo Sports Day) to sign in during app review. Plan this in the API environment used for review.
- The privacy policy and store data-safety answers must match ADR 0003 (names stored on device, encrypted, wiped after the event).
