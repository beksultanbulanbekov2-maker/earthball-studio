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

## Blender v2 + "sunny summer morning" look (owner 2026-12-28, chosen mood: bright cheerful animated cartoon)
- Script: `blender -b -P tools/blender/assembly_env_v2.py -- out/blender/tex <out.png> <wide|close|pod> 1920 morning` (`drama` = the darker v2 contrast look, kept for reference only).
- Why v1 looked dull: pure emission toon (no AO/specular), grey shadow bands, one sun, no fill/rim/accents, no compositing, plain walls.
- toon v2 shader: Shader-to-RGB bands that keep light hue, COLOURED shadow band (lavender-blue, SHK 0.62 = soft), AO creases, crisp spec band, rim band.
- Morning palette: sky blue / mint stone, fresh emerald stage, sunny gold, cream frames, coral chairs; no navy/black masses. Ink warm brown, 1.15 px.
- Light: low golden sun (30 deg elevation, soft 6 deg), big sky-blue fill, cyan rim, warm lamp/sconce points, warm wall washes, spotlight; world light blue 1.1.
- Windows between the pilasters show a screen-space morning sky with cartoon clouds (sky.png) — must sit in front of the solidified wall (r 10.55).
- Colour management: Standard view transform (keeps exact toon colours; AgX/Filmic desaturate flat cartoon colours) + compositor: soft fog glow on emissives, lift up/warm gain, gentle S-curve with raised blacks, sat 1.06, very light vignette.
- QA numbers to check every frame: mean luminance, % pixels < 40 (dark), % pure white (clipping).

## Balanced look = current default (owner 2026-12-28: "50 % soft elegant, 50 % bright vibrant"; morning was too bright/oversaturated)
- `... assembly_env_v2.py -- out/blender/tex <out.png> <shot> 1920 balanced` (default LOOK).
- Secondary surfaces soft/restrained: sage-green stone, muted emerald stage, cream-gold walls, soft sky ceiling, softened curtain.
- Focal elements stay vibrant: gold trims, flags/characters, coral chairs, deep-blue podium stone with medallion.
- Detail preservation: side walls carry the diamond panel ornament (no flat empty areas); shadow band a bit deeper (SHK 0.5) so stone veins/panel patterns read; grade has no raised blacks, saturation 0.97, light vignette; ink 1.3 px warm dark.
- QA per frame: mean luminance, mean saturation, % clipped white, edge energy of the top half (background detail must not drop vs the previous version).

## v3 art-direction pass (owner 2026-12-28: "фон бозомук, туман каптагандай, деталдар жоголот")
Script `tools/blender/assembly_env_v3.py` (v2 untouched). Root causes found and fixed:
1. toon shader added the shadow colour (shade_mix*0.35) to EVERY pixel -> lavender/grey overlay = haze. Removed.
2. EEVEE bloom + compositor Fog Glow (threshold 1.15) -> milky halo over the whole frame. Bloom off, glare only above 2.2 (real lamps).
3. Render pixel filter 1.5 px (Blender default) softened every texture -> 0.75 px + light sharpen (0.12).
4. Long arcs used one texture stretched over ~28 m (meander 73 px/m, goldwall) -> repeats 8x / 3x.
5. Vignette multiplied a lavender grey -> neutral grey; blue-tinted AO -> neutral warm; raised blacks removed.
6. Too much flat fill/world light -> fill 900, world 0.62, key 3.0 (form and separation).
50/50 balance: secondary surfaces get `sat=` (0.55–0.62) in the toon material (pattern kept, colour calmer); focal objects stay full colour.
Variety: chair colours cycle (coral/teal/mustard/soft blue/rose), each delegate desk has its own table flag, topiary vs fan palm plants.
Metrics (top half, wide shot, v2 balanced -> v3): edge detail 16.3 -> 30.5, saturation 128 -> 118, luminance 139 -> 131.
Animation test: `... wide 1280 balanced anim` -> 60 frames (anticipation, stretch jump, squash land, overshoot settle, lagging hands, France head tilt, eased camera push).
