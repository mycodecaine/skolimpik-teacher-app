# Theme: "Track Day"

A design system for a school sports app. It should feel energetic and athletic (stadium, running track, scoreboard), while staying clean and readable for teachers, parents and older relatives on phones and projectors.

## 1. Colour palette

| Role | Token | Light | Dark | Use |
|---|---|---|---|---|
| Primary | `--sd-navy` | `#0B2545` | `#8DB3E2` | App bar, primary buttons, headings |
| Accent | `--sd-track-orange` | `#F26419` | `#FF8A4C` | Calls to action, "Live" badge, active lane, focus highlights |
| Secondary | `--sd-field-green` | `#2E7D32` | `#66BB6A` | Success, "Saved", qualified for final |
| Surface | `--sd-surface` | `#F7F9FC` | `#0E1621` | Page background |
| Surface container | `--sd-surface-container` | `#FFFFFF` | `#16212F` | Cards, tables |
| Text | `--sd-on-surface` | `#13202E` | `#E6EDF5` | Body text |
| Muted text | `--sd-on-surface-variant` | `#5A6B7D` | `#9FB0C2` | Secondary labels |
| Error | `--sd-error` | `#C62828` | `#EF9A9A` | Validation errors, DQ |
| Warning | `--sd-warning` | `#F9A825` | `#FFD54F` | Clashes, plan limits |
| Gold | `--sd-gold` | `#D4AF37` | same | 1st place |
| Silver | `--sd-silver` | `#A7A9AC` | same | 2nd place |
| Bronze | `--sd-bronze` | `#CD7F32` | same | 3rd place |
| Record | `--sd-record` | `#7B1FA2` | `#CE93D8` | New school record highlight (FR-10.4) |

Status chips: DNS = muted grey outline, DNF = warning outline, DQ = error filled.

### House colours

House colours come **from the API** (each school chooses them). Never hard-code Red/Blue/Green/Yellow. The `sd-house-chip` component:
- Uses the house colour as background, and picks black or white text by WCAG contrast (relative luminance).
- Adds the house name as text (colour alone never carries meaning).
- Leaderboard bars use the house colour with a 1px `--sd-on-surface` outline so pale colours (yellow, white) stay visible.

### School colour scheme (Pro)

