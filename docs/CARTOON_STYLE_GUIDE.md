# "cartoon" style: stylized 3D designed as a clean 2D cartoon (owner prompt 2026-12-28)

Reference: the owner's assembly-hall screenshots (podium, green stone wall, warm yellow wall, green stage, rails).
Test scene: `episodes/style_tests/assembly_test.json` (world `assembly`, `remotion3d/src/v4/Assembly.tsx`).

## What is reproduced
- Matte toon materials only (`MeshToonMaterial`, 2 flat bands + highlight band), no photo/PBR textures, no grain.
- Large clean shapes: podium, desk, stone wall (flat teal panels + a few simple veins), round stage tiers, stairs, rails.
- Palette: deep green floor/stage, warm yellow-orange wall, teal stone, charcoal podium, gold accents, cyan-blue side column, clean black.
- Light: one warm directional key from the front-left with shadows, soft ambient + hemisphere fill; consistent direction.
- Outlines: inverted-hull ink on object silhouettes (thin, 0.012-0.04), thin depth-edge ink pass (thick 1.3, strength 0.7). No cel posterize filter on top.
- Characters: flat flag, soft airbrush shade, black outline (1.05 hull, thinner than "cb"), small hands, simple eyes with dot pupils.
- Post: bloom 0.1, no DOF blur, no grain, light vignette.

## Use
- Spec `"style": "cartoon"` (or props `{"style":"cartoon"}` for a test render).
- New worlds for this style must be built like `Assembly.tsx` (toon materials from the start), not old textured worlds with a filter.

## Blender workflow (owner 2026-12-28: "use Blender")
- Blender 4.0.2 from Ubuntu apt (free, GPL), headless EEVEE works here (surfaceless EGL, ~50 s per 1080p frame for the hall).
- `python3 tools/blender/assembly_textures.py out/blender/tex` (painted flat textures + faces), flags PNG from our SVGs in `out/blender/flags`.
- `blender -b -P tools/blender/assembly_env.py -- out/blender/tex out/blender/asm_wide.png wide 1920` (shots: wide, close, pod). Saves the .blend next to the PNG.
- Toon material = Diffuse -> Shader to RGB -> constant ColorRamp bands x base colour -> Emission; bevel modifiers on all hard surfaces; Freestyle silhouettes/creases (beam excluded via the NoInk collection); Standard view transform.
- Countryballs: front-projected flag (mapping scale 1/(2r), X mirrored because the camera looks from +Y), face PNG decal with alpha, inverted-hull black ink sphere (reverse faces + backface culling; do NOT also call flip_normals).
- Next: ball hands, name-plate text, contact shadows, face turned toward the camera per shot.
