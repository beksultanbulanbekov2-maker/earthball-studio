# EARTHBALL studio — rules (read every session)

Channel: EARTHBALL — original English countryballs cartoons for a US audience. Owner speaks Kyrgyz: always answer in Kyrgyz.
This repo replaces the lost `countryballs-studio` (the cloud copy was never pushed and vanished on 2026-12-16; the laptop copy
was deleted). Everything important is committed and pushed here after every important step.

## 2D production system (owner 2026-12-30, permanent) - read FIRST for every new video
- Style: `docs/studio/ART_STYLE_BIBLE.md` (approved 2D look v3, references in `docs/studio/APPROVED_STYLE_REFERENCES/`). Never change it between episodes.
- Pipeline: `docs/studio/AUTOMATIC_VIDEO_PIPELINE.md` -> `python3 tools/make2d.py episodes/<id>/episode.json` (topic -> spec by Claude, everything else automatic).
- Also: STORYTELLING_GUIDELINES, BACKGROUND_DESIGN_GUIDE, CHARACTER_DESIGN_GUIDE, ANIMATION_RULES, SOUND_AND_EDITING_GUIDE,
  RENDERING_GUIDE, QUALITY_CONTROL_CHECKLIST, PROJECT_MEMORY, ASSET_LIBRARY, PROJECT_TEMPLATES (all in `docs/studio/`).

## Read first, every session
1. `docs/ULTIMATE_STUDIO_MASTER.md` — owner's permanent master instructions (2026-12-14, highest priority).
2. `docs/OWNER_INSTRUCTIONS.md` — the ORIGINAL owner rules #1–#60 (recovered 2026-12-17 from a deleted laptop copy) + #61–#62. `docs/OWNER_RULES.md` = short English summary.

3. `docs/LESSONS_2026-12.md` — mistakes that must never repeat.
4. `episodes/<id>/` — approved script, metadata, status.

## Core rules (short)
- Monetization-safe: original stories only (never copy another channel's video, title, thumbnail, plot); no weapons, war, gore,
  profanity; true flags; well-known countries; all-male cast; honest metadata, 1–5 hashtags, no AI words in metadata.
- Script → owner approval → voices → render. Long video ≥ 7:00. Deliver 1080p (+720p) 60 fps, thumbnail, and code blocks
  TITLE / DESCRIPTION / TAGS / HASHTAGS / SETTINGS. Kevin MacLeod (or other) music credits when used.
- Never upload or publish without the owner's explicit approval. No paid tools/credits (no ElevenLabs, no Higgsfield).
- After every render: frames of every scene, black/freeze/silence/clipping checks, honest 1–10 scores; fix → re-render → re-check.
- Never claim something was tested on Windows unless it was.