A Pro school can pick two colours for its **public live page and big screen only**: Primary and Accent (`GET/PUT/DELETE /schools/{id}/live-colour-scheme`, settings dialog under a Sports Day card's menu → "Live page colours"). The layout, fonts, spacing, motifs and every other colour stay the same.

`shared/utils/live-colour-scheme.ts` (`liveColourTokens`) turns the pair into token overrides. The live and big-screen page hosts bind them as inline custom properties, so they never reach the signed-in app.

| School picks | Overrides | Derived |
|---|---|---|
| Primary | `--sd-navy-band`, `--sd-navy` | `--sd-on-navy-band` and `--sd-on-navy`: black or white by contrast. Dark variant of `--sd-navy` = Primary mixed with 55% white |
| Accent | `--sd-track-orange`, `--sd-focus-ring` | `--sd-on-track-orange`: black or white by contrast. Dark variant = Accent mixed with 20% white |

**Fixed (never customisable):** surfaces and text, gold/silver/bronze, record purple, error/warning/success, and house colours. Medals stay medals and DQ stays red.

Contrast rules (checked in the dialog and enforced by the API): Primary ≥ 4.5:1 and Accent ≥ 3:1 against white. Saved colours show only while the plan includes custom branding; after a downgrade or expiry the pages fall back to the defaults on their next load, and the saved colours return on renewal. Changes reach open pages through the `ColourSchemeChanged` hub message.

Live components must read colours only through `--sd-*` tokens (never `--mat-sys-*` or hex values), or they will not follow the school's scheme.

## 2. Typography

| Use | Font | Weight | Notes |
|---|---|---|---|
| Display / headings / scoreboard numbers | **Barlow Condensed** | 600–700 | Athletic, condensed, fits long event names |
| Body, forms, tables | **Inter** | 400–600 | High legibility on phones |
| Times, distances, points | Inter with `font-variant-numeric: tabular-nums` | 600 | Numbers line up in result tables |

Load from Google Fonts (`display=swap`) or self-host. Scale (rem): display 3, h1 2.25, h2 1.75, h3 1.375, body 1, small 0.875.

## 3. Angular Material 3 setup

`src/styles/_theme.scss`:

```scss
@use '@angular/material' as mat;

html {
  color-scheme: light dark;
  @include mat.theme((
    color: (
      primary: mat.$azure-palette,      // replace with generated navy palette, see below
      tertiary: mat.$orange-palette,    // track orange accent
    ),
    typography: (
      brand-family: 'Barlow Condensed',
      plain-family: 'Inter',
    ),
    density: 0,
  ));
}
```

Generate custom navy/orange palettes from the hex values above with `ng generate @angular/material:theme-color` (primary `#0B2545`, tertiary `#F26419`, neutral `#5A6B7D`) and use the generated `_theme-colors.scss` instead of the built-in palettes. Expose our `--sd-*` tokens in `src/styles/_tokens.scss` and use `var(--mat-sys-*)` for Material roles.

Shape: medium corner radius (12px cards, 24px pill buttons, chips fully rounded). Elevation: flat cards with a subtle border instead of heavy shadows.

## 4. Motifs

- **Lane stripes:** thin repeating horizontal lines (track lanes) as a subtle background on the hero of the dashboard and the live page header. Keep opacity ≤ 8%.
- **Lane numbers:** shown in a rounded square, like lane markers on a track.
- **Medals:** small gold/silver/bronze circles next to 1st–3rd.
- **Live badge:** orange pill with a pulsing dot (respect `prefers-reduced-motion`).

## 5. Screen guidance

| Screen | Guidance |
|---|---|
| Result entry (mobile) | Full-width cards per lane, 56px inputs, big DNS/DNF/DQ toggles, sticky "Save heat" button, clear save status |
| Heats & lanes | Lane grid with drag-drop (CDK), house colours on each athlete, keyboard "move up/down" alternative |
| Leaderboard (live) | House bars sorted by points, animated reorder (≤ 300ms), points in Barlow Condensed |
| Big-screen mode | Dark theme forced, type scale ×2, no controls, 16:9 layout: leaderboard left, latest results + video right |
| Print centre | Material cards per document type with a preview thumbnail; PDFs come from the API |

### Page anatomy (every signed-in screen)

Every page uses the same frame so the product reads as one system. Do not restyle these per page.

1. **Header band:** `<sd-page-header>` (`shared/ui/page-header`). White band, lane stripes, bottom border. Contents in this order:
   - Back link (`[backLink]` + `backLabel`) on pages below another page (Events → Heats).
   - Eyebrow `p.sd-page-header__eyebrow`: the Sports Day name on Sports Day pages, otherwise the area (`Setup`, `Super Admin`, `Get started`).
   - `h1` title. Event pages put the gender pill (`.sd-gender-pill`) inside `h1.sd-event-title`.
   - Lead `p.sd-page-header__lead`: one or two sentences, max 64ch. Extra facts go in `.sd-page-header__meta`.
   - Actions `div.sd-page-header__actions`: at most one orange CTA plus secondary (stroked/text) buttons. On phones they drop under the text and fill the width.
2. **Body:** `<section class="sd-page">`. Single-column screens add `sd-page--narrow` to the body **and** `narrow` to the header so their left edges line up.
3. **Inside the body:** `.sd-progress-slot` (takes no space; the bar floats just above the content it refreshes, so every body starts 24px under the header), `.sd-skeleton` (shimmer placeholder; the page sets only its height), `.sd-count` ("12 houses"), `.sd-section-title` + `.sd-section-lead` for sub-sections, `sd-empty-state` inside an outlined `mat-card` for empty, error and not-found states.
4. **Primary action:** `mat-flat-button.sd-cta` (track orange, navy text, 48px). One per view; everything else is stroked or text.

The public live page and big-screen mode keep their own scoreboard layout and do not use the page header.

## 6. Accessibility

- All text/background pairs meet WCAG 2.2 AA (4.5:1 body, 3:1 large text). Orange `#F26419` on white is for large text, icons and fills; use navy text on orange buttons where needed and verify contrast.
- Never rely on colour alone: house names, medal labels and status text always present.
- Visible focus ring: 2px `--sd-track-orange` outline with 2px offset.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`.

## 7. Keycloak login theme

The Keycloakify theme in `keycloak-theme/` reuses these tokens and fonts so the Keycloak login and register pages look like part of the app: navy header with the SportsDay logo, white card, orange primary button, lane-stripe background.
