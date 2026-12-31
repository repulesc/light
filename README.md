# LIGHT

**Deterministic portrait lighting optical atlas, interactive 3D study room, and kit-aware physics reference PWA.**

Built as a zero-AI, offline-capable true-OLED Progressive Web App designed to run smoothly across MacBook, iPad, and iPhone.

## Four Core Pillars

1. **Optical Atlas (27 Curated Setups · EN / HU)**
   - Minimalist hairline list inspired by `emulsion` — zero cards, single search bar, clean category pills, and **`My Gear` (`Saját cucc`)** ON by default (**25 setups** using strictly owned gear without phantom reflectors or stand-mounted diffuser brackets).
   - Five fine-art & editorial categories: **Natural & Window (6, 1 optional reflector)**, **Room Bounce (5)**, **Editorial & Fine Art (7, 1 optional stand-diffuser)**, **Classical Studio (5)**, and **Two-Light Craft (4)**.
   - Full-screen academic detail sheet, side-by-side Compare Sheet, and 42 inline bilingual glossary popovers (`EN` / `HU`).

2. **Interactive 3D Study Room**
   - Uses **Blender Studio Human Base Meshes v1.4.1** (`public/models/bust.glb`, CC0 1.0 Public Domain via `kamil-czurak/swiatlocien`; see `public/models/BLENDER_STUDIO_LICENSE.txt`), sculpted with refined proportions, high-precision planar-UV eyes, and a custom **physical corneal catchlight shader** (round strobes, ray-plane rectangular windows, soft bounce arcs, Fresnel, and brow-ridge occlusion).
   - Distinguishes compact flash / AK-R1 heads, **semi-translucent shoot-through round diffusers** (flash behind scrim so the portrait face is never blocked), and enclosed tapered fabric softboxes.
   - Minimal controls: `←` back to Atlas, full-screen categorized **Preset Picker Sheet**, `Save`, floating `Room | Camera` pill, `⋯` View popover (*Eyeglasses*, *Light Guides*, *Reset View*), and **one unified hairline accordion inspector**.

3. **Subject & Trait Adaptation Matrix (`EN` / `HU`)**
   - Clean hairline list of 10 optical face/trait guides + collapsible **Before Moving a Light** checklist, opening full-screen readable detail sheets linked directly to Studio 3D.

4. **Profile (`Profil`)**
   - Emulsion-style monochrome chip layout pre-loaded with your real setup:
     - **Godox V1 Mid** (~55 Ws, GN 32 @ 50 mm, 24–105 mm zoom, magnetic AK-R1 mount)
     - **Godox iT32 + X5 Trigger** (GN 18, detachable magnetic wireless trigger)
     - **Godox AK-R1 Magnetic Kit**, **Color Gels**, **1 Light Stand (2.2 m)**, **60 cm Round White Diffuser** (`Handheld / Window only` by default — toggle `Stand / Bracket` if you add one), **Reflector / Fill Board** (`OFF` by default).
   - Saved rooms with collapsible room editor, custom JSON preset backup/import, and **Language (`EN` / `HU`)** switcher.

## Deterministic Physics Engine (`src/lib/physics/`)

- `geometry.ts` — shared spherical ↔ 3D coordinate convention, room clamping, and mount reach checks.
- `optics.ts` — apparent angular diameter (`2·atan(D / 2d)`), softness bands, inverse-square background falloff, and feathering.
- `bounce.ts` — exact wall/ceiling/rear-wall bounce ray-plane intersection, flash-zoom virtual patch sizing, arrival elevation, and stop-loss calculation.
- `radiosity.ts` — first-bounce room spill, color contamination scoring, reflector / negative-fill integration, and Key:Fill ratio.
- `glare.ts` — Family of Angles (`θi = θr`) eyeglass lens reflection check.
- `exposure.ts` — guide-number power headroom calculation (`1/1` to `1/256`) at user aperture and ISO.
- `compatibility.ts` — kit, stand-mount, and room constraint evaluator with real workarounds.

## Development

```bash
npm install
npm test        # Vitest physics, gear-purity, link & HU coverage suite
npm run build   # tsc -b && vite build (generates offline PWA service worker)
npm run dev     # local dev server
```
