# QUALITY CONTROL CHECKLIST (never deliver without it)

Automatic (make2d.py): black frames, frozen picture, silence, loudness -14 +/-1 LUFS, true peak <= -1.0 dBTP, size/fps,
length vs script, faces inside the frame on every line, contact sheet + one still per shot.

Visual (Claude looks at qc/contact_sheet.jpg and every qc/shot_###.jpg, plus a few full-res frames):
- [ ] story reads without sound in the stills; each shot matches its line (STORYBOARD.md)
- [ ] characters consistent (size, flag correct, hands, outline), eyes/mouth inside frame
- [ ] expression matches the line; listener looks at speaker
- [ ] background detailed, patterns visible, no empty areas, no clipping/floating objects
- [ ] colours clear (no fog, no washed-out or over-saturated areas), outlines unbroken
- [ ] props correct (rocket flames only while climbing, landing on the ground)
- [ ] captions readable, not covering faces
- [ ] audio: dialogue clear over music, SFX on the action
If anything fails: find the cause, fix (spec/worlds/kit), re-render the affected part, re-inspect, then deliver.
Scores 1-10 are honest; never call a defect fixed without looking at the new output.
