# Baked occlusion for the 3D deck

`bake_ao.py` bakes ambient occlusion for analog's deck in Blender 4.0 (headless, Cycles, GPU if present) onto two planes that match the overlays in `site/deck3d.js`: the plinth top (`ao_top`, 10 x 7.74, 2048x1585) and the floor (`ao_floor`, 16 x 14, 1024x896, at `FLOOR`).

1. Export the deck's fixed parts from the page as `deck-static.glb` (GLTFExporter; world transforms; skip the tonearm, slider cap, cue lever, arm-rest clip, overlays and shadow layers).
2. Run: `blender -b --factory-startup --python bake_ao.py -- <deck-static.glb> <out_dir> 256`
3. Invert each PNG (occlusion becomes alpha), blur slightly (top 1.2px, floor 2.5px), mask the top map to the plinth outline, save as WebP to `site/assets/bake/`.

If `FLOOR` in deck3d.js changes, update the floor plane's z in the script (three.js y becomes Blender z; z becomes -y).
