# Cover palette p192: accent and glow colours from the album art

Date: 2026-12-14. Changed: `site/index.html`. `accentFrom()` now uses `palFrom()`, which publishes `window.coverGlow`, and the orb module reads it (`readPal`, `shades`). Restore point: `stages/01_build/snapshots/index.pre-palette.html`.
Harness: `stages/02_review/harness/palette-harness.js` (38 covers: 32 real from demo.json, 6 synthetic stress cases). Screengrabs: `palette/old-vs-new.jpg`, `palette/live-deck-mamafication.jpg`.

## Method (after Material You's Score, Android Palette and CSS Color 4)

1. The cover at 48x48, converted to OKLab. Skin tones count a third (OKLCH hue 40-80, low chroma), near-black counts 0.4 and blown-out white counts 0.5.
2. k-means with k=8. The k-means++ seeding is deterministic, so a cover always gives the same answer.
3. Each cluster is scored the way Material scores colours: hue-family share within ±15° × 70, plus chroma relative to a target. Clusters under 1% of the cover, or with chroma under 0.035, are dropped.
4. Each family is shown by its most vivid well-populated member (C × √share). This keeps a dull mid-blue from standing in for Nevermind's bright blue.
5. Hue separation tries for 90° and relaxes to 15° until four colours fit, as Material does.
6. Accent: lightness is searched per theme until the colour passes WCAG 4.5:1 on that page's background. Gamut mapping holds hue and lightness and reduces chroma, as in CSS Color 4.
7. Glow: each colour is made into light, with lightness 0.68-0.78 and chroma at least 0.12. Missing orbs take analogous hues ±25° away, because opposite hues mix to grey as light.
8. Fallbacks:
   - Black-and-white covers keep warm white.
   - Near-grey covers (lead chroma under 0.045) get tinted white in their hue.
   - A grey cover whose only colour is a small logo (under 6% coloured) shows the logo colour on two orbs and tinted white on the other two.

## Results (38 covers)

| | Old | New |
|---|---|---|
| Accent contrast, dark page, lowest | 3.97:1 | 5.56:1 |
| Covers under 4.5:1 on the dark page | 4 | 0 |
| Accent contrast, light page, lowest | 1.20:1 | 4.82:1 |
| Covers under 4.5:1 on the light page | 35 | 0 |
| Glow hue spread (mean) | 46° | 63° |
| Teal and orange split cover | all orange | teal and orange |
| Faint-tint black-and-white covers (Love Deluxe, P-POP) | invented amber | warm white |

The harness's "fidelity" score (distance from the glow colours to the cover's 3 biggest k-means colours) went from 0.132 to 0.143, slightly worse. That score rewards matching the cover's dominant greys and blacks. The new method deliberately skips those and lifts colours so they work as light, so it reads worse on this measure without looking worse.

## Open

- Yellow and olive covers get a dark olive accent on the light page (Bass Rani: rgb(117,98,0)). It's readable, but it no longer looks yellow. Showing yellow on that page would need a non-text treatment.
- Opposite hues on the same cover (Starboy: red, yellow and blue) mix toward white where the orbs overlap. Watch it live, and dim the overlap if it washes out.
