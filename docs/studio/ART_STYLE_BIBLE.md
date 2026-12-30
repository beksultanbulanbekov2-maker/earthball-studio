# EARTHBALL ART STYLE BIBLE (permanent; approved direction 2026-12-29/30)

Read before every production. Code that implements this bible: `tools/cartoon2d/engine/kit.js` (ink helpers, patterns,
flags, painted countryball `ballPro`) and `tools/cartoon2d/engine/worlds.js` (worlds, props). References:
`APPROVED_STYLE_REFERENCES/`. Earlier detail notes: `docs/STYLE_GUIDE_2D.md` (v1-v3 history).

## 1. What the style is
Professional 2D TV-cartoon illustration: every background, prop and character is a designed vector illustration with
bold black ink, rich clearly separated colours, cel shading with ink hatching and lots of ornament. Scenes are layered
(sky -> illustrated wall plane -> projected floor -> depth-sorted billboards + characters -> FX -> captions) and the
camera moves in 2.5D. It is NOT a 3D render with a toon shader and NOT flat clip-art.

## 2. Line
- Ink colour `#17100c` (backgrounds) / `#1b0f0f` (characters). Round joins and caps. No sketchy double lines.
- Weights at 1080p: background shapes 1.6 x design weight, never under 2.2 px; props in art units 5-8 (cm scale);
  countryball outline r x 0.064, face features r x 0.036.
- Every object has a closed outline. Interior detail lines (seams, panel lines, cracks, wrinkles) at ~40-60 % weight.

## 3. Shape language
- Countryballs: perfect circles, flag flat-projected, small round hands, big expressive eyes, readable at phone size.
- Architecture: strong verticals, arches, rounded corners (r 6-18), stepped cornices; no razor-thin or primitive boxes.
- Props are individually designed with a clear silhouette and one story idea (pizza-oven rocket, teapot rocket ...).

## 4. Colour
- Balance ~50 % soft/secondary, ~50 % vivid focal colours. Focal objects (characters, story props) carry the strongest
  saturation; backgrounds stay rich but one step softer.
- No grey fog, no global haze, no washed-out grade. Depth comes from size, overlap, line weight and value, not fog.
- Flags are always true (exact stripes, colours, emblem placement simplified but correct).
- Palettes per world are defined in worlds.js; key/rim light colour per world (`light.rim`) tints every character.

## 5. Shading
- Cel shading: one hard shadow shape (`#3a2c6a` @ 18-30 %) + diagonal ink hatching inside it; one highlight shape.
- Countryballs (painted look): core-shadow radial gradient, soft coloured rim light from the world key colour
  (opacity 0.6), bounce light, glossy specular blob + sharp dot, hatched shadow side, soft ground shadow.
- Light comes from the upper left unless the world says otherwise.

## 6. Patterns and ornament (required detail level)
Damask walls, rosette coffers, lattice floors, carpet diamonds, filigree, scales, brick, mowing stripes, hazard rings,
crater rims ... Every world uses at least three pattern families. Patterns live in `PATTERNS` (kit.js) and
`EXTRA_PATTERNS` (worlds.js).

## 7. Characters
See CHARACTER_DESIGN_GUIDE.md. Expressions: normal, happy, angry (shout), grit, smug, sad, scared, surprised,
determined, sleepy, crying (tears), worried/shock (sweat). Faces turn 3/4 toward the listener. Mouths lip-sync
(visemes A/O/E/M/F from the director).

## 8. Animation
See ANIMATION_RULES.md (anticipation, squash & stretch with volume kept, overlap, follow-through, eased camera).

## 9. Rendering standard
1920x1080 (Shorts 1080x1920), 60 fps, H.264 CRF 18, AAC 320k, -14 LUFS, <= -1.2 dBTP. See RENDERING_GUIDE.md.

## 9b. Backgrounds = painted plates (owner 2026-12-30, permanent)
Owner: flat vector backgrounds "look like a children's Paint drawing - must be professional". Backgrounds are now
painted plates (`tools/cartoon2d/engine/plates.js`, baked once to PNG by `bake_plates.js`, cached by hash):
- NO black ink in backgrounds: coloured line (dark of the local colour, 2-3.5 px). Bold black ink is for characters
  and story props only, which makes them pop off the painting.
- Every surface has 3+ tones: lit face, mid, shadow face, plus highlights and ambient occlusion under overhangs.
- Fractal silhouettes (mountains with shoulders, irregular snow with drips, rolling hills), never zigzags/triangles.
- Clouds: soft-shaded cumulus (shadow body, soft mid, sunlit tops), no outlines, no dot patterns.
- Atmospheric depth: farther ranges lighter/bluer with a coloured haze at their foot (never grey fog).
- Brush/grain texture over plates and floors (subtle).
- Trees: stroke-under silhouette + 4 foliage tones + ground shadow; crowds and props painted, not icons.
- The sky panorama sits on the camera horizon and scales with the lens (render2d `cam.hz`).

## 10. Never
Generic AI-looking art, primitive shapes, fog/haze, random restyling between episodes, weapons/war/gore, copying
another channel's characters, thumbnails or designs (reference images teach style only).
