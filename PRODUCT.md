# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Hobbyist and working photographers preparing already-edited photographs for social media (Instagram feeds, swipeable carousels, and stories) from desktop or mobile browsers.

## Product Purpose

Photo Gen turns edited Source Photos into framed, publication-ready images with a solid Matte border, formatted EXIF Metadata blocks, or multi-Slide Panorama Splits—with zero server uploads or account friction. Success means a photographer can drop one photo, a Batch, or a wide panorama, verify framing and camera details accurately in real time, and export clean files ready to post.

## Positioning

100% client-side browser studio hosted as static files: Source Photos never leave the user's device, embedded EXIF and GPS tags are stripped automatically on HTML5 Canvas export, and HEIC/HEIF conversion, batch ZIP packaging, and custom local presets all run offline-capable in the browser.

## Operating Context

- **Two primary workflows:** Single / Batch framing (styling one or multiple Source Photos together with shared Matte and Metadata Block settings and optional per-photo overrides) and Panorama Split (slicing a wide Source Photo across 2–5 seamless Slides for a swipeable carousel with drag-to-pan positioning).
- **Inputs & outputs:** Accepts JPEG, PNG, WebP, and HEIC/HEIF files; exports 1080px, 2160px, or Original-resolution JPEG (95%) or PNG files (single download or ZIP archive).
- **Persistence:** Saves Frame Style settings, Panorama settings, Export settings, and named Custom Presets in browser `localStorage`.

## Capabilities and Constraints

- **Domain terminology (`GLOSSARY.md`):** Preserve exact terms across UI copy and labels—Source Photo, Matte, Aspect Mode, Layout Preset, Custom Preset, Metadata Block, Panorama Split, Panorama Strip, Slide, Batch, EXIF Metadata.
- **Technical architecture (`docs/adr/0001-client-side-browser-processing.md`, `docs/adr/0002-strip-exif-on-canvas-export.md`):** Pure React + TypeScript + Vite client-side application; sequential decoding to bound browser memory; Canvas-only export that strips embedded binary EXIF/GPS tags while rendering chosen camera metadata inside the Matte.
- **Visual constraint volunteered by user:** Clean and minimal look with a hint of color (applied in visual design work, not prescribed here).

## Brand Commitments

- **Product name:** Photo Gen.
- **Privacy promise:** Explicit, verifiable local-only processing and EXIF/GPS stripping on export.
- **Vocabulary:** Strict adherence to `GLOSSARY.md` terms without substituting informal synonyms.

## Evidence on Hand

- `GLOSSARY.md` — canonical domain terminology.
- `docs/adr/0001-client-side-browser-processing.md` and `docs/adr/0002-strip-exif-on-canvas-export.md` — accepted architectural decisions.
- `src/lib/presets.ts`, `src/lib/renderer.ts`, `src/lib/layoutMath.ts`, `src/lib/exportEngine.ts` — implemented framing presets, Canvas renderer, and export engine.
- Self-hosted typefaces in dependencies: `@fontsource/inter`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` (used inside rendered Matte Metadata Blocks and UI).

## Product Principles

1. **Photo first, controls second:** The Source Photo and its Matte preview are the primary subject; framing tools support quick, confident decisions without competing with the photograph.
2. **Privacy by architecture:** Never upload user images or retain hidden EXIF/GPS tags on exported files, and communicate that guarantee clearly without hype.
3. **Consistent, unambiguous language:** Use the exact domain terms from `GLOSSARY.md` everywhere so Batch, Slide, Matte, and Layout Preset behavior stays predictable.
4. **Sequential reliability at browser scale:** Handle large images, HEIC files, and multi-photo Batches gracefully with clear status and progress feedback.
