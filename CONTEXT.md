# analog - the pipeline

The flow in one line: edit the site, review it with screenshots, ship it when asked.

| Stage | Job |
|---|---|
| `01_build` | edit the site, keep snapshots |
| `02_review` | screengrab and audit changes |
| `03_ship` | deploy to Vercel on request |

Each stage's own `CONTEXT.md` holds its inputs, outputs and check.

Factory (stable, every run): `_shared/analog-handoff.md`, `_shared/analog-launch-checklist.md`
Product: `site/` (the live artifact), plus each stage's `output/`

Status is whatever exists: a review is complete when `stages/02_review/output/` holds screenshots and any audit note.
