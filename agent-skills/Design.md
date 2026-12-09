---
version: "alpha"
name: "TuneBox — GuitarTuna-Inspired Tuner Design System"
description: "Tactile, high-contrast dark studio design system modeled after GuitarTuna's iconic headstock-centric mobile tuner interface."
colors:
  primary: "#22C55E"
  on-primary: "#08140C"
  secondary: "#38BDF8"
  tertiary: "#DC2626"
  on-tertiary: "#FFFFFF"
  neutral: "#F4F7FA"
  dark:
    canvas: "#101418"
    surface: "#181E25"
    surface-elevated: "#222B35"
    border: "#2E3A47"
    text-primary: "#F4F7FA"
    text-secondary: "#9BA7B4"
    text-muted: "#6B7886"
    wood-base: "#4A3222"
    wood-highlight: "#6E4A32"
    wood-shadow: "#2A1B12"
    string-metal: "#D0D7DE"
    in-tune: "#22C55E"
    in-tune-glow: "#4ADE80"
    out-of-tune: "#DC2626"
    out-of-tune-soft: "#F87171"
    warning-close: "#F59E0B"
typography:
  display-note:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "48px"
    fontWeight: 800
    lineHeight: 1.0
    letterSpacing: "-0.02em"
  heading-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  heading-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.3
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.5
  peg-label:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.0
  mono-metric:
    fontFamily: "JetBrains Mono"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.02em"
  label-caps:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.0
    letterSpacing: "0.08em"
spacing:
  base: "8px"
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  sm-mobile:
    margin: "16px"
    gutter: "12px"
    columns: 4
rounded:
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "28px"
  full: "9999px"
components:
  tuning-selector-pill:
    backgroundColor: "{colors.dark.surface-elevated}"
    textColor: "{colors.dark.text-primary}"
    typography: "{typography.heading-sm}"
    rounded: "{rounded.full}"
    padding: "10px 16px"
    height: "44px"
  peg-badge-idle:
    backgroundColor: "{colors.dark.surface-elevated}"
    textColor: "{colors.dark.text-primary}"
    typography: "{typography.peg-label}"
    rounded: "{rounded.full}"
    size: "48px"
  peg-badge-active:
    backgroundColor: "{colors.dark.out-of-tune}"
    textColor: "{colors.on-tertiary}"
    typography: "{typography.peg-label}"
    rounded: "{rounded.full}"
    size: "52px"
  peg-badge-tuned:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.peg-label}"
    rounded: "{rounded.full}"
    size: "52px"
  toggle-auto-on:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    height: "32px"
    padding: "0 12px"
  toggle-auto-off:
    backgroundColor: "{colors.dark.surface-elevated}"
    textColor: "{colors.dark.text-secondary}"
    typography: "{typography.label-caps}"
    rounded: "{rounded.full}"
    height: "32px"
    padding: "0 12px"
  feedback-banner-tuned:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
  feedback-banner-off:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.full}"
    padding: "8px 16px"
  bottom-sheet-card:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text-primary}"
    rounded: "{rounded.xl}"
    padding: "20px"
  preset-row-default:
    backgroundColor: "{colors.dark.surface-elevated}"
    textColor: "{colors.dark.text-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
  preset-row-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
---

## Overview

TuneBox adopts a **tactile acoustic studio dark UI** inspired by GuitarTuna: immediate visual clarity at arm's length while holding a guitar. Every screen decision optimizes for **glanceability**—musicians rarely look closely at their phone while turning a tuning peg, so status cues rely on bold color transitions (Coral Red → Signal Green), a vertical center-lock axis, and an unmistakable 3+3 acoustic guitar headstock centerpiece.

The app opens directly onto the active tuner canvas with zero clutter, no decorative chrome, and full one-handed ergonomics tailored for modern Android screens (360–412 dp width, 120 Hz smooth motion).

## Colors

The palette anchors on deep charcoal-slate studio surfaces so bright semantic feedback colors pop instantly under both dim bedroom lighting and bright daylight.

