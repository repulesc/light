# LIGHT

**Deterministic portrait lighting optical atlas, interactive 3D study room, and kit-aware physics reference PWA.**

Built as a zero-AI, offline-capable true-OLED Progressive Web App designed to run smoothly across MacBook, iPad, and iPhone.

## Four Core Pillars

1. **Optical Atlas (27 Curated Setups · EN / HU)**
   - Refined Swiss hairline list with clear typographic hierarchy (`LIGHT` dominant, quiet monochrome **`My Kit` / `Saját`** toggle, inline **`EN / HU`** switch), zero cards, and zero ambiguous status dots — plain-text compatibility notes appear *only* when a setup needs room or gear adaptation.
   - Four strictly orthogonal source & shaping categories in a flush hairline tab rail: **Window (`5`, 4 default)**, **Bounce (`4`)**, **Single Light (`12`, 11 default)**, and **Two Lights (`6`)** — **25 setups** visible by default matching owned gear strictly.
   - Full-screen academic detail sheet, side-by-side Compare Sheet, and 42 inline bilingual glossary popovers (`EN` / `HU`).

2. **Interactive 3D Study Room**
   - Uses a custom-compiled **MakeHuman `hm08` CC0 portrait bust** (`public/models/bust.glb`, CC0 1.0 Universal from `makehumancommunity/makehuman` — zero AGPL source code; see `public/models/MAKEHUMAN_LICENSE.txt`), refined with golden-ratio proportions, downward-tucked nostrils, Catmull-Clark subdivision (`38,624` tris), a smooth museum gallery chest cut, and **256-ray BVH baked ambient occlusion** (`COLOR_0`) so deep crevices (nostrils, ear concha, lid seams) stay naturally dark even under upward Clamshell fill.
   - `MeshPhysicalMaterial` warm gallery clay with baked cavity occlusion + subtle warm subsurface terminator scatter, paired with planar-UV eyes, curved upper-lid shadow, opposite-side iris caustics, Schlick Fresnel wet cornea, and perspective-projected window mullion catchlights.
   - Tightened dynamic spotlight shadow frustums, distinct modifier silhouettes (compact flash/AK-R1 vs. **semi-translucent shoot-through round diffuser** vs. enclosed tapered softboxes), and zero upward fill-light backdrop shadows.
   - Compact header: `←` Back to Atlas, segmented **`< | Setup Title 12/25 List | >`** pager (`←`/`→` keyboard shortcuts), text-only **`Save`**, floating `Room | Camera` pill, `⋯` View popover (*Eyeglasses*, *Light Guides*, *Language*, *Reset View*), and **one unified hairline accordion inspector**.

3. **Subjects — Optical Field Triage Console (`Arcok`)**
   - Master-detail split console on desktop (compact grouped selector + instant inline diagnosis on mobile, zero modal popups).
   - Grouped by **Facial Geometry** (`glasses-glare`, `prominent-nose`, `deep-set-eyes`, `wide-round-face`, `narrow-angular`, `bald-high-forehead`), **Skin & Presence** (`tired-eyes`, `mature-textured`, `young-smooth`, `stiff-nervous`), and **Before Blaming the Light** (4 non-lighting checks).

4. **Profile (`Profil`)**
   - Emulsion-style monochrome chip layout pre-loaded with your real setup:
     - **Godox V1 Mid** (~55 Ws, GN 32 @ 50 mm, 24–105 mm zoom, magnetic AK-R1 mount)
     - **Godox iT32 + X5 Trigger** (GN 18, detachable magnetic wireless trigger)
     - **Godox AK-R1 Magnetic Kit**, **Color Gels**, **1 Light Stand (2.2 m)**, **60 cm Round White Diffuser** (`Handheld / Window only` by default — toggle `Stand / Bracket` if you add one), **Reflector / Fill Board** (`OFF` by default).
   - Saved rooms with collapsible room editor and custom JSON preset backup/import.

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
npm test        # Vitest physics, taxonomy, gear-purity, link & HU coverage suite
npm run build   # tsc -b && vite build (generates offline PWA service worker)
npm run dev     # local dev server
```
