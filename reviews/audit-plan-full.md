# Full Spectrum Audit: analog, loop 1

**Date**: 2026-12-02
**Mode**: Repo health (general), plus an AARRR funnel lens
**Source**: working tree (`index.html` 212 KB, `deck3d.js` 40 KB). Not a git repo. The previous audit is kept at `reviews/audit-plan-full.loop0.md`.
**Lenses Run**: 9/10 plus AARRR
**Lenses Skipped**: Backend (no server code ships; `server.js` is local only)

Measured locally at 1440×900 on the onboarding gate (`?bye=1`): DOMContentLoaded 345 ms, load 392 ms, 597 DOM nodes, no console errors, no unnamed controls, heading order correct (H1 then H2).

---

## Master Verdict: APPROVE WITH CHANGES

The app is in good shape after loop 0. The biggest remaining cost is paid by the people the X post brings in: before they log in, the gate downloads and starts the whole 3D deck (three.js, about 205 KB compressed) and Spotify's SDK, and asks for the high-performance GPU, all for a screen that shows neither. The funnel has a bigger problem than speed, though: nothing is measured, so you cannot tell where visitors drop off.

## Verdict by Lens

| # | Lens | Verdict | Critical | Recommendations |
|---|------|---------|----------|-----------------|
| 1 | Design Engineer | APPROVE | 0 | 1 |
| 2 | UX Engineer | APPROVE WITH CHANGES | 0 | 2 |
| 3 | Frontend Engineer | APPROVE WITH CHANGES | 1 | 2 |
| 4 | Backend Engineer | Skipped | – | – |
| 5 | Structural Engineer | APPROVE | 0 | 1 |
| 6 | Repo Maintainer | APPROVE WITH CHANGES | 0 | 2 |
| 7 | Production Readiness | APPROVE WITH CHANGES | 0 | 2 |
| 8 | DX Engineer | APPROVE | 0 | 1 |
| 9 | Performance Engineer | APPROVE WITH CHANGES | 2 | 2 |
| 10 | Accessibility Engineer | APPROVE | 0 | 1 |
| + | AARRR funnel | NEEDS WORK | 1 | 3 |

## All Critical Issues (Must Fix)

| # | Issue | Lens(es) | File(s) | Impact | Fix |
|---|-------|----------|---------|--------|-----|
| C1 | The 3D deck loads and starts on the gate and home screens. three.js (about 205 KB compressed, about 1.2 MB to parse), a WebGL2 renderer with `powerPreference:'high-performance'`, an environment map and shadows all start before login. | Perf, Frontend, AARRR (Activation) | `index.html:2545`, `deck3d.js:13-20` | First-time visitors pay for a deck they can't see yet. Main-thread time during onboarding, and on dual-GPU laptops the discrete GPU wakes up. | Import `deck3d.js` only once the visitor is logged in (home or player view), at idle time, so it is ready before they open a record. |
| C2 | The hero and gate shader calls `getComputedStyle(document.body)` on every frame (`bg()`). | Perf | `index.html` shader `draw()` | Forces a style recalculation 60 times a second while the hero or gate is on screen. | Read `--bg` once and again only when the body class changes. |
| C3 | Nothing is measured: no page views, steps or plays. | AARRR | the whole app | You can't tell how many X visitors reach step 2, finish making an app, or play a record. Every funnel decision is a guess. | Turn on Vercel Web Analytics (cookieless). Add custom events for gate step views, Client ID saved, login success, first record played and log out. This needs a Vercel dashboard change, so it needs your yes. |

## Cross-Cutting Concerns

| Concern | Flagged By | Root Cause | Unified Fix |
|---------|-----------|------------|-------------|
| Logged-in code runs for visitors who are not logged in. | Perf, Frontend, Prod, AARRR | Everything loads at boot in one file. | Gate heavy work on login: the deck module (C1) and the Spotify SDK (R3). |
| The funnel can't be seen. | AARRR, UX, Prod | No analytics and no error reporting. | C3. Errors can go out as events in the same place. |

## All Recommendations

