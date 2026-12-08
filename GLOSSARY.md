# Photo Gen

A browser tool for framing edited photos with a solid matte border, EXIF camera metadata, and panoramic carousel splits for social media.

## Language

**Source Photo**:
An edited image file uploaded by the user (JPEG, PNG, WebP, or HEIC) before any border or slicing is applied.
_Avoid_: raw file, asset, upload

**Matte**:
The solid-colored background area (white by default) surrounding a photo and holding metadata text.
_Avoid_: frame, canvas, backdrop

**Aspect Mode**:
The rule that determines output dimensions: either a fixed social ratio (such as 4:5, 1:1, or 9:16) or the Source Photo's native proportions plus padding.
_Avoid_: crop mode, sizing mode

**Layout Preset**:
A curated built-in arrangement of Matte padding, typography, and metadata placement around a photo.
_Avoid_: theme, skin, style

**Custom Preset**:
A named user-saved snapshot of Layout Preset, Matte, typography, and metadata toggle choices stored locally in the browser.
_Avoid_: saved theme, profile

**Metadata Block**:
The formatted camera settings, capture date, and optional custom text rendered inside the Matte, omitting empty fields automatically.
_Avoid_: caption bar, watermark, footer text

**Panorama Split**:
Slicing a single wide Source Photo across two to five adjacent Slides for a swipeable social media carousel.
_Avoid_: multi-slide, deck, collage

**Panorama Strip**:
The full un-sliced composite of a wide Source Photo and its outer Matte before slicing into individual Slides with borderless internal seams.
_Avoid_: strip canvas, merged image

**Slide**:
One exported image tile belonging to a Panorama Split, sized to the selected social aspect ratio.
_Avoid_: panel, tile, page

**Batch**:
A set of separate Source Photos styled together using shared settings and exported as a ZIP archive, while allowing per-photo metadata overrides.
_Avoid_: queue, bulk, collection

**EXIF Metadata**:
Camera and capture details read from a Source Photo (camera model, lens, focal length, aperture, shutter speed, ISO, and capture date), with editable fallback values when missing.
_Avoid_: tags, headers, info
