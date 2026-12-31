# LIGHT

**Deterministic portrait lighting optical atlas, interactive 3D study room, and kit-aware physics reference PWA.**

Built as a zero-AI, offline-capable true-OLED Progressive Web App designed to run smoothly across MacBook, iPad, and iPhone.

## Four Core Pillars

1. **Optical Atlas (28 Setups · EN / HU)**
   - Minimalist hairline list inspired by `emulsion` — zero cards, single search bar, single pill row, and **`My Gear` (`Saját cucc`)** filter ON by default.
   - Curated setups across **Window & Natural (5)**, **On-Camera & Bounce (4)**, **1-Light Off-Camera (7)**, **2-Light Setups (8, including V1 Mid + iT32 Clamshell)**, and **Experimental & Rule-Breaking (4)**.
   - Full-screen 5-part academic detail sheet, side-by-side Compare Sheet, and 42 inline bilingual glossary popovers (`EN` / `HU`).

2. **Interactive 3D Study Room**
   - Uses **Google GNM Head v3.0** (`public/models/head.glb`, Apache License 2.0 — Ploumpis et al., arXiv:2607.23687), rendered as a neutral androgynous gallery sculpture bust with real eyelids, corneal catchlights, and matte charcoal pedestal.
   - Real-time WebGL area-light shading (`RectAreaLight`) paired with angular-size-coupled soft shadows (`SpotLight` PCF soft shadows), radiosity-driven room-bounce fill proxies, dynamic near-wall culling, dashed bounce rays, slim stands/shelf props, and single-context **Camera POV Picture-in-Picture**.
   - Ultra-minimal controls: preset selector + Save top bar, floating `Room | Camera` pill, and single `⋯` View popover (*Eyeglasses*, *Light Guides*, *Reset View*).

3. **Subject & Trait Adaptation Matrix (`EN` / `HU`)**
   - Clean hairline list of 10 optical face/trait guides + collapsible **Before Moving a Light** checklist, opening full-screen readable detail sheets.

4. **My Kit & Saved Rooms**
   - Pre-loaded with your exact gear (zero phantom reflector board — optional toggle `OFF` by default):
     - **Godox V1 Mid** (~55 Ws, GN 32 @ 50 mm, 24–105 mm zoom, magnetic AK-R1 mount)
     - **Godox iT32 + X5 Trigger** (GN 18, detachable magnetic wireless trigger)
     - **Godox AK-R1 Magnetic Kit**, **Color Gels**, **1 Light Stand (2.2 m)**, **60 cm Round White Diffuser**, **40 mm & 24–70 mm f/4** lenses.
   - Language switcher (`EN` / `HU`), editable rooms, and JSON import/export for custom presets.

## Deterministic Physics Engine (`src/lib/physics/`)

- `geometry.ts` — shared spherical ↔ 3D coordinate convention, room clamping, and mount reach checks.
- `optics.ts` — apparent angular diameter (`2·atan(D / 2d)`), softness bands, inverse-square background falloff, and feathering.
- `bounce.ts` — exact wall/ceiling/rear-wall bounce ray-plane intersection, flash-zoom virtual patch sizing, arrival elevation, and stop-loss calculation.
- `radiosity.ts` — first-bounce room spill, color contamination scoring, reflector / negative-fill integration, and Key:Fill ratio.
- `glare.ts` — Family of Angles (`θi = θr`) eyeglass lens reflection check.
- `exposure.ts` — guide-number power headroom calculation (`1/1` to `1/256`) at user aperture and ISO.
- `compatibility.ts` — kit & room constraint evaluator with 1-stand workarounds.

## Development

```bash
npm install
npm test        # Vitest physics & compatibility suite
npm run build   # tsc -b && vite build (generates offline PWA service worker)
npm run dev     # local dev server
```
