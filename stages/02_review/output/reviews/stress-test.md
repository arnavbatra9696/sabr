# Stress test: accessibility, usability, latency, durability

2026-12-09 · local preview (127.0.0.1:8765) plus read-only GETs against the live site · screenshots in `stress-test/`

## What was and wasn't covered

- **Tested live in the browser:** the onboarding gate (all 4 steps), the "Your three" input, every boot error path (`?error`, a bogus `?code`, an expired or broken saved session, corrupted localStorage), and 200 random rapid clicks through the gate.
- **Read from the code only:** the home shelf, the player and the 3D deck. They need a real Spotify login, and I can't sign in for you. Those findings are marked *(code)*.
- **Not measured:** paint timings like LCP. The preview pane was hidden, so the browser reported no paint entries. A Lighthouse run in a visible Chrome would fill this gap.

## Fix first

| # | Area | Finding | Where |
|---|---|---|---|
| 1 | Durability | **Any brief error on startup logs the user out.** At boot, any `/me` failure other than 403 wipes the saved token and redirects to Spotify login. That includes being offline, Spotify 5xx, a 429, a DNS hiccup or a token refresh failing on the network. Someone who opens the laptop on flaky wifi loses the session. Only wipe it on 400/401 from the token endpoint; for network or 5xx errors, show "Can't reach Spotify, retrying" and back off. | `index.html:4384-4389` *(code)* |
| 2 | Durability | **No `not_ready` listener on the Web Playback SDK.** If the device drops offline mid-album (network change, laptop sleep), the deck keeps showing a spinning record with no sound and no message. `playback_error` and `autoplay_failed` are not handled either. | `index.html:3168-3171` *(code)* |
| 3 | Durability | **No WebGL context-loss handling.** After a GPU reset (sleep/wake, driver update, too many tabs) the 3D deck goes blank and stays blank until reload. Fall back to the SVG deck on `webglcontextlost` and rebuild on `webglcontextrestored`. | `deck3d.js:26` *(code)* |
| 4 | Accessibility | **Space and the arrow keys are taken over in the player.** The global handler only skips `input` and `textarea`. A keyboard user who tabs to Crackle, Auto-flip or Settings and presses Space drops or lifts the needle instead of pressing the button, and Up/Down change volume while a button or menu has focus. Skip the shortcut when focus is on `button, select, [role=slider], [role=switch], [contenteditable]`. | `index.html:4118-4121` *(code)* |
| 5 | Accessibility | **Screen readers can't use volume or start/stop.** Volume exists only as the 3D knob and the arrow keys, and start/stop only as the 3D button and the S key. Neither is in the accessibility tree, and volume changes aren't announced. Add a visually hidden `role="slider"` for volume and a real start/stop button (the needle already has `#needleBtn`). | `deck3d.js`, `index.html` *(code)* |

## Should fix

