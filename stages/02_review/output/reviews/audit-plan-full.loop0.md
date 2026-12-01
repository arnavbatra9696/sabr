# Full Spectrum Audit: analog, optimization pass

**Date**: 2026-12-02
**Mode**: Repo health, focused on performance
**Source**: working tree (`index.html`, `deck3d.js`). The folder is not a git repo.
**Lenses Run**: 4/10 (Frontend, Repo Maintainer, Production Readiness, Performance)
**Lenses Skipped**:
- Design, UX and Accessibility: covered by the design and copy audit earlier the same day.
- Backend: no Rust or Tauri code.
- Structural: single-file app; no new modules.
- DX: not a developer tool.

The audiorective skill was loaded as reference. The app is a single HTML file with no build step, and its audio graph is small: one looping noise bed plus short one-shot sounds. Adopting `@audiorective/*` would mean a bundler or extra CDN modules for little gain, so it is not recommended. One of its rules still applies: keep all audio work in one layer (`hwSnd`, `thunk`, `motorSfx`, `startFx`), never inside UI handlers. This app already does that.

---

## Master Verdict: APPROVE WITH CHANGES (changes applied)

The biggest cost was the three.js deck. It redrew the whole scene, including a 2048² soft shadow map, every frame, even when nothing moved. The hidden SVG deck was also rewritten every frame in 3D view. Both are fixed. Audio allocation per click is fixed. Nothing found leaks over a long listening session.

## Verdict by Lens

| # | Lens | Verdict | Critical | Recommendations |
|---|------|---------|----------|-----------------|
| 3 | Frontend | APPROVE WITH CHANGES | 1 | 2 |
| 6 | Repo Maintainer | APPROVE | 0 | 2 |
| 7 | Production Readiness | APPROVE WITH CHANGES | 0 | 2 |
| 9 | Performance | APPROVE WITH CHANGES | 2 | 3 |

## All Critical Issues (Must Fix)

| # | Issue | Lens(es) | File(s) | Impact | Fix (status) |
|---|-------|----------|---------|--------|-----|
| 1 | The 3D scene renders every frame, even when idle. | Perf, Frontend | deck3d.js `frame()` | Full GPU load (shadows, PBR, antialiasing at DPR 1.75) while the record is stopped. Battery drain and fan noise on laptops. | Render on demand. Physics still steps every frame; `renderer.render` runs only when a pose signature changes, a texture or the size is dirty, or 2 s have passed. **Done.** Measured idle: 4 renders in 18 frames. Spinning: every frame. |
| 2 | The shadow map is rebuilt every frame. | Perf | deck3d.js renderer setup | The 2048² PCF-soft depth pass doubles the cost of each frame. | `shadowMap.autoUpdate=false`. The shadow map now redraws only when a shadow-casting part moves more than 0.004. The platter and record are round, so spinning never needs it. **Done.** |
| 3 | The hidden SVG deck is repainted every frame in 3D view. | Perf, Frontend | index.html `paint()` | About 12 `setAttribute` calls per frame on an invisible SVG, which invalidates style and layout. | Split into `paintSvg()` (top view only) and `paintText()` (readout). `#albumLeft` is written only when its text changes. **Done.** |

## Cross-Cutting Concerns

| Concern | Flagged By | Root Cause | Unified Fix |
|---------|-----------|------------|-------------|
| Work done for things nobody sees | Perf, Frontend | Every loop assumed something changed each frame. | Dirty checks: a pose signature in 3D, view gating for the SVG, text compared before it is written. |
| Exponential easing never settles | Perf | `x += (t-x)*k` gets close to the target but never reaches it. The braking platter kept "moving" by about 1e-9 deg and blocked idle. | Compare with an epsilon (1e-5) instead of `!==`. |

## All Recommendations

