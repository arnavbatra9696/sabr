# Hybrid deck: Cycles plates under the live three.js parts

The fixed deck (plinth, feet, hinges, decals, arm base, rest, adapter, cue housing, slider well) is rendered once per
view and finish in Blender Cycles and shown as an image (`site/assets/plates/<view>_<finish>.webp`) under the WebGL
canvas. three.js draws only what moves. See `MOVERS`, `SPINNERS` and `setPlate` in `site/deck3d.js` (p182).

- **MOVERS** (tonearm, cue lever, slider cap, rest clip) are not in the plate at all; their shadows stay live.
- **SPINNERS** (platter, record, knobs, keys, LEDs, lamp) are drawn live, but sit in the Cycles scene as invisible
  shadow casters, so their contact shadows are in the plate.
- In plate mode the fixed meshes draw depth only, so live parts still pass behind them correctly.
- While the camera glides between views, or a plate isn't loaded yet, the whole deck is drawn live as before.

## Rebuild after a modelling change

1. In the local preview, with a temporary `window.__DBG` hook exposing `THREE, scene, deck, MOVERS, SPINNERS, views,
   key, fill, rimL, wrap, FLOOR, HDR_*, ENVK, finish, setPlate`, run `export-page.js` (in the page console) once per
   finish. It posts `deck[_white].glb`, the bump maps glTF can't carry, and `scene[_white].json` to a local receiver.
2. Render each plate (RTX 3050 Ti: ~2.3 min at 768 samples, 1920 px; 2560 px crashes the 4 GB GPU's denoiser):
   `blender -b --factory-startup --python render_plate.py -- deck.glb scene.json <hdr> <out> <persp|iso|top> 768 1920`
3. Copy `<view>_<finish>.webp` into `site/assets/plates/`.

Tuning lives in `render_plate.py`: exposure (x.92 against three's AgX), bump strength (x.7 of bumpScale), sun angles,
the two softbox panels, the dark shadow-catcher floor.

## Controls (p183)

The keys and the speed knob spring back, so their rest state is simply in the plate. The anti-skate dial holds one of
13 positions: the export writes it at rest as `D_as_*` and at each position as `K_as_<i>_*`; after the plate,
`render_plate.py` renders a crop round the dial once per position and stitches a strip (`ctl_<view>_<finish>.webp` +
`.json`). `node merge_controls.js <out> ../../site/assets/plates` copies plates and strips and writes `controls.json`.
In the page (`CTL`, `syncCtl`), a control shows its Cycles frame while still and is drawn live while it moves.
