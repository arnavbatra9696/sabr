# Full Spectrum Audit: SABR site

**Date**: 2026-12-26
**Mode**: Repo Health
**Source**: `stages/02_review/output/variations/sabr-swiss/` (the skin, build and relay) and what it does to `site/index.html`
**Lenses Run**: 10/10
**Lenses Skipped**: none. The lens checklists assume React, Zustand, Tailwind, Rust and Tauri; SABR is plain HTML, CSS and JS with one Node function, so those checks were read as their nearest equivalent.

"Fixed" means shipped to sabr-selects.vercel.app on 2026-12-26. "Open" means not changed.

---

## Master Verdict: APPROVE WITH CHANGES

The site works and has little design slop. The five critical faults found on the live site are fixed. What stays open is about the workshop rather than the page: there is no version control, and the workspace instructions still describe analog as the product.

## Verdict by Lens

Counts are of findings before the fixes.

| # | Lens | Verdict | Critical | Recommendations |
|---|------|---------|----------|-----------------|
| 1 | Design | APPROVE WITH CHANGES | 1 | 3 |
| 2 | UX | APPROVE WITH CHANGES | 2 | 3 |
| 3 | Frontend | APPROVE WITH CHANGES | 1 | 3 |
| 4 | Backend | APPROVE | 0 | 3 |
| 5 | Structural | APPROVE WITH CHANGES | 0 | 3 |
| 6 | Repo Maintainer | NEEDS REWORK | 2 | 3 |
| 7 | Production Readiness | APPROVE WITH CHANGES | 0 | 4 |
| 8 | DX | APPROVE WITH CHANGES | 1 | 2 |
| 9 | Performance | APPROVE WITH CHANGES | 1 | 4 |
| 10 | Accessibility | APPROVE WITH CHANGES | 2 | 3 |

## All Critical Issues (Must Fix)

| # | Issue | Lens(es) | File(s) | Impact | Fix | Status |
|---|-------|----------|---------|--------|-----|--------|
| 1 | The guide said "Click one to jump to it", but clicking a track does nothing, and jumping would break the no-skip rule | UX | `page.js` (from `site/index.html:5757`) | The guide teaches something false | The line now reads "Every track on the record, in order" | Fixed |
| 2 | Grey text in light mode was 4.0:1, and 2.7:1 in the footer | Design, Accessibility | `skin.css`, `styles.css` | Hard to read; fails WCAG AA | Darker grey: 5.3:1 on pages, 4.6:1 in the footer | Fixed |
| 3 | The footer rebuilt its crate links on every body class change, including changes made by scrolling | Frontend, Accessibility | `pages.js`, `paintFoot` | A keyboard user lost their place | Write only when the content changed | Fixed |
| 4 | When a save fails, the message sent people to "your profile", which SABR doesn't have | UX | `page.js` (from `site/index.html:2604`) | At the moment data is at risk, the instruction leads nowhere | "Open Your log and choose Save a backup." | Fixed |
| 5 | The hero turntable was a 1.5 MB PNG, and 4.1 MB of unused study covers were deployed | Performance | `skin.js`, `skin.css`, `index.html`, `build.js` | Slow first view on ordinary connections | WebP at 219 KB; unused files left out. The deployed skin went from 9.1 MB to 827 KB | Fixed |
| 6 | The workspace is not a git repository | Repo Maintainer | `D:\FrontToBack` | Snapshots by hand are the only undo, while two sessions edit the same folder | Put it under git, with secrets and `shots/` ignored | Open |
| 7 | `AGENTS.md` says the product is `site/` and never names the SABR folder, build or ship command | Repo Maintainer, DX | `AGENTS.md` | New sessions work on analog by mistake; it has happened | Add SABR's folder, build and ship commands | Open |

## Cross-Cutting Concerns

| Concern | Flagged By | Root Cause | Unified Fix |
|---------|-----------|------------|-------------|
| SABR is analog plus an overlay | Structural, Frontend, Repo, DX | The skin restyles and rewrites a separate app at build time | When analog is retired, copy the built app into its own SABR source folder and edit it directly |
| A second session's unfinished work sits in the build folder | Structural, Repo, Production | No branches | Git. On this ship the live copies of the remote files were staged so the unfinished work stayed out |
| Failures are invisible | Backend, Production | Errors go to the visitor's console only | A small error report, without personal data |

## All Recommendations