| # | Recommendation | Lens | File(s) | Fix |
|---|---------------|------|---------|-----|
| R1 | Film grain wakes `requestAnimationFrame` 60 times a second but draws only about 18. | Perf | `index.html` `film()` | Use a 55 ms `setTimeout` loop, and stop it when the tab is hidden. |
| R2 | The film overlay uses `mix-blend-mode:soft-light` on a full-screen fixed layer. | Perf, Design | CSS `#film` | It costs compositing over everything, including the 3D deck. Keep the look, but pause redraws while the player is on screen. |
| R3 | The Spotify SDK `<script>` loads on every visit and before its callback exists, so the "onSpotifyWebPlaybackSDKReady is not defined" warning comes back. | Prod, Perf | `index.html:1162`, `:1865` | Inject the SDK script inside the player-ready promise, after login. |
| R4 | Step 2 ("Make your Spotify app") is the biggest drop-off risk: four outside steps on another site. | UX, AARRR (Activation) | gate step 2 | Show a progress cue ("Step 2 of 3, about 2 min") and keep the Client ID when the tab reloads (already saved). Measure it first (C3). |
| R5 | There's no referral loop. Visitors can't share a record or the app from inside it. | AARRR (Referral) | player | A "Share this record" button that copies the `analog-swart.vercel.app/?from=share&album=ID` link. The OG image and description are already good. |
| R6 | Revenue for a portfolio project means contact or hire, and `OWNER.x` is empty, so the guest list has no direct channel. | AARRR (Revenue) | `OWNER` | Add your X handle. |
| R7 | Retention already works: last record, the cover on the label, and position saved every 3 s. There's no "pick up where you left off" prompt on home. | AARRR (Retention), UX | home | A small "Continue: <album>, side A, track 4" card at the top of the crates. |
| R8 | Old builds (`index.v1-v5.html`, `local.html`) sit in the project root. They are excluded from deploys. | Repo | root | Move them to `_archive/` and `git init`. |
| R9 | Fonts and images rely on Vercel's default caching. | Prod | `vercel.json` | Add `Cache-Control: immutable` headers for `/assets/fonts/*`. |
| R10 | The `D3` debug hook is always on. | DX, Repo | `deck3d.js:392` | Gate it behind `?debug`. |
| R11 | Contrast is fine on the gate. Re-check muted text on the light sleeve paper. | A11y | tracklist | Spot-check in loop 2. |

---

# Lens Reports

## 1. Design Engineer
**Verdict**: APPROVE. The gate and hero match: the same shader, photo panel and type. The cover rotation fades and crossfades with ease-in-out. One note: the film overlay's soft-light blend affects everything, and it is a cost (R2).

## 2. UX Engineer
**Verdict**: APPROVE WITH CHANGES. The journey runs: arrive (personal kicker) → needs → make your app → connect → tour (flip, open, needle). One action per step, back links, and inline validation work. The step 2 drop-off risk (R4) and the missing resume entry point (R7) remain.

## 3. Frontend Engineer
**Verdict**: APPROVE WITH CHANGES. C1 (the module loads at boot), C2 (style read every frame), R3 (SDK order).

## 4. Backend Engineer
**Skipped**. No server code ships.

## 5. Structural Engineer
**Verdict**: APPROVE. One 2,679-line HTML file plus one module. Workable for a solo project; the patch-script workflow is the only safe way to edit it. Split out CSS and JS only if it keeps growing.

## 6. Repo Maintainer
**Verdict**: APPROVE WITH CHANGES. R8 (old files, no git), R10.

## 7. Production Readiness
**Verdict**: APPROVE WITH CHANGES. No console errors on the gate. `.vercelignore` keeps the secrets and backups out. There's no error telemetry (C3), and caching uses defaults (R9).

## 8. DX Engineer
**Verdict**: APPROVE. `?debug` exists for Test flip; extend it to D3 (R10).

## 9. Performance Engineer
**Verdict**: APPROVE WITH CHANGES.

| Resource on the gate | Now | After C1 and R3 |
|---|---|---|
| WebGL contexts | 3 (hero/gate shader, film, three.js deck) | 2 |
| JS downloaded before login | three.js (about 205 KB br), deck3d (40 KB), Spotify SDK | none of these |
| Style recalculations per frame (hero) | 1 forced | 0 |

## 10. Accessibility Engineer
**Verdict**: APPROVE. Every visible control has a name, focus moves to the step H1, the reduced-motion paths hold, and the decorative canvases are `aria-hidden`. R11.

## + AARRR Funnel
**Verdict**: NEEDS WORK, because it can't be measured.
- **Acquisition**: good. `?from=x|portfolio` personalisation, OG card, description.
- **Activation**: the step 2 app setup is the cliff (R4). Gate speed (C1).
- **Retention**: good under the hood. No visible resume path (R7).
- **Referral**: none (R5).
- **Revenue**: portfolio contact. The X handle is missing (R6).
- **Measurement**: none (C3).

---

## Loop 1 outcome (council verdict applied)

Shipped: C1 (the 3D deck loads after login), R3 (the Spotify SDK loads after login, with its callback defined first), C2 (`--bg` is cached), R1 (film grain wakes at about 18/s), plus a step 2 line that reassures about the Client ID.
Measured on the gate: 11 requests became 5. three.js, the deck and the SDK are not fetched until the home view, and there are no console errors.
Waiting on the owner: C3 analytics (needs a Vercel dashboard yes) and R6 (X handle).
Loop 2 candidates from the council: a silent "see it play" clip above the wall; a fresh-browser smoke test before the X post; success thresholds per step; a "request access" path on the allowlist.
