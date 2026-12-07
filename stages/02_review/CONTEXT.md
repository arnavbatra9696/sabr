# 02_review - screengrab and audit

One job: record what a change looks like and write down audit findings.

## Inputs
- Working (this run): `../01_build/CONTEXT.md`
- Reference (every run): `../../_shared/analog-handoff.md`

Do NOT load: old folders under `output/reviews/` unless comparing before and after.

## Process
1. Screengrab the changed area from the local preview into `output/reviews/<topic>/`.
2. Write audit findings as `output/reviews/<topic>.md`.
3. Variation experiments live in `output/variations/` and stay out of `site/index.html` until chosen.

## Outputs
- screenshots and audit notes -> `output/reviews/`
- design variations -> `output/variations/`

## Check
A person views the screenshots and accepts or sends the change back to 01_build.
