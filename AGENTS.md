# analog (Front to Back) - workspace entry

analog is a record player for Spotify that plays whole albums front to back, in order. What leaves this workspace is the static site in `site/`.

## Where things live

| Folder | What it holds |
|---|---|
| `site/` | the product and the Vercel web root: `index.html`, `deck3d.js`, `assets/`, `vercel.json`, `server.js` |
| `stages/` | the pipeline in order: build, review, ship |
| `_shared/` | factory: product handoff and launch checklist, stable across runs |
| `_archive/` | unused (testalbum, loose images). Never deleted, never read by default |
| `_templates/` | blank stage contract to copy for a new stage |
| `_tools/` | `ship.js` is the only way to deploy (blocks rollbacks); `bake_crate.js` builds records added in the browser into Arnav's Crate; `links.py` checks every link and input path |

## Route by task

| If | Go to |
|---|---|
| changing the site | [01_build](stages/01_build/CONTEXT.md) |
| screenshots or audit of a change | [02_review](stages/02_review/CONTEXT.md) |
| deploying | [03_ship](stages/03_ship/CONTEXT.md) |
| product background, copy, positioning | [analog-handoff.md](_shared/analog-handoff.md) |
| local preview | run `start.bat`, or the `app` entry in `.claude/launch.json` (port 8765) |

## Standing rules

- Desktop only: phone widths show a desktop-only message. No phone checks.
- Deploy finished, tested changes without asking (owner, 2026-12-24). Screengrab visual changes as proof.
- Deploy only with `node _tools/ship.js STAGING --expect "<files you changed>" --go` (see [03_ship](stages/03_ship/CONTEXT.md)). Never `vercel deploy` by hand: on 2026-12-10 a stale staging folder rolled the plinth back.
- Before a risky edit, copy `site/index.html` to `stages/01_build/snapshots/` first.
