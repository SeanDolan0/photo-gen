---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/index.css","src/components/DropZone.tsx","src/components/PreviewCanvas.tsx","src/components/BatchStrip.tsx","src/components/SidebarControls.tsx"]
---

# Surface Brief: Photo Gen Studio

- **Mode:** operate
- **Scope:** `src/App.tsx`, `src/index.css`, `src/components/DropZone.tsx`, `src/components/PreviewCanvas.tsx`, `src/components/BatchStrip.tsx`, `src/components/SidebarControls.tsx`
- **Audience & Job:** Photographers preparing edited Source Photos for social feeds and carousels — framing with a solid Matte, tuning Metadata Block fields, slicing Panorama Splits into Slides, and exporting clean files or ZIPs locally.
- **Constraints:** Preserve the existing workspace shell (top header, central preview stage + bottom Batch strip, right inspector), 100% client-side processing & EXIF/GPS strip promise, `GLOSSARY.md` terms, and all passing Vitest tests. Keep the aesthetic clean, minimal, subtly warm (never sterile/clinical), with a restrained hint of color that never competes with the Source Photo.

## Direction contract

- **THESIS:** A Swiss Kunsthalle exhibition wall and archival plinth — warm mineral-chalk surfaces, 1px architectural hairlines replacing heavy dark-mode card chrome, and one disciplined mineral-teal signal (`#2A6B66`) so the Source Photo and its Matte command the studio.
- **OWN-WORLD:** Light gallery-chalk ground (`#F6F5F1` stage, `#EFEDE7` inspector/header rail, `#FFFFFF` active card/surface planes, `#E2DFD7` hairlines), deep charcoal ink (`#181917` primary, `#5A5C56` secondary, `#74766E` muted), and a single mineral-teal accent (`#2A6B66` primary fill / active indicator, `#E6F0EE` subtle selected wash) plus semantic warm ochre (`#B4691E`) for edited/no-EXIF badges and crimson (`#B9382C`) for errors. Typography pairs Inter (weight 400–600) for crisp UI hierarchy with JetBrains Mono (`tabular-nums`) for pixel specs, percentages, and EXIF tags. Signature move: gallery wall-label alignment in the stage toolbar and hairline-separated inspector sections with architectural precision.
- **STORY:** Photographers open Photo Gen, immediately trust the color-neutral, warmly tactile gallery stage, drop their edited photos, tune Matte, Layout Presets, Metadata Block, or Panorama Split without visual clutter, and export clean social-ready images locally.
- **FIRST VIEWPORT:** Fixed 52px top header bar (`.studio-header`) with Photo Gen mark, local-processing indicator, centered segmented workspace switcher (`Single / Batch` | `Panorama Split`), and compact `+ Add Photos` action when loaded; main split workspace with expansive gallery-chalk preview stage (`.studio-workspace`) holding either the tactile archival DropZone hero (`.dropzone-hero`) or the framed Matte preview (`.preview-canvas-frame`) with wall-label spec strip and optional Batch strip below; and a 356px hairline-divided right inspector (`.studio-sidebar`) ending in the primary mineral-teal Export CTA (`.btn-export`).
- **FORM:** Swiss Kunsthalle Gallery (ranked 4 of 7 in grounded list, assigned by roll, raised with Monochrome Marketing accent discipline, Midnight Transit Slide wayfinding, Saville negative-space discipline, and Vertical Feed stage primacy). `seed:0266127f49076a4b`
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
