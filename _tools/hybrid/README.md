# Hybrid deck: Cycles plates under the live three.js parts

The fixed deck is rendered once per view and finish in Blender Cycles and shown as an image
(`site/assets/plates/<view>_<finish>.webp`) under the WebGL canvas. Everything that moves, turns or lights up has Cycles
frames of its own (`ctl_<view>_<finish>.webp`, one atlas per view and finish). three.js draws a part only while it is
moving, then hands it back to its frame. See `CTL`, `syncCtl` and `setPlate` in `site/deck3d.js` (p182, p183, p188).

## What is where

- **Plate** (`S_*`): plinth, decals, hardware, arm base, the speed knob at rest, and the round platter parts (body, band
  without its dots, chamfer, spindle). Those look the same at any angle, so the platter can spin over its own picture;
  only the strobe dots (`rimDots`) and the live strobe tint (`rimTint`) turn on top.
- **Frames** (`K_<ctl>_<i>_*`), one entry in `CTL` each, with a `pose(i)` the export uses:
  - `rec`: the record's bare vinyl (`recBase`, the same for every album). Label, track gaps and dust (`recOver`), the
    played wash, and a shadow catcher for the arm (`recCatch`) are drawn live on top.
  - `arm`: tonearm, cue lever and rest clip, parked. The counterweight's scale ring stays live (its numbers turn with the
    tracking force). Its bright metal renders at roughness .55 (`armRough`): polished, Cycles shows it mirroring the black
    plinth, near black, and it must match the satin live arm when it hands over.
  - `L`: START/STOP x motor (lamp lens, its red light, the 33 LED): 4 frames.
  - `R`: the tempo key x 8/16 LEDs: 4 frames.
  - `as`: the anti-skate dial, 13 positions (its rest copy `D_as_*` is in the plate).
  - `sl`: the volume cap at every 5% (letting go settles on the nearest 5% tick): 21 frames.
- **Kept out of the plate** (`E_*`): keys, lamp lens, LEDs, record. Invisible there but casting their shadows.
- **Movers** (arm, slider cap) are not in the plate at all; their shadows are live while they move, in their frame at rest.
- `C_*`: the slipmat, live, a shadow caster only.

Each frame's alpha is where it differs from the same crop rendered without it (smoothed so render noise doesn't count,
faded out over the crop's outer 10 px), so frames paint only their part, its shadow and its glow, and overlapping frames
never paint stale pixels over each other. The record is on the platter in every other control's renders (`ctlBg`).

## Rebuild after a modelling change

1. In the local preview, add a temporary `window.__DBG` hook (see the one-line list in the export's first lines) and run
   `export-page.js` in the page once per finish (copy it into `site/` to `import()` it; delete the copy after). It posts
   `deck[_white].glb` (~40 MB), the bump maps glTF can't carry, and `scene[_white].json` to a receiver on 127.0.0.1:8799.
2. Close or blank the browser tab running the deck first: it holds ~1 GB of the 4 GB GPU, and the crops run out.
   Render each view (RTX 3050 Ti: ~7.5 min a view at 768 samples, 1920 px):
   `blender -b --factory-startup --python render_plate.py -- deck.glb scene.json <hdr> <out> <persp|iso|top> 768 1920`
   `CTL_ONLY=<ctl>` renders just one control's frames, without the plate, for a quick look.
3. `node merge_controls.js <out> ../../site/assets/plates` copies plates and atlases and writes `controls.json`.
4. Bump `PLATE_V` in `site/deck3d.js`. vercel.json caches `assets/plates/` for a day, so without a new version tag browsers
   keep showing the old pictures.

Finish studies: `PLINTH=<plinth bump file>:metal|plastic[:r,g,b]` sets the plinth's paint in the render (both plinths are
`metal`, satin metallic, since 2026-12-09); `CTLS=as` renders only the listed controls' frames; `CTL_ONLY=<ctl>` skips the plate.

Tuning lives in `render_plate.py`: exposure (x.92 against three's AgX), bump strength (x.7 of bumpScale), sun angles,
the two softbox panels, the dark shadow-catcher floor, the arm roughness, the alpha threshold.