| # | Recommendation | Lens | File(s) | Status |
|---|---------------|------|---------|--------|
| 1 | One word for each thing: "Drop needle", "Hear the demo", "record player" | UX | `page.js` | Fixed |
| 2 | "I" only where Arnav is meant, so the interface no longer says "I'll reconnect" | UX | `page.js` | Fixed |
| 3 | "Save image" and "Restore a backup" in place of "Save card" and "Restore" | UX | `pages.js`, `index.html` | Fixed |
| 4 | Load fonts from the page head and not through a CSS import | Performance | `page.js`, `skin.css` | Fixed |
| 5 | Stop preloading analog's hidden hero photo (135 KB) | Performance | `page.js` | Fixed |
| 6 | Make the top links at least 24px tall to hit | Accessibility | `styles.css` | Fixed |
| 7 | Say what failed when a widget can't be linked | DX | `remote.js` | Fixed |
| 8 | Decide on the line under the top navigation: it is the last divider left on the pages | Design | `styles.css` | Open |
| 9 | Lift the unplayed grooves on the drawn record; they are 2.1:1 on the vinyl | Design | `styles.css` | Open |
| 10 | Remove old design-study rules (`.crate`, `.tabs`, `.strip`, `.pl`) and merge the v2, v3 and v4 layers | Repo, Frontend | `styles.css` | Open |
| 11 | Make every name replacement in `page.js` fail loudly, as `cut` does | Structural | `page.js` | Open |
| 12 | Return 400, not 502, when the relay gets a body of `null` | Backend | `api/remote.js` | Open, owned by the remote session |
| 13 | Add a content security policy and a framing rule | Production | `vercel.json` in `build.js` | Open |
| 14 | Let browsers cache `__skin/img` for a day | Performance | `build.js` | Open |
| 15 | Load crate covers as they come near the screen; most of the page's weight is about 100 covers | Performance | app shelf | Open |
| 16 | Host three.js and the fonts with the site | Production | app, `page.js` | Open |
| 17 | Check permission for the Audio-Technica name and model number on the deck | Production | deck render | Open |

---

# Lens Reports

---

## 1. Design Engineer

**Verdict**: APPROVE WITH CHANGES

| File | Visual Role | Risk |
|------|-------------|------|
| `styles.css` | Hero, pages, footer | Medium: four layers of overrides |
| `skin.css` | Shelf, sign-in, sidebar, pill | Medium: relies on `!important` |
| `index.html` | Page structure | Low |

**Slop audit.** No hue gradients, glows, emoji, tracked capitals, weights over 600 or pulsing elements. One accent, vermilion, used for the record and the needle. The screen would not fit another product: the drawn record, the sleeve buttons and the block letters belong to SABR. Verdict: light slop, so polish only.

**Direction, as built**
- Product: a record player for Spotify that plays whole albums in order.
- Character: patient, exact, a little stubborn.
- World: vinyl, sleeves and the deck.
- Moments: the deck in the hero, the record drawn to scale.
- Signature: a button is a sleeve with the record half out.

**Critical**: light-mode grey under 4.5:1 (fixed).

**Recommendations**: the navigation line (open), unplayed grooves at 2.1:1 (open), full stops removed from the footer headline (fixed).

### Design System Compliance
Colours are variables in both modes, apart from the vinyl black and groove grey, which are fixed on purpose. Spacing follows 8, 16, 24, 40, 64, 104, 168 in the newest layer; older layers still hold values such as 14 and 28 where nothing overrides them.

### Visual State Coverage
| Element | Hover | Focus | Active | Disabled | Loading | Empty | Error | Dark and light |
|---|---|---|---|---|---|---|---|---|
| Sleeve button | Yes | Yes | Yes | n/a | n/a | n/a | n/a | Yes |
| Line button | Yes | Yes | Yes | n/a | n/a | n/a | n/a | Yes |
| Log | Yes | Yes | n/a | n/a | No | Yes | n/a | Yes |
| Drawn album | Yes | Buttons only | n/a | n/a | No | n/a | No | Yes |
| Crates | Yes | Yes | n/a | Yes | Yes | Yes | Yes | Yes |

**Details**: Tokens PASS. States PASS. Mode parity PASS after the fix. Animation PASS. Consistency PASS.

---

## 2. UX Engineer

**Verdict**: APPROVE WITH CHANGES

