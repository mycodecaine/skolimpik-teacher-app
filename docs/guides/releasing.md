# Releases

Read when preparing a store build. iOS build decision: `docs/adr/0005-ios-build.md`.

- Bundle IDs, signing keys and store accounts are **not** stored in this repo. Signing secrets live in CI secrets only.
- Versioning: semantic version in `package.json`; native build numbers increase on every store upload.
- iOS builds need macOS (local Mac or a cloud Mac CI service, chosen in an ADR).
- Store listings must include a privacy policy URL and accurate data-safety / privacy labels (name and email for login; student names shown, not collected by the device).
- Run the manual device smoke test in `testing.md` before each release.
