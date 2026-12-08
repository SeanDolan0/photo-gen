# Strip embedded EXIF and GPS tags on export

Status: accepted

Exported images are encoded directly from the HTML5 Canvas, which strips embedded EXIF and GPS tags from the output files instead of copying binary metadata segments back into the exported JPEG or PNG.

## Considered Options

- **Strip EXIF via standard Canvas export**: Protects user privacy by preventing accidental GPS location leaks on social media and avoids maintaining a binary JPEG/PNG metadata re-injector.
- **Re-inject original EXIF into exported JPEGs**: Preserves original camera tags in the output file, but requires custom binary segment patching for JPEGs and risks leaking GPS coordinates if not filtered.

## Consequences

- Exported files never retain location or device serial metadata from the Source Photo.
- Camera settings remain visible only as rendered text inside the Metadata Block.
