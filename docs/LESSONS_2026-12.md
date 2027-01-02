# Lessons to add to countryballs-studio/OWNER_INSTRUCTIONS.md (#60, sixth lesson) once the project is restored
- 2026-12-16: the cloud container was replaced and the whole countryballs-studio (never pushed anywhere) was lost. From now on the project lives in a private GitHub repo; push after every important change.
- 2026-12-17: EARTHBALL_TO_CLOUD.bat picked the first folder named countryballs-studio that had requirements.txt + cbstudio/tts.py, which was the small update package (3.7 MB), not the main project. Folder detection must test files only the main project has (remotion3d/src/Video.tsx + episodes/) and the result must be sanity-checked by size. Every .bat is reviewed line by line and its tar command tested with bsdtar (the same tar Windows ships) before it is sent.
- 2026-12-17 (V2 run): the search found an old copy inside C:\$Recycle.Bin first. Recycle Bin paths are skipped; the folder with .venv-cb (the one the laptop really renders in) wins.
- 2026-12-17 (V3 run): no main folder on C: at all; the only copy was in the Recycle Bin (folder deleted). Empty Enter at the prompt gave a meaningless error. V4: Recycle Bin copy is the last-resort source, empty input is handled.
- 2026-12-17 (V4 run): the Recycle-Bin copy was only 34 files (partial old package). V5 finds the project by the file tools\laptop_render.py on every drive, whatever the folder is called, and requires remotion3d\package.json (only the full project has it).

## 2026-12-17: engine decision
- Recovered legacy engine is incomplete: render.py needs 8+ lost modules (geo world-map data, sfx, music, limbs, lipsync, scenes, panos, atmos) and Video.tsx needs lost illus/inst/sets/paint/worlds2d. Guessing all their interfaces would take longer and break silently.
- Decision: build engine v4 in this repo. Balls are drawn natively in three.js (flag texture sphere, black outline hull, emotion eyes/mouth textures), worlds are three.js sets, Python only does voices, timing, audio mix and the timeline. No per-frame PNG sprites -> renders fast on the RTX GPU (and still works on cloud CPU for short tests).
- Legacy code stays as reference (cbstudio/, tools/, remotion3d/src/worlds*.tsx, cine.ts).
- Owner can render on the RTX by running Claude Code locally on the laptop (cloud sessions cannot use Windows computers).

## 2026-12-17: render speed (measured, cloud CPU 4 cores, 1080p, EP51 hall)
- `--gl=swangle` (SwiftShader): lite ~8 s/frame, full ~40 s/frame -> never use it in the cloud.
- `--gl=angle-egl` with Mesa llvmpipe (multi-threaded): lite ~1 s/frame (24 frames in 30 s incl. start), full (shadows, DOF, bloom, MSAA) ~6.5 s/frame. Same image as swangle (compared side by side).
- So: cloud = lite previews only (fewer lights, no shadows/DOF/AA). Final quality = RTX laptop (`--gl=angle` on Windows).
- Remotion render needs `--timeout=300000` in the cloud: first frame compiles shaders slowly; the 30 s default timed out.
- Voices: Chatterbox can mispronounce ("one plane" -> "one playing"). voices.py now transcribes every take with faster-whisper and keeps the take with all words right (WER 0); lines that still have WER > 0 print "CHECK BY EAR".
- Close-ups must look into the face: the camera azimuth follows the ball's own head turn; a ball in front of the face or hogging the frame moves the camera (occlusion check).
- Occlusion fix must never turn a close-up into a profile: swinging the camera 0.35-0.6 rad around the subject showed Australia's face from the side. Now: come closer / rise first, small swings (<= 0.25 rad) only, fallback = come in close (a ball at the frame edge is OK, a profile face is not).
- Test spec lives in episodes/<id>/episode_test.json (built by build_spec.py) so the full episode never changes the test timing.

