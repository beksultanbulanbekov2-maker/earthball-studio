# PROJECT MEMORY (2D production system)

- 2026-12-29: owner rejected 3D/toon looks; asked for a professional 2D studio look. 2026-12-30: owner sent top
  countryball thumbnails as STYLE reference (painted balls, thick ink, strong emotions) and then asked for "more
  patterns, more black lines" -> style v3 (APPROVED_STYLE_REFERENCES/v3_*).
- 2026-12-30: owner's ULTIMATE MASTER PROMPT: build an automatic topic -> video studio in this style. Built:
  tools/cartoon2d/engine (2D renderer reading the eb4 director), tools/make2d.py (one-command pipeline), these docs.
- Demo: episodes/demo_space_pizza_race ("Who delivers the first PIZZA to the Moon?!"), see its PRODUCTION_REPORT.
- EP54 (Italy history) is paused until the owner approves the style; its voices are kept.
- 2026-12-30 demo verified: 66.8 s, 19 lines, 21 shots, 1080p60 + 720p60, auto QC PASS (no black/freeze/silence, -14.5 LUFS, -2.7 dBTP, faces in frame).
  Build time ~14 min after voices (voices ~25 min on CPU for 19 lines x 2 takes). 2D render 7 fps with DOF on 4 CPUs.
  Visual inspection found and fixed: tight close-ups, missing DOF, static end card, Italy oven leaving the frame, baguette halves leaking into the Moon scene.
