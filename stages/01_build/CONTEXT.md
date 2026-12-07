# 01_build - edit the site

One job: change files in `site/` and keep a restore point.

## Inputs
- Working (this run): `../../site/index.html`
- Working (this run): `../../site/deck3d.js`
- Reference (every run): `../../_shared/analog-handoff.md`

Do NOT load: `versions/` (old design directions, v1 to v5) or `snapshots/` unless restoring.

## Process
1. Copy the file you will change into `snapshots/` as `<name>.pre-<change>.<ext>`.
2. Edit in `../../site/`. Preview with `start.bat` (port 8765).
3. Desktop only. Do not deploy from here.

## Outputs
- changed files -> `../../site/`
- restore points -> `snapshots/`

## Check
A person loads the local preview and confirms the change works. Screenshots go to `../02_review/output/`.
