# BACKGROUND DESIGN GUIDE

A world (`tools/cartoon2d/engine/worlds.js`) = 
- `sky(cam)`: far screen-space layer (gradients, sun/Earth, clouds, mountains) with slow parallax from camera yaw/pitch;
- `wall`: an illustrated upright plane (art in cm, `AW x AH`) mapped through the 3D camera (correct 2.5D motion);
- `floor(cam)`: ground shapes projected exactly (quads, discs, grid lines, stripes, craters, pads);
- `scenery`: billboard props placed at 3D points, depth-sorted with the characters;
- `light`: rim colour + side for the characters.

Rules: three depth planes minimum; at least three pattern families; every object individually designed with ink and
cel shade; story-relevant objects in focal colours; keep the action area (centre, ground plane) readable; each new
episode gets its own worlds or a clearly re-dressed version (variety rule). Current library: see ASSET_LIBRARY/README.md.