- **Studio Obsidian (`#101418` — `dark.canvas`):** Primary full-screen background. Reduces glare and makes the pitch needle and headstock stand out.
- **Charcoal Slate (`#181E25` — `dark.surface`) & Raised Slate (`#222B35` — `dark.surface-elevated`):** Used for the top control bar, preset bottom sheet, and idle circular string badges.
- **In-Tune Emerald (`#22C55E` — `primary`):** Reserved strictly for locked-in-tune states (`±3 cents`), active `AUTO` toggle, tuned string checkmarks, and selected preset pills. Paired with deep forest ink (`#08140C`) for >8.5:1 WCAG AAA contrast.
- **Out-of-Tune Crimson (`#DC2626` — `tertiary` / `dark.out-of-tune`):** Used for flat/sharp indicator states, active off-pitch string badge, and directional alert pills ("Terlalu Rendah" / "Terlalu Tinggi"). Paired with pure white (`#FFFFFF`) for WCAG AA compliance.
- **Amber Approach (`#F59E0B` — `dark.warning-close`):** Subtle intermediate cue when the string is within `±15 cents` of target, signaling the guitarist to slow down turning the peg.
- **Acoustic Rosewood (`#4A3222` / `#6E4A32` / `#2A1B12`):** Custom vector wood-grain gradient exclusively for the acoustic guitar headstock illustration in the center of the tuner.
- **Wound Steel (`#D0D7DE`):** Hairline string visuals connecting the nut to each tuning post, brightening subtly when plucked.

## Typography

Typography prioritizes instant legibility from 60–90 cm away (phone resting on a knee or music stand).

- **Primary UI Font (`Plus Jakarta Sans`):** Geometric yet friendly humanist sans-serif for preset labels, directional prompts, peg letters (`E`, `A`, `D`, `G`, `B`, `E`), and navigation.
- **Technical Readout Font (`JetBrains Mono`):** Used with `font-variant-numeric: tabular-nums` for live frequency (`82.4 Hz`), cent deviation (`-12`, `+4`, `0`), and calibration (`A4 = 440 Hz`) so digits never shift horizontally while updating at 60 fps.
- **Hierarchy:** Keep the detected note or active peg letter dominant (`48px` in Chromatic mode, `18px` bold inside peg circles), directional guidance crisp (`14px` SemiBold), and secondary metadata understated (`11px–13px`).

## Layout

The main Tuner screen is a **single non-scrolling viewport** (`100dvh`) respecting Android status bar and gesture bar safe areas, divided into three vertical zones:

1. **Top Control Bar (Height: 64px, Horizontal Margin: 16px):**
   - **Left:** Tuning Selector Pill (`Standard ▾`, or `C Standard ▾`) with subtitle tag `Akustik 6-Senar`.
   - **Right:** `AUTO` mode pill toggle + Settings gear icon button (`44x44px` touch target).
2. **Pitch Meter Stage (Upper ~32% of viewport):**
   - Horizontal precision tick track spanning full width with `♭` (Too Low) anchored on the left and `♯` (Too High) on the right.
   - Fixed vertical **Center Target Line** running down the exact midpoint (`50%`) of the meter.
   - Floating **Pitch Cursor / Ball** (circle displaying live cent offset or checkmark when locked) sliding smoothly horizontally along the track.
   - Directional status pill centered just above or below the track (e.g., `← Kencangkan` when flat, `Kendurkan →` when sharp, `✓ Pas` when locked).
   - Compact tabular telemetry strip showing `Hz` and `A4=440Hz` (visible in Pro Accuracy mode).
3. **Interactive Headstock Stage (Lower ~58% of viewport):**
   - Centered high-precision **SVG 3+3 Acoustic Guitar Headstock** rising from the bottom edge of the screen.
   - **Left Column (3 Circular Peg Buttons, top → bottom):** String 4 (`D`), String 5 (`A`), String 6 (`E`) — dynamically updates to `D#`, `A#`, `C`, etc., per active preset.
   - **Right Column (3 Circular Peg Buttons, top → bottom):** String 3 (`G`), String 2 (`B`), String 1 (`E`).
   - *(Mirrored horizontally when Left-Handed Mode is active.)*
   - Connecting indicator lines link each circular peg button to its corresponding tuning machine post and string on the headstock.

## Elevation & Depth

Instead of heavy drop shadows, depth uses **tonal layering, subtle hairline borders, and reactive light halos**:

- **Layer 0 (Canvas):** `#101418` flat studio background with a very subtle radial vignette behind the headstock.
- **Layer 1 (Controls & Headstock):** `#181E25` / `#222B35` surfaces separated by `1px solid #2E3A47` borders. The vector headstock carries a soft ambient ground shadow (`0 12px 32px rgba(0, 0, 0, 0.45)`) to feel physical and tactile.
- **Layer 2 (Reactive Pitch Glow):** When a string locks in tune, emit a controlled emerald radial halo (`0 0 24px rgba(34, 197, 94, 0.35)`) around the center target line and the active peg badge.
- **Layer 3 (Bottom Sheets):** Tuning Picker and Settings open as modal bottom sheets with a dimmed backdrop (`rgba(0, 0, 0, 0.65)`) and top drag handle (`36x4px`, `#6B7886`).

