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
