# Client-side browser processing for GitHub Pages

Status: accepted

All image decoding, EXIF parsing, canvas rendering, and ZIP packaging run in the user's browser using React, TypeScript, and Vite, with zero backend services. Because the app is hosted as static files on GitHub Pages, keeping processing local removes server costs, deployment complexity, and privacy concerns around uploading edited photos to third-party servers.

## Considered Options

- **Static client-side app on GitHub Pages**: Zero infrastructure cost, works offline once loaded, and keeps user photos on the local device. Requires shipping a client-side HEIC decoder and managing browser canvas memory limits for large batches.
- **Serverless or hosted backend API**: Allows native decoders like libvips or Sharp for huge files, but cannot run on GitHub Pages alone and introduces hosting bills, upload latency, and bandwidth limits.

## Consequences

- File format support is limited to what browser APIs and WebAssembly/JS decoders can handle in memory (JPEG, PNG, WebP natively, plus a JS/WASM decoder for HEIC).
- Batch rendering must decode and export images sequentially or lazily so large photo sets do not exhaust browser tab memory.