## 2026-12-17: EP51 full-episode frame QA (dry-run timeline, lite stills)
- **Transparent glass must use `depthWrite={false}`.** The walkway glass wrote depth and hid every face decal behind it (balls looked faceless). Rule: every transparent set material gets depthWrite false.
- **Off-screen speakers (captain on the PA, alarm) have no position.** The camera director crashed. Now an off-screen voice shows the listener (CU), otherwise a wide shot.
- **Check the camera angle across the WHOLE shot, not only at its middle.** Balls walk into the line of sight (Brazil filled the screen in the food court). `clear_swing` now tests start, middle and end, and refuses positions inside or grazing a ball (`too_close`).
- **When a group stands between the camera and the speaker, use a high over-the-heads angle** (rise 1.0–1.8 m and look down) before any sideways swing. Rising only a little left a huge ball back in the foreground.
- **Hard camera safety per frame:** if the camera is within r + 0.8 m of a ball, it rises in 0.5 m steps.
- **Raised floors:** scene option `raised: [[cx, cz, rx, rz, h]]` (soft 0.25 m edge) lets balls ride the baggage carousel instead of sinking into it.
- **Props must not intersect balls:** food-court tables went through the dozing zombies (Saturn ring look). Tables now stand next to them.
- **Set dressing:** plain dark walls read as empty black in every shot. Shell walls are now a painted self-lit texture (window bays with night apron, runway lights, a parked airliner, posters). Texture aspect must match the wall size (20 m x 7.6 m per repeat), or shapes stretch (the plane looked like a speech bubble).
- **Insert shots need a clear line to the object.** The X-ray monitor sat behind the metal-detector pillar from every front angle, so the monitor was moved, not the camera.
- **Whisper false alarms:** "queue" heard as "a cue", numbers written as digits, a dropped "Uh" are fine. A stretched zombie word ("Breaaad" heard as "briod") is not; write such words plainly ("Bread... bread...").
- **Fast still checks:** `npx remotion bundle` once, then `npx remotion still build EB <out> --frame=N`; contact sheet with `out/sheet.sh`.

## 2026-12-18: EP51 voicing lessons
- **The idle cloud container is reclaimed about 10 minutes after a turn ends**, killing background jobs. Long voicing must run while the session stays active (foreground wait loops), and `out/voice_loop.sh` resumes per line.
- **The dry-run length estimate (2.4 words/s) was 12 % too long:** estimate 5:38, real 5:01. Plan length from real voices; for a 7:00 target, write about 15 % more than the estimate says.
- **Chatterbox and very short lines:**
  - It repeats them ("How?" became "how how", "Bread..." came out three times).
  - It spells ALL-CAPS words letter by letter (TWO → T-W-O).
  - With large exaggeration, a one-word shout turns into mush.
- **Fixes now in `voices.py`:**
  - caps are sent to TTS in normal case; "!!!" and "?!" are collapsed;
  - ≤ 3-word lines get 5+ takes, exaggeration ≤ 0.75, and a small.en check on 0.5 s-padded audio;
  - a Kokoro fallback if no clean Chatterbox take exists;
  - as a last resort, a duplicated word is trimmed using Whisper word timestamps.
- **Whisper false alarms:** numbers written as digits (1958, 2) and spellings like "tyred" are fine. Always map flagged ids back to the script text before re-voicing.

