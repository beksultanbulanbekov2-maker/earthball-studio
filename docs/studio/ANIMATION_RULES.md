# ANIMATION RULES

- The eb4 director animates in physical time: walks/runs/hops with arcs, squash & stretch (volume kept), anticipation
  before hops, landing squash, idle breathing, blinks every 2-5 s, listeners look at the speaker, emotion changes on
  the cut, punch-in on loud lines, eased camera moves, handheld float, shakes on impacts.
- `motion_speed` 1.6 for the 2D look (snappy but readable).
- Props move with eased paths (`at` -> `to`, `move_dur`); rockets automatically get flame + smoke while climbing.
- Never: sudden pops, jitter, a character staring at nothing, a face cut by the frame edge in a close shot
  (checked automatically by make2d.face_checks).
