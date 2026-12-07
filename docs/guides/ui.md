# UI, Theme & Accessibility

Read before building or styling a screen. Tokens and palette: `docs/theme.md`.

- Use the "Track Day" theme. Copy `src/styles/` from the web app. Use `var(--mat-sys-*)` and `--sd-*` tokens; never hard-code colours.
- House colours are data. Show them with `shared/ui/house-chip` (it picks a readable text colour).
- Angular Material 3 + CDK only. No Ionic UI components.

## Mobile-first, one hand, outdoors

- Touch targets ≥ 48×48 dp; primary actions within thumb reach (bottom of the screen).
- Time input `mm:ss.00` with a numeric keypad (`inputmode="decimal"`); distances and heights in metres.
- DNS / DNF / DQ as large toggle buttons.
- High contrast that's readable in direct sunlight. Support light and dark mode.
- Respect safe areas (notch, home indicator) with `env(safe-area-inset-*)`.
- Light haptic feedback on save, stronger on error (through `core/native/haptics`).
- Keep the screen awake during result entry (when the keep-awake plugin is approved).
- Smallest supported width: 360 px. Also check large phones and small tablets.

## Accessibility (WCAG 2.2 AA)

Contrast, visible focus, screen readers (VoiceOver and TalkBack), `aria-live="polite"` for sync status and live updates, and Dynamic Type / font scaling up to 200% without clipping. Sync states need an icon and text, not colour alone.

## i18n

English only for v1, but put user-facing text in templates with `i18n` attributes, ready for Bahasa Melayu and Chinese.