### User Journey Map
| Step | Feedback | Mark |
|---|---|---|
| Land on the hero | Says what it is and what it needs | OK |
| Open the crates and flip through | Sleeves move, the caption changes | OK |
| Sign in: pick three, make an app, log in | Four numbered steps, demo offered | WARN: making a developer app is a lot to ask |
| Put a record on | The deck appears with the needle up | OK |
| Drop the needle | Sound, and the time moves | OK |
| Read the guide | Promised a jump that doesn't exist | FAIL, fixed |
| Side ends | Asked to flip | OK |
| Finish | Stamp and log entry | OK |
| Save fails | Sent to a missing profile | FAIL, fixed |

**Critical**: the false jump hint and the missing profile (both fixed).

**Recommendations**: one term per thing (fixed), specific button labels (fixed), the last lines of long albums fall under the fold on How it plays at 1280x720 (open).

### Interaction Consistency Check
"Put it on", "Drop needle" and "Lift needle" now mean the same thing everywhere. The remote uses Play and Pause for the motor, which suits a phone.

**Details**: Discoverability PASS. Flow PASS. Error recovery PASS after the fix. Feedback PASS. Consistency PASS after the fix.

---

## 3. Frontend Engineer

**Verdict**: APPROVE WITH CHANGES

| File | Role | Risk |
|------|------|------|
| `pages.js` (163 lines) | Log, drawn album, routes, sharing | Medium |
| `skin.js` | Mounts three shadow roots | Medium: later scripts depend on its order |
| `motion.js`, `sound.js` | Motion and sound | Low |

**Critical**: `paintFoot` rewrote the footer on every body class change (fixed; focus is confirmed to survive).

**Recommendations**: dead rules in `styles.css` (open); 119 lines with `!important` in `skin.css` (open, a result of the overlay); very long lines that make changes hard to review (open).

### Render Path Analysis
The drawn album updates once a frame and touches only grooves whose state changed. It stops when off screen or paused. `paintLog` rebuilds its list only on opening or sorting. The body observer still calls `paintFoot` often, but it now returns without touching the page.

### Type Safety Assessment
Plain JavaScript with no types. Album names and artists are escaped before they reach HTML. Shared record ids are checked against a 22-character pattern.

**Details**: Architecture PASS. State CONCERNS, app globals are read directly. Types CONCERNS. Rendering PASS. Bundle PASS after the fix.

---

## 4. Backend Engineer

**Verdict**: APPROVE

| File | Role | Risk |
|------|------|------|
| `api/remote.js` | Relay between the deck and phones | Low |

**Critical**: none.

**Recommendations**: a JSON body of `null` throws inside the main block and answers 502 instead of 400; the 150-a-minute brake counts per warm instance, so it is a courtesy and not a limit; a long volume drag could reach that brake.

### Error Path Analysis
| Origin | Path | What the listener sees |
|---|---|---|
| Store down or slow | Times out at 5 s, answers 502 | "The remote is having trouble. Try again." |
| Bad code | 400 | "Bad code." |
| Deck stream drops | Retries with a growing wait, 30 s at most | "Can't reach the remote service. Trying again." |
| Deck closed | `on: false` | The phone says the deck is off |

### Resource Lifecycle Audit
| Resource | Opened In | Closed In | On error | Risk |
|---|---|---|---|---|
| Store subscription | GET stream | Abort on close or at 270 s | Aborted | Low |
| Heartbeat timer | GET stream | After the stream ends | Cleared | Low |
| Address counter | Module | Cleared past 5,000 | n/a | Low |

Codes carry 60 random bits, travel in a header and are stored as hashes. Only known fields at known sizes reach a phone.

**Details**: Errors PASS. Concurrency PASS. Resources PASS. Message format PASS. File system not applicable.

---

## 5. Structural Engineer

**Verdict**: APPROVE WITH CHANGES

**Critical**: none.

**Recommendations**: some replacements in `page.js` pass silently when the text has changed; `pages.js` holds four jobs (album, log, routes, share image); app globals such as `crates`, `select` and `openAlbum` are an unwritten contract.

### Dependency Map
```
site/index.html (analog) --> page.js (rewrites text) --> build.js --> deployed index.html
                                                                       |
                                    skin.js --> three shadow roots <---+
                                       |
                 pages.js, motion.js, remote.js, sound.js --> app globals
                 remote.js <--> api/remote.js <--> /remote (phone, widget)
```
The weak arrow is from the skin to the app's globals: renaming one function in `site/` breaks SABR with no warning at build time.

