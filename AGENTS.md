# SABR (Front to Back) - workspace entry

SABR plays an album in order and stops at the end of each side until you turn the record over. It is live at https://sabr-selects.vercel.app.

**"The site" means SABR.** analog, in `site/`, was the stepping stone. SABR is still built from its code, so leave `site/` unchanged unless the owner asks for analog by name.

## Where things live

| Folder | What it holds |
|---|---|
| `stages/02_review/output/variations/sabr-swiss/` | **SABR's source.** The folder name is historical; this is the live product |
| `site/` | analog, the app SABR is built on. Read only for SABR work |
| `stages/` | analog's pipeline notes: build, review, ship. Review pictures and audits go in `stages/02_review/output/reviews/` |
| `_shared/` | brand strategy, product handoff, deploy logs |
| `_tools/` | `ship.js` is the only way to deploy; `bake_crate.js` builds records added in the browser into Arnav's Crate; `links.py` checks links and input paths; `sabr-link/` holds SABR's Vercel link (not in git) |
| `_archive/`, `_templates/` | unused files, and a blank stage contract |

## SABR's files

| File | Job |
|---|---|
| `page.js` | turns `site/index.html` into SABR's page: words, name, fonts. `cut()` fails loudly if analog's text has changed |
| `deck.js` | SABR's changes to `site/deck3d.js`, made as it builds: the anti-skate dial is locked at 0 |
| `skin.js`, `skin.css` | mount the hero, pages and footer; style the shelf, sign-in, sidebar and dialogs |
| `index.html`, `styles.css` | the hero, How it plays, Your log and the footer |
| `you.js` | For you: surprise picks, albums from their own Spotify (only when asked), and records on trial before they join a crate |
| `pages.js`, `motion.js`, `sound.js` | the pages' behaviour, motion and sound |
| `intro.js`, `setup/intro_*.mp4` | the splash film, its landing on the hero and its sound. Rendered by `bake-setup.js` with `bake-intro-scene.js`; keep the timings in both in step. `_hd` is 2560 wide, for screens with more than 1920 real pixels across. Keep it clean and sharp: no grain or dust, very little blur (owner, 2026-12-28) |
| `kern.js` | sets every large title letter by letter and lines up its left edge. The hero headline is set by hand in `index.html` |
| `remote.js`, `remote/`, `api/remote.js` | the phone remote. Change its state fields in all three together. The computer holds its line open only while a phone is about, then naps and looks in every 15 seconds: an open line uses up Vercel's free hours ([why](stages/02_review/output/reviews/sabr-scale-2026-12-29.md)) |
| `fonts.css` | the typefaces' rules, served by SABR. Never link to fonts.googleapis.com: when it was slow, the whole page stayed blank |
| `about/`, `records.js`, `seo.js`, `seo/` | the About page at `/about`, its answers added as structured data; the list of records at `/records`, made from the crates as it builds; robots, sitemap, `llms.txt`, manifest and structured data. Keep their facts in step with the site |
| `build.js`, `live.js` | make the deployable copy; run the local preview |

## Work on SABR

1. Preview with the `sabr` entry in `.claude/launch.json` (port 8768). Restart it after editing `page.js`.
2. Check dark and light at 1280x720, 1440x900 and 1920x1080.
3. Commit, one commit per change, before you ship.
4. Build into a NEW folder: `node stages/02_review/output/variations/sabr-swiss/build.js STAGING`
5. Copy `_tools/sabr-link/.vercel` into STAGING.
6. Dry run: `node _tools/ship.js STAGING --project sabr --expect "<files you changed>"`. Then the same with `--go`.
7. If it blocks, another session's work differs from live. Put the live version in STAGING. Don't widen `--expect` to get past it.

## Standing rules

- Voice and look: the [SABR Brand Guidelines](https://claude.ai/artifact/TmeRwukpwuEGN6yLTrWrzS), on the site and remote since 2026-12-28; background in [brand-strategy.md](_shared/brand-strategy.md). Keep the hero, shelf and player as they are.
- Logo files and the icon renderer are in `_shared/logo/`; the guideline sources and PDF are in `_shared/brand-guidelines/`.
- Logo: the wordmark is always flat, in one colour (`mark.js`). The steel icon is for home screens, notifications, the splash, and on the site at 48 px and up near the name (owner, 2026-12-28), but not on the About page: light steel in dark mode, dark steel in light mode, so it stands out (owner, 2026-12-28). In the footer it is 48 px; the sign-in panel has the wordmark alone. Browser tabs always use light steel (`tab.png`), because dark steel can't be seen on a dark tab.
- SABR's own words never say "front to back" or "a record player for Spotify".
- Brand work leaves animations and mechanisms alone (owner, 2026-12-28), even where the guidelines' motion page differs.
- Splash: the name fades where it is and never travels (owner, 2026-12-28). Signed in, or in the demo, a three-second film (`intro.js`) sweeps from a close-up into the hero, with sound once the person has clicked on SABR (owner, 2026-12-28).
- The hero's record carries SABR's orange label and keeps turning, so the film lands with no change of label (owner, 2026-12-28).
- Desktop only: phone widths show a desktop-only message. The remote at `/remote` is the exception.
- Deploy finished, tested changes without asking (owner, 2026-12-24). Screengrab visual changes as proof.
- Never run `vercel deploy` by hand: on 2026-12-10 a stale staging folder rolled the plinth back.
- Keep Spotify calls near zero, and never use the iTunes or Apple API.

## Git

- Every earlier version is in the history, rebuilt on 2026-12-26 from deployments and saved copies. Each commit names the conversation it came from: `git log --grep="Site stress testing"`.
- Several sessions can edit this folder at once. Commit only your own files, by name. Never `git add -A`, and never discard changes you didn't make.
- Git replaces copying files to `snapshots/`.

## analog, only when asked

[01_build](stages/01_build/CONTEXT.md), [02_review](stages/02_review/CONTEXT.md), [03_ship](stages/03_ship/CONTEXT.md), [analog-handoff.md](_shared/analog-handoff.md). Preview with `start.bat` (port 8765).