## Shapes

- **Circular Peg Badges & Pitch Cursor (`9999px`):** Pure circles echo real guitar tuning buttons and provide generous `48–52px` touch targets for Manual Mode.
- **Header Pills & Status Banners (`9999px`):** Full pill geometry keeps the top bar compact and distinct from list cards.
- **Preset Rows & Settings Cards (`12px`):** Softly rounded rectangles for scannable lists inside bottom sheets.
- **Bottom Sheets (`28px` top-left / top-right):** Smooth mobile-native modal curvature.

## Components

### 1. Pitch Meter & Target Rail
- **Idle State (No Sound):** Center line is muted slate (`#2E3A47`), pitch cursor rests dimmed at center or fades gently to `30%` opacity, status text reads *"Petik satu senar..."*.
- **Flat / Sharp State:** Pitch cursor moves left (`-50` to `-4 cents`) or right (`+4` to `+50 cents`) in Crimson (`#DC2626`), with a trailing soft line connecting back to the center axis so the user intuitively sees distance to zero.
- **In-Tune Lock State:** Cursor snaps cleanly onto the center vertical rail, morphs into Emerald (`#22C55E`) with a crisp checkmark icon, and pulses once smoothly (`scale 1.0 → 1.15 → 1.0`, `220ms ease-out`).

### 2. Interactive String Peg Button (`48–52px` Circle)
- **Idle:** `#222B35` fill, `1.5px solid #2E3A47` border, bold note letter (`E`, `C`, `F#`) in `#F4F7FA` with small octave superscript optional in Pro Mode.
- **Listening / Active (Off-Pitch):** Expands to `52px`, `#DC2626` fill or glowing red ring; corresponding SVG guitar string vibrates with a subtle horizontal sine wave animation.
- **Tuned (Session Complete):** Switches to `#22C55E` fill with `#08140C` text and a mini checkmark badge so the player tracks which strings are already done.
- **Manual Tap Behavior:** Tapping any peg immediately turns `AUTO` off, locks that string as target, highlights it with a subtle ripple, and plays its reference tone.

### 3. Tuning Preset Bottom Sheet
- **Header:** Title *"Pilih Tuning"* + search/filter chips (`Semua`, `Standard`, `Drop`, `Down-Tune`, `Open`, `Custom`).
- **List Items:** Each row shows Preset Name on the left (e.g., **C Standard**), mini 6-note badge string underneath (`C · F · A# · D# · G · C`), and an active Emerald indicator on the right.
- **Top Shortcut:** Dedicated card at the top for **Chromatic Mode** and a `+ Buat Custom Tuning` CTA button at the bottom.

### 4. Settings Sheet
- Clean grouped toggles matching mobile ergonomics (`min-height: 52px` per row):
  - *Suara "In-Tune" Chime* (Switch)
  - *Getaran Haptik* (Switch)
  - *Pro Accuracy (±1 Cent & Hz)* (Switch)
  - *Mode Kidal (Left-Handed)* (Switch)
  - *Notasi Nada* (Segmented control: `A B C` | `Do Re Mi`)
  - *Kalibrasi Pitch (A4)* (`-` `440 Hz` `+` stepper + tombol `Reset`)
  - *Sensitivitas Mikrofon / Noise Gate* (Slider: *Ruang Sepi* ↔ *Ruang Ramai*)

## Do's and Don'ts

- **Do** use `tabular-nums` (`JetBrains Mono`) for every changing number (Hz, cents) so the UI never jitters horizontally.
- **Do** keep the Tuner viewport strictly 100% locked without vertical scrolling so the headstock and pitch meter are always simultaneously visible.
- **Do** animate the pitch cursor using GPU-accelerated `transform: translateX(...)` rather than `left` CSS properties to hold 60–120 fps on mobile WebViews.
- **Do** maintain WCAG AA contrast (`>= 4.5:1`) on all labels—use dark ink `#08140C` on bright Emerald (`#22C55E`) surfaces, never white text on lime/emerald.
- **Don't** add paywall locks, crown icons, promotional banners, or unnecessary bottom navigation tabs while v1.0 focuses solely on tuning.
- **Don't** use raw emojis inside buttons or status pills; use crisp stroke SVG icons (e.g., `Lucide`) for settings, checkmarks, lock, and sound waves.
- **Don't** flash colors erratically on background noise—respect the RMS noise gate and smoothing window so the tuner feels calm and trustworthy like a real hardware pedal.