| # | Recommendation | Lens | File(s) | Fix |
|---|---------------|------|---------|-----|
| 1 | Reuse noise buffers for click sounds. | Perf | index.html `hwSnd`, `thunk` | Three pre-made bursts per sound kind, chosen at random, and one cached thunk burst. Dial drags no longer allocate a buffer per detent. **Done.** |
| 2 | Run hover raycasting at most once per frame. | Perf, Frontend | deck3d.js `pointermove` | Hover picks are batched into one per frame (`requestAnimationFrame`). **Done.** |
| 3 | Cache DOM lookups on hot paths. | Frontend | deck3d.js `frame()` | `#player` is now cached as `playerEl`. `index.html` `frame()` still calls `$('#player')` each frame (cheap; left alone). |
| 4 | The Spotify SDK logs "onSpotifyWebPlaybackSDKReady is not defined" on load. | Prod Readiness | index.html script order | The SDK script tag loads before the callback is defined. Playback still works, but define `window.onSpotifyWebPlaybackSDKReady` before the SDK tag, or load the SDK on demand. **Follow-up.** |
| 5 | Building the surface-noise buffer (10.8 s, stereo) blocks the main thread for about 30–60 ms on the first needle drop. | Perf | index.html `makeSurface` | Build it when the app is idle (`requestIdleCallback`) after the player opens, or keep it as it is. It only runs once. **Optional.** |
| 6 | Make the `D3` debug hook opt-in. | Repo Maintainer | deck3d.js | It now also carries `stats` (frame and render counts). It is harmless, but it could be gated behind `?debug` like Test flip. |
| 7 | The project has no version control. | Repo Maintainer, Prod Readiness | the D:\FrontToBack folder | Backups live in scratchpads. `git init` would give real history and diffs. |

---

# Lens Reports

## 1. Design Engineer
**Skipped**: a design audit (taste skill) was completed earlier the same day, and its fixes are deployed.

## 2. UX Engineer
**Skipped**: covered by the UX copy review earlier the same day.

## 3. Frontend Engineer
**Verdict**: APPROVE WITH CHANGES

**Render path analysis**
- There are three `requestAnimationFrame` loops:
  - the app logic loop (index.html `frame`)
  - the film-grain shader (self-throttled to about 18 fps, skipped when the tab is hidden)
  - the three.js loop (deck3d.js `frame`)
- The logic loop must run every frame, because it drives `recAngle`, the arm and the needle lift. Its DOM output did not need to run every frame, and is now gated.
- The three.js loop's physics (keys, dials, slider) must step every frame. Its GPU render did not need to, and is now on demand.

**Type safety**: plain JS with no types. The lexical globals shared between the classic script and the module (`album`, `vol`, `view3d` and others) are a known coupling. They are documented in the session notes.

## 4. Backend Engineer
**Skipped**: no backend. `server.js` is a local static file server only.

## 5. Structural Engineer
**Skipped**: single-file app plus one module; no new boundaries.

## 6. Repo Maintainer
**Verdict**: APPROVE

**Convention checks**
- Patches follow the existing compact style.
- Comments explain *why*, for example: "the platter and record are round, so…".
- Backups were taken before each patch: `index.pre14.html` and `deck3d.pre14.js` in the session scratchpad.
- Recommendations 6 and 7 above.

## 7. Production Readiness
**Verdict**: APPROVE WITH CHANGES

**Failure modes**

| Failure | Behaviour |
|---------|-----------|
| WebGL unavailable | The 3D module fails; the SVG deck remains. |
| Tab hidden | All loops skip work; Chrome throttles requestAnimationFrame. |
| Texture loaded while idle | `dirty=true` forces a render. |
| Canvas resized | `ResizeObserver` sets `dirty=true`. |
| Anything missed by the signature | The 2 s fallback render repairs it. |

**Environment**
- `.vercelignore` excludes `.env*`, `server.js` and backups.
- See recommendation 4 for the Spotify SDK warning.

## 8. DX Engineer
**Skipped**: end-user music app, not a developer tool.

## 9. Performance Engineer
**Verdict**: APPROVE WITH CHANGES

**Resource budget, before → after**

| Resource | Before | After |
|----------|--------|-------|
| 3D renders while idle | every frame (60–144/s) | 1 every 2 s |
| Shadow-map passes while the record spins | every frame | only when the arm, record or keys move |
| SVG `setAttribute` calls per frame in 3D | ~12 | 0 |
| AudioBuffer allocations per click or detent | 1 | 0 (3 cached per kind) |
| Thunk buffer allocations in the run-out groove | 1 per 1.8 s | 0 |
| Hover raycasts | 1 per pointer event | ≤1 per frame |

**Long-session memory**
- The face and cover textures redraw into the same canvases, so there is no texture growth.
- One-shot audio nodes are released after `stop()`.
- The surface-noise source is created once.
- The 3 s `save()` interval writes a small localStorage entry.
- No leaks found.

**Measured**: in the built-in browser (throttled pane), idle showed 4 renders in 18 frames and spinning showed 155 renders in 155 frames.

## 10. Accessibility Engineer
**Skipped**: covered in the earlier audit (`aria-pressed` toggles, keyboard hint).
