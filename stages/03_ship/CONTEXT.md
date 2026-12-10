# 03_ship - deploy on request

One job: publish the approved change to Vercel, only when the owner asks, without rolling back anyone else's work.

## Inputs
- Working (this run): `../../site/vercel.json`
- Reference (every run): `../../_shared/analog-launch-checklist.md`
- Reference (every run): `../../_shared/live-manifest.json` and `../../_shared/deploy-log.md` (written by `_tools/ship.js`)

Do NOT load: anything under `../01_build/versions/` or `../01_build/snapshots/`.

## Process
1. Confirm the owner asked for a deploy this turn. If not, stop.
2. Build a NEW staging folder in your scratchpad: copy `site/` (with `.vercel/`), then replace every file with the
   live version (fetch from https://analog-swart.vercel.app/). Never reuse an older staging folder: other sessions deploy often.
3. Apply only your change to that folder. If you re-render plates, bump `PLATE_V` in `deck3d.js`.
4. Deploy only through the guard, from the workspace root:
   `node _tools/ship.js STAGING --expect "index.html,assets/plates/*"` (dry run), then the same with `--go`.
   Name in `--expect` exactly the files you meant to change. Never run `vercel deploy` or `vercel --prod` by hand.
5. If it BLOCKS, a file differs from live that you didn't mean to change, or your copy is stale and would drop live
   lines. Put the live version back or rebuild staging. Don't add files to `--expect` just to get past it.
6. The guard re-fetches live, checks it matches, and logs the deploy. Then open the live URL and compare against the
   latest review screenshots.

## Outputs
- live deployment, `_shared/live-manifest.json`, a line in `_shared/deploy-log.md`

## Check
`ship.js` printed "Live matches STAGING", and a person opens the production URL and confirms it matches the local preview.
