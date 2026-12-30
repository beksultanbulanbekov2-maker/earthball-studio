# RENDERING GUIDE

- Engine: `tools/cartoon2d/engine/` (index.html + kit.js + worlds.js + render2d.js), driven by `render_frames.js`
  (parallel Chromium pages, PNG frames piped into ffmpeg). Works in the cloud container and on the laptop (Node +
  Playwright + ffmpeg).
- Stills for inspection: `node tools/cartoon2d/engine/render_frames.js <timeline.json> <dir> --stills 0,300,600`.
- Output: 1920x1080 60 fps H.264 (CRF 16 intermediate, CRF 18 delivery, 12 Mbps cap), 720p copy, +faststart.
- Speed in the 4-core cloud container: measured in PROJECT_MEMORY.md (first demo).
