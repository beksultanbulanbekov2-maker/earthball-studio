# Owner rules recovered from memory (2026-12-17)

The original `OWNER_INSTRUCTIONS.md` (#1–#61, owner's words verbatim) was lost with the old project. These are the rules
known to the assistant from the conversation summary. Anything missing must be asked, not guessed.

- Always talk to the owner in Kyrgyz.
- Every video: TITLE / DESCRIPTION / TAGS / HASHTAGS / SETTINGS code blocks; 1080p + 720p at 60 fps; final gate must pass.
- Monetization-safe; true flags; all-male cast; no weapons, war or profanity.
- Kevin MacLeod credit required when his music is used (CC BY 4.0).
- Owner approves the script before voices are made (#19). No video without an approved script (#33).
- Every video and cover is unique (#39). Only well-known countries (#47). 100 % US audience topics.
- Long video ≥ 7:00 (#59). Shorts ≤ 180 s.
- #60 Laptop/Windows packages: UTF-8 quoted `set` lines in .bat, WAV via soundfile, bundled fonts/emoji, `sys.executable`,
  `npx` with shell=True, Windows simulation before shipping, one small update zip, send files while the session is connected,
  audio: one AAC pass from mix.wav at 48 kHz with our own true-peak limiter, test in a clean venv, off-stage characters never exported.
- #61 (2026-12-14) ULTIMATE YOUTUBE STUDIO + PERMANENT MASTER INSTRUCTIONS → `docs/ULTIMATE_STUDIO_MASTER.md`.
- 2026-12-14: before a full render, show the owner a 20-second test with real voices.
- 2026-12-14 fixes to keep: comic captions need ~190 px top padding (they are rotated −6°); close-ups must keep the whole ball
  (eyes and mouth) inside the frame.
- Never upload to YouTube without approval; no paid tools; never share the owner's email; don't ask for a Freesound key again;
  don't re-fix EP44 or earlier.
- Owner choice 2026-12-17: EP51 "Zombie Airport" first (approved script), title option 2:
  "ZOMBIES at the Airport?! The Last Flight Home Leaves in 30 Minutes". EP52 elevator story comes later (original, not a copy).

## #62 Illustrated "paint" look + 2x faster motion (owner 2026-12-27, permanent for every new video)
- Owner sent a painted harbor thumbnail and said: make the cartoon exactly in that style, the boat maximally detailed, and EVERY video and EVERY background like that; animation movement 2x faster.
- Every new episode spec sets `"style": "paint"`: smooth airbrushed shading, soft shadows, ambient occlusion, thin dark ink lines (Ink.ts), neutral contrast grade, worried/sweat/tear faces (face.ts), reference palette (blue-grey sky, deep teal sea, grey-brown weathered wood). It is applied to every scene/world automatically (EBVideo reads timeline `style`).
- `motion_speed` defaults to 2.0 with `style: paint` (walk/run/hop speed, step cycles, hops, lifts, idle bob). Old episodes keep 1.0 and re-render unchanged.
- Every new background/world is built at the detail level of `Harbor.tsx` (painted textures with grime, seams, rust, railings, props), and compared side by side with the owner's reference after each change.
- Honest limit: a real-time 3D engine gets close to the painted reference but not pixel-identical.
- UPDATE same day: owner then sent a classic flat countryballs thumbnail ("ушундай мультик керек дал озундой"). New default for new episodes: `"style": "flat"`:
  unlit flat flag colours, thick black outline, classic eyes WITHOUT pupils (emotion by lid cut), mouth only when talking or for strong emotions,
  flat two-tone backgrounds with ink lines, flat cartoon sky, no bloom. `"paint"` stays available. Motion 2x applies to both.
  Copy only the style; never another channel's characters/compositions, and never political/war symbols (that reference had fascist-era insignia).