### Boundary Crossing Analysis
| Crossing | Clean? | Notes |
|---|---|---|
| App text to SABR text | Partly | `cut` fails loudly, plain replacements don't |
| Skin to app functions | No | Globals |
| Deck to relay | Yes | Known commands and fields |

**Details**: Direction PASS. Coupling CONCERNS. Cohesion CONCERNS. Boundaries PASS. Change propagation CONCERNS.

---

## 6. Repo Maintainer

**Verdict**: NEEDS REWORK

**Critical**: no git, and `AGENTS.md` doesn't describe SABR (both open).

**Recommendations**: the live product sits in a folder called `variations`; `brand.html`, `player.html`, `data.js`, `unused-logo/` and 22 MB of `shots/` are study leftovers; the first line of `styles.css` still says "Design experiment only".

### Convention Compliance Checklist
| Convention | Status | Notes |
|---|---|---|
| File placement | CONCERNS | Product inside a review output folder |
| Naming | PASS | Short and consistent |
| Barrel exports, import order, type imports, path aliases | n/a | No bundler |
| No dead code | CONCERNS | Study rules and files |
| Structured logging | n/a | |
| No lint suppressions | n/a | No linter |
| Instructions present | FAIL | SABR is missing |

### Reuse Opportunities
`cutSides` already serves the page, the log and the share image. The groove radius code could be shared the same way.

**Details**: Organisation CONCERNS. Naming PASS. Imports not applicable. Reuse PASS. Lint not applicable.

---

## 7. Production Readiness

**Verdict**: APPROVE WITH CHANGES

**Critical**: none. `ship.js` blocked the first dry run because another session's unfinished remote work would have gone out, which is what it is for.

**Recommendations**: security headers, error reports, own copies of three.js and fonts, the trademark check (all open).

### Failure Mode Analysis
| Scenario | What Fails | User Impact | Recovery | Handled? |
|---|---|---|---|---|
| Spotify limits requests | Playback, search | Told how long to wait | Automatic | Yes |
| Connection drops mid-side | Sound | Needle stays, picks up there | Automatic or by hand | Yes |
| jsDelivr is down | 3D deck | Not tested in this audit | Unknown | Unknown |
| Browser data is cleared | Log, XP, crates | Lost without a backup file | Restore a backup | Partly |
| Storage is full | A change isn't saved | Message with the right place to go | Save a backup | Yes, fixed |
| Bad deploy | Site | Vercel rollback | By hand | Yes |

### Environment Checklist
| Concern | Dev | Prod | Gap? |
|---|---|---|---|
| Build output | `live.js` reads files live | `build.js` copies them | Small: `page.js` is cached until the preview restarts |
| Network | Memory store | Upstash | Known |
| Config | None | Two environment variables | Answers 503 if missing |
| Caching | None | Revalidates every time | No fault |

**Details**: End to end PASS. Recovery PASS. Data CONCERNS, one browser holds everything. Parity PASS. Observability CONCERNS.

---

## 8. DX Engineer

**Verdict**: APPROVE WITH CHANGES

Read for two people: a listener setting up a Spotify app, and whoever maintains the site.

**Critical**: `AGENTS.md` points new work at the wrong site (open).

**Recommendations**: `build.js` and `ship.js` need four hand-typed steps and a link folder from a temporary directory, so one `ship-sabr` command would be safer; there is no test that the skin still fits the app.

### Error Message Audit
| Scenario | Before | Needed | Now |
|---|---|---|---|
| Save fails | "Use Save a backup in your profile now." | A place that exists | "Open Your log and choose Save a backup." |
| Connection lost | "I'll reconnect as soon as I can." | What is happening | "Trying to reconnect." |
| Widget link fails | "That didn't go through. Try again." | What failed, what to check | "Couldn't link the widget. Check the code and your connection, then try again." |
| Wrong Client ID | "It's 32 letters and numbers, under Basic Information." | Nothing more | Unchanged |
| Wrong redirect address | Shows the exact address | Nothing more | Unchanged |

### Developer Journey
First build is quick, with no dependencies. Daily use is smooth until `page.js` changes, which needs a preview restart. Shipping is safe but fiddly.