| # | Area | Finding | Where |
|---|---|---|---|
| 6 | Latency | **The studio HDRI is 1.23 MB after Brotli** (1.6 MB raw). It is about 60% of everything fetched after login, and it is preloaded on every visit with `max-age=0`. A 256 px HDR, or a prefiltered env map as `.webp`/KTX2, would look about the same on a record deck. | `assets/env/studio_small_09_1k.hdr` |
| 7 | Latency | **No cache headers on `assets/env`, `plates`, `tex` and `bake`** (they get `max-age=0, must-revalidate`), and every repeat visit revalidates about 2.4 MB. Add them to `vercel.json` the same way fonts and img are set up. The six deck plates (about 770 KB) also all download on idle, when only one is on screen. | `site/vercel.json`, `deck3d.js:837` |
| 8 | Latency | **index.html is 410 KB raw / 135 KB Brotli**: 140 KB of inline CSS and 230 KB of inline JS. The gate needs only a fraction of it. Locally, DOMContentLoaded landed at about 770 ms for a localhost file, which is mostly parse and eval. Splitting out the player JS (it loads after login anyway) would make first paint on mid-range laptops noticeably faster. | `site/index.html` |
| 9 | Durability | **No timeouts on third-party fetches** (lrclib, open-meteo, geojs, Spotify). If one hangs, the lyrics panel stays in its loading state for minutes. Add `AbortSignal.timeout(6000)` to each. | `index.html:3946-3950, 4019-4022` *(code)* |
| 10 | Durability | **429 is handled in only two places.** Elsewhere `api()` throws on a rate limit instead of honouring `Retry-After`. Fast crate flipping right after login is the likely trigger. | `index.html:2327` *(code)* |
| 11 | Usability | **The "Your three" parser splits at the last separator.** `IGOR, Tyler, the Creator` becomes album "IGOR, Tyler" by "the Creator", and `Earth, Wind & Fire` breaks the same way. A `\|` typed in a name corrupts storage (`AC\|DC Live` shows as "AC" / "DC Live"). Ignoring commas inside the suggested `Title — Artist` form, or letting Spotify search the raw string, avoids this. | `index.html:4300` |
| 12 | Durability | **"Your three" has no length cap.** A 10,000-character entry was accepted and stored. Add `maxlength="120"`. | `index.html:1604` |
| 13 | Accessibility | **The sleeve-note textarea in the finale has only a placeholder**, so it has no accessible name. Add `aria-label="Note for the sleeve"`. | `index.html:1974` |
| 14 | Privacy | **geojs.io receives the visitor's IP** for the weather, with no mention of it in the onboarding "analog can / can't" list. Consider asking first, or saying so. | `index.html:3946` *(code)* |

## Nits

- The 3D deck's capture-phase S listener runs even while you type in a dialog search box or with Ctrl held, so the start key animates on screen (`deck3d.js:754`). It is cosmetic only.
- A corrupted `ftb:picks` string (`"abc"`) shows up as three records named "a", "b" and "c". Use `Array.isArray` in `picks()`.
- The local `server.js` sends `.webp`, `.woff2` and `.hdr` as `application/octet-stream`, and it would serve `.env.local` to localhost. It is local only, and production correctly returns 404 for both.
- The 404 page on Vercel is a bare 79-byte default.

## What held up

- **Gate accessibility.** It has `lang`, a skip link, landmarks, and a sound heading order. No controls lack a name, there are no duplicate IDs or broken ARIA references, and no text fails contrast. No target is under 24 px (the remove "×" is 26 px). The focus ring is visible (`gate-focus-ring.jpg`), focus moves to each new step's heading, and errors are announced through `role="status"`.
- **Motion.** There are 51 reduced-motion rules, and JS checks it before view transitions, counters and scroll animations.
- **Dialogs.** The finale traps Tab and closes on Escape. The others are native `<dialog>`.
- **Boot error paths.** A denied login, a bogus auth code, an expired session and an unparseable token all land on the right step with a plain-language message, and none of them crash.
- **Injection.** Album names are written with `textContent`, so `<img onerror>` showed as text.
- **Rapid input.** 200 random clicks through the gate finished in about 2 s with no errors and a consistent step state.
- **CDN failure.** If three.js or the deck module fails to load, the SVG deck stays (the `webgl` class is never added).
- **Live server.** TTFB on `/` was 104-120 ms over 6 runs, with Brotli on and HSTS preload set. `.env.local` and `server.js` return 404 in production.

## Payload summary

| Stage | Transfer (compressed) |
|---|---|
| Gate (first visit) | ~135 KB HTML + 132 KB hero webp + ~75 KB fonts ≈ **340 KB** |
| After login, critical | three.js 205 KB + deck3d 38 KB + HDR 1.23 MB + textures/AO ~350 KB ≈ **1.8 MB** |
| After login, idle | 6 plates ≈ 770 KB, plus album covers from i.scdn.co |