## 2026-12-18 OWNER RULE (permanent): finish automatically, do not ask again and again
- The owner (verbatim, Kyrgyz): «сурабай эле бутуро берчи кайра кайра сурабай батыраак бутур автоматтык турдо», meaning "finish it without asking, don't ask again and again, finish faster, automatically".
- Once a script and its direction are approved, make every follow-up production decision yourself: length top-ups within the approved story, fixes, staging, retakes, render, QC and packaging. Report results, do not ask.
- This permission does NOT cover:
  - uploading to YouTube (still only with the owner's approval);
  - paid tools or credits.
- Length rule reminder: write about 15 % more than the dry estimate on the first pass, so no second or third top-up round is needed (EP51 needed three rounds: 5:01, then 6:06, then 7:00+).
- **Engine bug fixed (2026-12-18):** a move that started at the same instant as a scene-change cut read the pre-cut position (the balls walked on from the previous scene's spot and the new scene's placement was ignored). A cut is now instant in `Episode.pos`. Scenes that start with a move must be checked in stills.

## EP51 final pass lessons (2026-12-18)
- A thumbnail-candidate still render found a bad shot (USA hidden behind Germany on the hero line): always look at hero lines
  through the camera before the long render, and prefer re-staging (the speaker steps forward) over hunting camera angles.
- Faces sit on the -turn side of the ball, low; check `st[name][f][3]` (turn) in timeline.json before placing a custom camera.
- Wide shots down a long hall showed a black void past the hall end: `Shell` now has end walls at x = ±width/2.
- Riding a moving prop: a CU hides the vehicle; use the new `mid` shot (subject + what it stands on).
- Back-row seats in the cabin hide balls from every angle: move the speaker to the aisle seat for that scene.
- Full render goes through `out/render_chunks.sh` (900-frame chunks, resumable, own bundle). Bundle stills to a separate
  dir (`build_th`) while a render runs, never rebundle `build/` under a running render.
- `nocaps` input prop renders frames without captions (thumbnails).
- Cloud lite render speed: ~1.65 frames/s on 4 CPUs (EP51 7:02 = 25.3k frames ~ 4.3 h); stills in parallel slow it ~3x.
- Engine: balls used to pass through each other (walking lanes crossing, groups landing among zombies, crowds after a wake):
  ~100 pairs in EP51. eb4 now runs a separation pass on every rendered frame (`Episode.separate`, planning moves stay raw).
  Check after every build: no pair on the same floor closer than 0.8 x (rA + rB).
- Baggage carousel: back-row speakers are hidden by the front row from normal CU heights; use high custom cameras.
- AUTO QC FAIL on EP51 first master: (1) group runs/hops stacked one step/boing per ball (+11.8 dBTP peaks) -> eb4 `sfx()` keeps
  one copy per sound per 70 ms (+ max 3 dB thickening); (2) linear loudnorm could not lift the mix (-15.5 LUFS) -> make_ep
  `loudnorm()` now pre-gains through tools/peak_limit.py when peaks block the gain; (3) a 2.5 s smash-to-black and a 0.4 s dip
  tripped black/freeze detection -> keep blackouts <= 1.0 s and dips < 0.4 s.
- QC now separates blackouts written in the script (timeline "black", <= 1.5 s) from render failures; everything else unchanged.
- Container restarts kill foreground waits: final encode/QC must run detached (setsid nohup) with a DONE marker in its log.
- Adding a camera shot shifts every later automatic shot (seeded by shot index): fix a late problem by changing an existing
  shot's move (e.g. crane pull-back) so only one chunk needs a re-render.

- EP51 delivered 2026-12-18 (GATE PASS, lite render). Owner (2026-12-22): "Өзүм жүктөйм", uploads EP51 himself.

## EP52 (2026-12-22)
- face.ts lid tilt sign was inverted: "sad"/"worried"/"scared" brows drew inner-low (= angry look). Fixed for EP52 on (tilt = -L.tilt*side). Frame QA caught it on Canada's sad line.
- Countryballs keep their faces toward +z: never put a reaction camera on the sea/-z side (shows the backs). Reaction shots of a group looking at something behind them: low camera in front, looking up past them.
- Hologram characters: unlit (MeshBasic) tinted materials + emissive flag, otherwise they render as black shapes in a night set.
- Bundled `build_th` copies public/ at bundle time: re-bundle after changing timeline.json before rendering stills.
- Render-order bug (EP52 test2): Remotion tabs jump between frames; a ball/object that unmounts and remounts (off-stage ball, conditional sky object or light) can leave another ball wearing the wrong flag (Canada wore the US flag for ~5 s). Rendering the same frames in order did not reproduce it. Fix: never unmount between frames. All balls stay mounted (invisible when off-stage), sky objects toggle `visible`, lights keep a constant count (intensity 0). The frame QA sheet caught it.
- EP52 test3: with every ball kept mounted, the Moon still went black in some frames. The face texture cache had no limit, so long render tabs ran out of GL texture memory. Fix: LRU of 96 face textures, evicted ones are dispose()d. Frame QA must look at the sky objects too, not only the balls.
- Cloud container is reclaimed when the session goes idle (uptime 0 at every scheduled wake-up, EP52): detached jobs do NOT survive an ended turn. Long voice/render jobs must be watched from an active turn (sleep-poll loops), and scheduled wake-ups only relaunch them.
- 2026-12-23 EP52: AAC true-peak overshoot is not monotonic in gain (0 dB -> -0.6 dBTP, -0.7 dB -> +1.9, next step -3.9 dB would have dropped loudness to ~-18 LUFS), and each loop step re-encoded the whole 7-min video (~12 min). Fix in make_ep.py: oversampled alimiter on the master + audio-only AAC test encodes, pick the first passing setting (-14 +/-1 LUFS, <= -1.2 dBTP), encode the video once with -c:a copy.
- 2026-12-23 EP52: container restarts mid-render: chunks on disk survive; resume by checking the timeline md5 against chunks52/stamp and running only the render/concat/finish part (out/ep52_resume.sh) instead of re-running eb4.
- 2026-12-22 EP52: a 1.0 s line gap to reach 7:00 makes dialogue sluggish; add motivated visual beats (wide/vast shots, reactions) instead and keep the gap <= 0.75 s.

## EP53 (2026-12-25)
- Stills: `remotion still build_th` uses the timeline baked into the bundle. ALWAYS re-bundle after eb4 writes a new timeline (thumbnail came out unchanged once).
- Never run many Chromium stills in parallel while voices run: the kernel killed voices.py (OOM). Stills one at a time (out/ep53_stills.sh).
- Camera far plane was 120 m: sky spheres of r 150 clipped to black. Now far = 420; island sky r 380.
- Dry timing (2.4 words/s) over-estimates Kokoro/Chatterbox lines by ~20 %: plan the dry timeline ~15 % longer than the target.
- A giant wave must read at phone size: a curling profile wall (dark base, light top, white lip) + telephoto zoom (`to_fov`) on the reveal; a flat tilted plane reads as horizon.
- Crowds of 12: back row in the gaps of the front row and 0.45 m further back (lineup()), no rail in front of the faces.
- Voices on CPU: ~1 line/min alone, ~4 min/line when a render runs at the same time. Don't render tests while voicing.

## Illustrated style test (2026-12-27, owner reference: painted harbor thumbnail)
- New opt-in style `opts.illu` (old episodes unchanged): toon balls (4-tone cel, TOON_GRAD) + soft gloss, unlit face decal with worried brows, sweat drops, wailing mouths, tear streams (face.ts FACE_STYLE), Ink post effect (depth-edge lines + warm grade + grain, Ink.ts), DoF off (it blurred the painted sky), world `harbor` (Harbor.tsx: ferry, plank pier, posts + rope, bollards, painted sky, god rays, teal sea).
- Brow direction: worried = INNER end (towards the nose) HIGH; angry = inner end low. Got it inverted first.
- Canvas `filter: blur()` on a 2048 px sky made the still time out (33 s): paint skies at 1024x512.
- When editing a test spec in a loop, re-assign every field you change (camera was silently left old once).
- Style v2 (owner: "colours/contrast not like the picture"): sky blue-grey (not beige), deep teal sea with white caps, grey-brown weathered planks, neutral S-curve grade (the warm grade + sun haze made everything yellow), sun disc off, glow only behind the tickets, ferry in 3/4 view, tall golden tickets (`ticketv`). Compare side by side with the reference image after every change.

## EP54 (2026-12-27)
- Approved: script 118 lines, title 1 "COUNTRYBALLS: History of Italy... But Italy Says He Invented EVERYTHING".
- Real voices gave 6:10; reached 7:05 with line_gap 0.75 + ~2.6 s longer establishing beats (no script change).
- eb4: generic delayed `at` for move/lift/spin/shake/scene_opt/gear/flash; new `year` badge and `gear` (Leonardo glider) steps.
- Cloud speed for Italy sets: ~9.6 s/frame at 0.75 scale (4 cores) -> full episode ~60-65 h.
- The container was reclaimed while idle (render died after ~5 min, 1200-frame chunk lost). Use 300-frame chunks so a restart loses little; hourly keep-alive relaunches.

## Blender style test (2026-12-28)
- download.blender.org is blocked; Ubuntu apt Blender 4.0.2 works headless (EEVEE via surfaceless EGL, ~1.5 min per 1080p hall frame on CPU).
- Owner's mood choice: bright cheerful sunny-morning cartoon, not dark cinematic. Keep shadows soft and coloured, never black/navy masses.
- Inverted-hull ink: reverse faces + backface culling only (calling flip_normals as well cancels it).
- Front-projected flags: the camera looks from +Y, so the X scale is negative; scale = 1/(2r).
- A point light close to a wall makes a hard toon disc — use area lights or move it away.

## 2026-12-30 - 2D production system (cartoon2d engine + make2d.py), first demo
- The eb4 director stays the brain (timing, lip-sync, camera, mix); the new 2D engine only DRAWS its timeline. Do not fork timing logic into the renderer.
- eb4 close shots use fov 32 (made for 3D balls). In 2D the inked balls filled the frame and the top got cut: the renderer widens fov<40 by 0.8x the gap (32 -> 38.4).
- Close shots need depth of field (approved face-off look): blur 4.5 px for fov 32 on everything >1.4 m behind the nearest ball. 2.6 px was invisible. Cost: render speed 13 -> 7 fps (4-core container).
- A static dark end card fails QC (black + freeze). The end card now shows the final scene blurred with a slow push and a bouncing title.
- Props with no `dur` live forever, also into the next scene (baguette halves appeared on the Moon before France arrived). Always `prop_off` story props before a scene change. The renderer also drops a prop that ends within 2 frames of a cut (float rounding left one stray frame).
- A set-piece rocket must stay in frame while its line plays: split the climb into a slow part (in frame, with the line) and a fast exit part.
- The limiter loop must aim at -14 +/-0.6 LUFS. Accepting -15.0 was on the QC edge.
- Floors must cover everything up to the horizon (`cam.ground`). The first floor quad ended at a near-z line and left an empty band in low shots.
- Owner 2026-12-30: flat vector backgrounds read as "a child's Paint drawing". Backgrounds are painted plates now (coloured line, 3+ tones, fractal shapes, soft clouds, grain); only characters keep the black ink.
- An SVG filter whose result is only the noise REPLACES the artwork (first bake was pure purple noise). Grain must be merged over SourceGraphic (feMerge).
- A far panorama must be anchored to the camera horizon (and scaled with fpx). Fixed screen placement hid the mountains in wide shots and the Earth in Moon shots.
- SVG <image> in innerHTML frames: preload the plates and await image.decode() before every capture, otherwise frames can miss the background.

## 2026-12-30 — 2D lip-sync v2, jelly speech, detailed props (owner: «ооздору англисче тамгалары оозуна туура келуу керек ... резинадай желедей ... буюмдар деталдуу»)
- Whisper word stamps were up to 1 s off on short words (e.g. "The Moon is mine" all collapsed on 3.22 s), so mouths drifted. Now `tools/phoneme_align.py` (in `.venv-cb`, free): wav2vec2 CTC forced alignment of the script on the recording + misaki G2P phonemes -> `voices/phonemes.json`; eb4 uses it for `renderer: cartoon2d` (mouth leads the sound by 40 ms, closes on silence, M/B/P/F/V always kept). make2d runs it automatically after align.py.
- 10 mouth shapes (rest A E O U M F L S TH; VIS indices 6–9 appended, old 3D indices untouched). render2d turns them into continuous lip parameters (open, width, round, teeth, tongue, bite) blended with a ±3-frame gaussian (co-articulation) — no snapping; M closures are forced at 20 % so lips still meet.
- Jelly: damped springs (5.5 Hz squash, 3.2 Hz lean) driven by mouth-opening speed + body squash, volume kept (sx≈1/sy), soft-clipped with tanh to ±7 %. First try at ±12 % turned balls into eggs — keep it subtle.
- Props redrawn: cylinder gradients (3–5 tones), seams + rivets, bolted portholes with glass gradient, curved fins with highlight, ribbed nozzles, brick-by-brick oven with stone arch and live fire, scored floured baguette, willow-pattern porcelain teapot with gold trim, painted flame (white core) + shaded smoke puffs. Bold black ink kept.

## 2026-12-30 EP54 (Italy) in the 2D studio
- Wall plates seen at a steep angle must be mapped as a triangle strip mesh (each triangle an exact affine), not one affine for the whole wall (the Colosseum bent into a ribbon) and not per-strip affines (steps/seams). `wallLayer` in render2d.js.
- Caption word widths must be measured (canvas measureText); the old fixed 0.55*fs guess merged caps words ("NONNONNON", "Howmany"). Long lines shrink to fit.
- Balls standing on a moving prop (leaning tower) keep world positions: keep them well inside the ledge, or the lean leaves them floating. Check the scary-moment shot from a high camera so the ledge is visible.
- A wide establishing shot on a key emotional line hides the speaker: the line "I'm too heavy!" needs the speaker readable.
- Worlds with `walls` draw floor first, then walls (a Venice bridge was hidden under the water floor). Flower pots/props must not sit between the close-up camera and faces.

### 2026-12-30 EP54 (2nd render)
- Digits vanish from captions: wav2vec2 alignment drops digit tokens. phoneme_align.py now spells numbers for alignment (years 1100–1999 read in pairs) while captions keep the digits.
- Camera inside a building's depth range distorted quads (per-vertex clipZ). Fixed with true near-plane polygon clipping (cam.clipPoly) and street buildings sorted behind street items (z = 1000 + depth).
- Props at the lens (table/chair → "green pole"): sprites closer than depth 1.8 are skipped, fade in 1.8–2.6.
- Always look at a 1-per-10 s contact sheet of the real MP4 before delivering; AUTO QC PASS alone missed all three defects.
- Thumbnail text must say the title's topic (owner 2026-12-31: EP54 'HISTORY OF ITALY', following the reference look: main ball big in front of the landmark). A clever quote alone ('I INVENTED EVERYTHING') was rejected.

## 2027-01-02 Anecdote Shorts in the 2D engine (short02–04)
- Owner asked for 3 funny standalone anecdote Shorts (like short01): one place, 3 characters, setup → escalation → punchline, one true fact, ~30–40 s.
- Vertical 2D fixes (landscape unchanged): captions wrap to 2 lines at 70 % height (above the Shorts UI) instead of shrinking at the bottom;
  camera optical centre at 40 % height and fov x1.22 so faces sit high and captions stay under the balls; eb4 group/two-shot distance uses the 9:16 width
  (it assumed 16:9 and cut the side balls); 720p copy for vertical = 720x1280 (it was upscaled to 1280x2276); make2d framing check mirrors the render camera.
- A row of 3 balls must be tighter in vertical (spacing ~1.2); gag moments (someone lying down, sliding away) get explicit cameras so the joke is in frame.
- final_gate needs thumbnail_1280x720.jpg for Shorts too: tools/shorts/thumb169.py makes it from the vertical cover (tools/shorts/cover.py).
- Background waiters must never pgrep -f a pattern that appears in their own command line (it matches itself forever; short02/03 re-render sat idle ~1 h). Wait on the PID (kill -0) instead.
