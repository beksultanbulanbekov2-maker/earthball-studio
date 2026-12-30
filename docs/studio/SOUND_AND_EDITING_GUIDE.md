# SOUND AND EDITING GUIDE

- Voices: free local Kokoro + Chatterbox (no ElevenLabs/Higgsfield credits), one fixed voice per country.
- Music: `tools/orchestra.py` moods (wonder, tension, heart, dread, comedy, quirk, joy), seeded per episode, ducked
  under dialogue; change cue with the story beat.
- SFX: `tools/sfx.py` procedural set (launch, boom, hit, crack, boing, alarm, chime ...), placed on the action.
- Ambience: `sfx.ambience` beds per world (island_day, moon, terminal ...).
- Master: two-pass linear loudnorm to -14 LUFS, oversampled limiter, AAC 320k, <= -1.2 dBTP (make2d.master_audio).
- Editing: one shot per line (director), min 1.2 s, never the same shot on the same subject twice, custom shots for
  action set-pieces; comic word-by-word captions (yellow highlight) when `captions: true`.
