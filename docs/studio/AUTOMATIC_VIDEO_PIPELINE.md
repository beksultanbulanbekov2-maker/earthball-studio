# AUTOMATIC VIDEO PIPELINE (topic -> finished video)

## One command
    python3 tools/make2d.py episodes/<id>/episode.json            # full video
    python3 tools/make2d.py episodes/<id>/episode.json --end 20 --name test20   # 20 s test (owner rule)

## Stages (all automatic after the spec exists)
| # | stage | tool | output |
|---|---|---|---|
| 1 | topic -> story -> script -> spec | Claude in the session, following STORYTELLING_GUIDELINES.md + template `PROJECT_TEMPLATES/build_spec_template.py` | `episodes/<id>/build_spec.py` -> `episode.json` |
| 2 | voices (free, local, cached) | `tools/voices.py` (Kokoro timbre ref + Chatterbox acting) | `episodes/<id>/voices/*.wav` |
| 3 | word timing | `tools/align.py` | `voices/words.json` |
| 4 | director: timing, positions, acting, lip-sync, camera shots, music cues, SFX, ambience, mix | `tools/eb4.py` | `out/<id>/tl/timeline.json`, `mix.wav`, `director.json` |
| 5 | 2D illustrated render (parallel headless Chromium -> ffmpeg) | `tools/cartoon2d/engine/render_frames.js` | `out/<id>/video.mp4` |
| 6 | master audio (two-pass loudnorm, oversampled limiter, AAC test loop) | `make2d.master_audio` | AAC |
| 7 | deliveries | ffmpeg | `<id>_1080p.mp4`, `<id>_720p.mp4` (60 fps, +faststart) |
| 8 | automatic QC | `make_ep.qc`, `video_qc.py`, `make2d.face_checks` | `QC.txt`, `qc/contact_sheet.jpg`, `qc/shot_###.jpg` |
| 9 | storyboard + report | `make2d.storyboard` | `STORYBOARD.md`, `PRODUCTION_REPORT.md` |
| 10 | visual inspection, fix, re-render the affected part, re-check | Claude (looks at the stills) | fixes in spec/worlds |
| 11 | metadata + thumbnail + final gate | existing tools (`final_gate.py`) | `publish/` |

## What is automated vs. what needs a person
- Automated: stages 2-9 (and 11's checks). Stage 1 is done by Claude inside the session (no paid LLM API is used by
  the scripts). Stage 10 is a real visual inspection by Claude of the rendered stills/contact sheet.
- Owner approval: publishing/uploading ALWAYS. Script approval before voices is owner rule #19; the 2026-12-30 master
  prompt asks for autonomous production, so demos/tests may run end-to-end, but a real episode script is still shown to
  the owner before the long render when time allows.
- New worlds/props: added to `worlds.js` in the bible's style (Claude draws them as code), then reused forever.

## Recovery
Every stage is cached/restartable: voices skip existing files; `--skip-voices`, `--skip-render`; partial renders with
`--start/--end`. Nothing overwrites another episode's files.
