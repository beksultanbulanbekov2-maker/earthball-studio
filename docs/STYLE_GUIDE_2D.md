# EARTHBALL 2D style guide (owner 2026-12-29: "professional 2D cartoon studio look, not 3D, not generic AI art")

## Technique
- Real 2D: every background and character is an illustration built from designed vector shapes (`tools/cartoon2d/`),
  not 3D objects with a toon shader. Scenes are layered (far / mid / stage / near / foreground) and the camera moves
  in 2.5D (layer parallax), like a TV-series background-layout + compositing pipeline.
- Why not Blender for this: toon-shaded 3D still reads as 3D (owner rejected it). Grease Pencil in the apt
  Blender 4.0 works but is slow to iterate headless; vector layers give exact control of line, shape and colour and
  render a 1080p frame in well under a second.

## Line
- Characters: warm near-black ink `#23180f`, 6 px at 1080p (ball outline), 4 px for eyes, 3 px for mouths.
- Background: COLOURED line art — each shape is outlined with a darker version of its own fill (fill × 0.55),
  2.5 px mid-ground, 2 px far, 3 px foreground. This keeps depth: characters always pop against the set.
- Round joins/caps, no sketchy double lines, no line boil.

## Shape language
- Countryballs: perfect circles, flat flag, small round hands, big white oval eyes with dot pupils.
- Architecture: strong verticals (pilasters, windows), arches, curved stage ellipses; rounded corners (r 6–14 px), never razor-sharp boxes.
- Props are designed individually (plants, flags, chairs, banners, lamps each have their own silhouette).

## Colour (50 % soft secondary / 50 % rich focal)
- Gold wall `#F2B84B`, pilaster light `#F8CF72`, pilaster shade `#D9952F`, window sky `#8FD3F4 → #D4F1FF`, clouds white.
- Ceiling violet `#4B3F7A` / beams `#6A58A8`; marble green `#3FA37F` veins `#A6E6CB`; navy stone `#2F4E8C`; gold trim `#F0B23A`.
- Stage green `#3DBB7C` / side `#2E9562`, gold rim `#F5C344`; carpet `#D9473F`; wood `#B8743F`.
- Accent chairs coral `#F06B5B`, teal `#2FA8A0`, mustard `#E8B23A`.
- No grey fog, no haze, no global filters. Contrast comes from line + value, not from darkening.

## Shading
- Cel shading: one hard-edged shadow shape per object (cool violet multiply `#3a2c6a` @ 22–30 %), one small highlight
  shape (white @ 35–55 %). Light comes from upper-left; shadows fall lower-right.
- Contact shadows: hard ellipses under every object that touches the floor.

## Backgrounds
- Each scene has its own identity (architecture, plants, decor); nothing generic or repeated without variation.
- Three depth planes minimum; foreground framing elements (rails, desk) at the edges.

## Animation
- 60 fps output; key poses with ease in/out, anticipation, squash & stretch (volume kept), follow-through on hands,
  overlapping secondary motion (flags wave, lamps sway, papers lift), blinks every 2–4 s, camera moves eased.

## Character look v2 (owner 2026-12-30, reference: top countryballs channels' thumbnails — style only, never copy)
- Countryballs are painted, not flat: flag + core-shadow radial gradient (light from upper-left) + soft coloured rim
  light from the scene's key colour + bounce light + glossy specular (soft blob + sharp dot), soft drop shadow.
- Ink: ball outline r*0.052, features r*0.036, warm black `#1b0f0f`.
- Faces turn toward the listener (3/4: features shift r*0.22, far eye narrower). Expressions: angry (heavy brow
  wedge, slanted lids, shouting mouth with corners down and both teeth rows), grit (clenched teeth), smug, scared
  (tall eyes, wavy mouth), tears (pooled + streaming), extras: anger vein, sweat drop.
- Dramatic shots: big close-ups, blurred saturated set behind (blur 5 + saturate 1.35), warm/cool colour split
  glows, speed lines, bokeh, energy burst between rivals, camera push + shake on the hit. No weapons ever.
- Tool: `tools/cartoon2d/scene.js` `ballPro()`; shot `?shot=faceoff`.

## v3 (owner 2026-12-30: "more patterns, more black lines, make it cooler")
- All background line art is bold black ink `#17100c`, 1.6x weight (min 2.2 px); characters r*0.064 outline.
- Ornament patterns everywhere: damask on the gold wall, rosette coffers on the ceiling, lattice + rosette floor
  tiles, gold diamond carpet, gold filigree on the podium, scale pattern on banners.
- Cel shadows carry ink hatching (diagonal lines); balls get hatched shadow side, inked flag seams, eye-bag lines,
  frown wrinkles. Close-up background blur reduced to 2.2 so patterns stay readable.