**Details**: Errors PASS after the fix. Defaults PASS. Keyboard PASS. Discoverability CONCERNS. Workflow CONCERNS.

---

## 9. Performance Engineer

**Verdict**: APPROVE WITH CHANGES

**Critical**: 1.5 MB hero image (fixed).

**Recommendations**: font chain (fixed), wasted preload (fixed), image caching (open), covers loaded all at once (open).

### Resource Budget
| Resource | Before | Now | Concern? |
|---|---|---|---|
| Deployed skin | 9.1 MB | 827 KB | No |
| Hero turntable | 1.56 MB | 219 KB | No |
| Home page, uncompressed total | 18.8 MB over 153 requests | 17.9 MB on the live demo | Yes: covers, a 1.6 MB lighting file, 1.3 MB of three.js |
| Spotify API calls added | 0 | 0 | No |
| Timers | Two short ones for the remote | Same | No |

### Hot Path Analysis
The drawn album is the busiest code and runs only on screen. A spinning label, the hero record and the run-out icon pause off screen. The remote checks its state twice a second and returns at once when nothing is paired.

**Details**: Memory PASS. Network CONCERNS. Input and output PASS. Startup CONCERNS. Long sessions PASS by reading; no eight-hour run was made.

---

## 10. Accessibility Engineer

**Verdict**: APPROVE WITH CHANGES

**Critical**: contrast in light mode, WCAG 1.4.3, and focus lost in the footer, WCAG 2.4.3 (both fixed).

**Recommendations**: 24px link targets, WCAG 2.5.8 (fixed); pointing at a track to find its band works by mouse only, though it adds no information (open); no test with a real screen reader was made (open).

### Keyboard Navigation Walkthrough
| Step | Action | Expected Focus | Result |
|---|---|---|---|
| 1 | Open How it plays | The page heading | Yes |
| 2 | Tab | Albums, Pause, then the links | Yes, with a visible outline |
| 3 | Escape | The page closes | Yes |
| 4 | Footer links | Focus stays while the page changes | Yes, fixed |
| 5 | Arrow keys on a crate | Next sleeve | Yes, checked earlier today |

### ARIA Checklist
| Element | Role | Label | States | Keyboard |
|---|---|---|---|---|
| Page layer | dialog | Page name | Everything behind is inert | Escape |
| Album picker | group | "Draw another album" | Pressed | Yes |
| XP bar | progressbar | Yes | Value | n/a |
| Drawn record | Hidden from readers | The track list says the same | n/a | n/a |
| Messages | Live region | "Notifications" | n/a | Yes |

Every visible control has a name, and no image lacks alt text.

**Details**: Screen reader PASS by inspection. Keyboard PASS. Focus PASS after the fix. Contrast PASS after the fix. Motion PASS, reduced motion is honoured.

---

# Copy pass

Checked against the voice section of `_shared/brand-strategy.md`: warm, plain, unhurried, no hype. No AI vocabulary, exclamation marks or dashes were found. These lines changed; every other line stayed.

| Where | Before | After | Why |
|---|---|---|---|
| Hero | It plays whole albums, front to back, in order. | It plays whole albums, front to back. | Said the same thing twice |
| House rules | An album is a finished piece of work. SABR leaves it alone. | Every record plays as intended, from the first track to the last. | A saying with a staged second line; "as intended" is the brand's own phrase |
| Drawn album | 9 tracks, two sides, one order. | 9 tracks on two sides. | A list of three built for rhythm |
| Log | Today's record. Everyone gets the same one | Today's record, the same for everyone | Two sentences with one full stop |
| Footer | Put a record on. Take your time. | Put a record on and take your time | No full stops on headlines |
| Footer | Sabr is patience. | Sabr means patience. | Says it is a translation |
| Sign-in | A turntable for your Spotify. | A record player for your Spotify. | Same name as the hero |
| Sign-in | Try the demo | Hear the demo | Same label on every step |
| Demo end | Set up the full version | Connect Spotify | Names the action |
| Messages | Set the needle down | Drop the needle | Matches the button |
| Log | Save card, Restore | Save image, Restore a backup | Say what you get |

**Alternatives for the house rules line**: "SABR plays an album the way it was released" (plainer), "पूरा सुना करो" (the brand's playful line; needs Arnav's call).

**Localization**: "front to back", "run-out groove" and "crate" need a local equivalent, not a literal one. सब्र stays in Devanagari.
