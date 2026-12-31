# LIGHT

**Deterministic portrait lighting optical atlas, interactive 3D study room, and kit-aware physics reference PWA.**

Built as a zero-AI, offline-capable true-OLED Progressive Web App designed to run smoothly across MacBook, iPad, and iPhone.

## Four Core Pillars

1. **Optical Atlas (28 Setups)**
   - Curated setups across **Window & Natural (5)**, **On-Camera & Bounce (4)**, **1-Light Off-Camera (8)**, **2-Light Setups (7)**, and **Experimental & Rule-Breaking (4)**.
   - Every setup includes a **5-part academic breakdown**: *What It Is*, *Target Result*, *Mistakes & Visual Tells*, *Objective Physics vs. Subjective Craft*, and *When Breaking The Rule Works* — plus forgiveness rating, fastest way to ruin it, 1-stand workaround notes, side-by-side Compare Sheet, and 42 inline glossary popovers.
   - Live compatibility badges (`Ready` / `Adapt` / `Conflict`) score every setup against your saved gear and active room preset.

2. **Interactive 3D Study Room**
   - Procedural anatomical portrait bust with toggleable **Asaro planar head** and **smooth sculpted bust**, glossy eye spheres for genuine catchlights, and toggleable **eyeglasses** wired to real reflection math.
   - Real-time WebGL area-light shading (`RectAreaLight`) paired with angular-size-coupled soft shadows (`SpotLight` PCF soft shadows), radiosity-driven room-bounce fill proxies, dynamic near-wall culling, dashed bounce-ray visualization, light-stand / shelf-prop / floor mount rigs, and a single-context **Camera POV Picture-in-Picture** matched to your real focal length (`24–70 mm`).
   - Live **Telemetry HUD**: Key:Fill ratio, apparent angular softness (`°`), inverse-square background falloff (`EV`), room color spill/cast score, virtual bounce patch size/elevation/stop-loss, eyeglass glare margin, and strobe power headroom.

3. **Subject & Trait Adaptation Matrix**
   - 10 optical face/trait guides (young/smooth skin, mature/textured skin, tired eyes, prominent nose, wide/round face, narrow/angular face, deep-set eyes, eyeglasses, dark skin specular sculpting, bald crown) plus a **Check Before Moving a Light** non-lighting checklist.

4. **My Kit & Saved Rooms**
   - Pre-loaded with verified real-world specs (fully editable):
     - **Godox V1 Mid** (~55 Ws, GN 32 @ 50 mm, 24–105 mm zoom, 1/1–1/256, magnetic AK-R1 mount)
     - **Godox iT32 + X5 Trigger** (GN 18, 1/1–1/128, detachable magnetic wireless trigger)
     - **Godox AK-R1 Magnetic Kit** (`AK-R11 Dome`, `AK-R12 Bounce Card`, `AK-R13 Wide Plate`, `AK-R14 Barn Doors`, `AK-R15 30° Honeycomb Grid`, `AK-R1 Snoot`, gel holder)
     - **Color Gels** (CTO/CTB + creative colors), **1 Light Stand (2.2 m)**, **60 cm Round White Diffuser**, **Foam Board Reflector**, **40 mm & 24–70 mm f/4** lenses.
   - Editable room dimensions, wall/ceiling color/albedo, clutter tier, and JSON import/export for custom presets saved from Studio 3D.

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
