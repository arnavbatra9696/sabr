# analog: brand strategy (draft 1, 2026-12-21)

Built from `analog-handoff.md`, the unslop audit and the tokens already in `site/index.html`. Items marked **(open)** need Arnav's call. Palette, type and visual style at the bottom follow from the strategy above them, not the other way round.

## 1. Purpose

**Why analog exists:** so a person can stay with one record all the way through. It was built by someone who struggles to stay with one thing, for people who want to.

**Mission:** make finishing an album the normal way to listen again.

**Promise:** you put a record on, and it plays front to back, the way it was sequenced.

**Tagline (keep):** Whole records, front to back.

## 2. Audience

- **Primary:** people who already listen to albums as albums. Desktop, Spotify Premium, willing to spend two minutes on setup.
- **Second ring:** design and creative-code people who come for the turntable and stay for the idea.
- **Not for:** shuffle listeners, phone-first users, anyone who wants a full catalog or customization.

Their tension: they love albums but the streaming interface keeps pulling them to the next song. analog removes the pull.

## 3. Positioning

| | Spotify and other streamers | analog |
|---|---|---|
| Unit | the track | the record |
| Library | infinite | a few crates |
| Control | skip, shuffle, scrub | none, on purpose |
| Feels like | a feed | an object in a room |

**Positioning statement:** For people who still listen to albums as albums, analog is a record player for Spotify that plays whole records in order. Unlike a streaming app, it takes away skipping, so the record gets heard the way it was made.

**Category frame:** a listening room, not a music app. Never "player app", "platform" or "experience".

## 4. Personality

**Three words:** patient, warm, a little stubborn.

| Is | Is not |
|---|---|
| Quiet, handmade, one person talking | Hype, startup, "revolutionary" |
| Confident about its one rule | Apologetic about the constraint |
| Honest about limits (Premium, desktop, setup) | Salesy about them |
| Tactile, physical, slow | Gamified, glossy, neon |

Tension to manage: XP and levels are a light game layer inside a calm room. Keep them small, in the margins, never louder than the record.

## 5. Brand pillars (every design choice should serve one)

1. **Constraint as a feature.** No skipping, no scrubbing, no customizing. Show the rule, do not hide it.
2. **Curated over infinite.** A few crates, chosen by a person.
3. **Small and honest.** Says what it can and cannot do.
4. **Respect the artist.** Art and audio belong to their owners, streamed through Spotify.
5. **An object, not an app.** Paper, brass, wood, needle, sound.

## 6. Voice

Plain, one person talking. Existing rules stay: no hype words, no exclamation marks, no chatbot wrappers, no em dashes, no forced triads, headings without a period, straight apostrophes. Use the real words: needle, side, sleeve, run-out groove, front to back.

Sample lines in voice:
- "Pull a record from the crate."
- "Flip it at the end of the side."
- "A small thing I built."
- "Played front to back."

## 7. Visual direction, in one sentence

**A listening room at night: a dark room, a lamp, a paper sleeve, and one bright spinning record.**

Visual principles:
1. **The record is the only bright thing.** Everything else recedes.
2. **Paper and brass, not glass and glow.** Warm, matte, printed, slightly worn.
3. **Subtle effects only.** Grain, crackle and shader work stay at the edge of notice ("needs to be subtle").
4. **Physical metaphors in motion.** Things have weight: brake, spin-down, flip, needle drop. Ease out, no bounce.
5. **Quiet UI chrome.** Controls are small, mono, low contrast until needed.

Avoid: purple gradients, glows, glossy blobs, uppercase tracked marketing labels, emoji, pulsing badges, spined "book" sleeves (rejected 2026-12-01).

## 8. Color palette

The site already has a coherent set. Recommendation: **keep it, name it, and lock the roles** instead of inventing new colors.

**Roles**

| Role | Light (day) | Dark (room at night) | Use |
|---|---|---|---|
| Room | `#eee8dc` bone | `#0b0a09` near black | page background |
| Room, raised | `#e3dbca` | `#13110e` | panels, shelf |
| Ink | `#1d1a15` | `#efe8da` | main text |
| Muted | `#7a7164` | `#8e867a` | secondary text |
| Paper | `#fbf8f2` | `#ece5d5` | tracklist, sleeve, cards. Cream in both modes |
| Brass | `#946620` | `#c9a35b` | rules, labels, XP, the quiet accent |
| Lamp (accent) | `#c4702a` | `#c4702a` | one action at a time, needle, the stamp |
| Line | ink at 16% | white at 12% | hairlines |
| Wood | `#f6ead0` / `#d9bb86` / `#a98250` | `#4a3e30` / `#2e261d` / `#15110c` | plinth only |

**Rules**
- Color is for meaning. Brass says "this is information", lamp says "this is the thing to do or watch". Never both on one element.
- Paper stays cream in both modes: the sleeve is a physical object and does not invert.
- Album art supplies the loud color. The UI around it stays in the neutral and warm range, so every record looks right.
- Hold 4.5:1 contrast for body text. Check brass `#946620` on bone and `#c9a35b` on near black before using them for small text.
- **(open)** Which mode is the brand's home? The handoff calls it a dark listening room, but the light bone mode is the default in the CSS. Recommendation: dark is the hero (marketing, share image, splash), light is "daytime" and gets equal care.

## 9. Type system

Current: Space Grotesk (sans), EB Garamond Italic (serif), a mono for codes and fields. Recommendation: **keep the three-voice structure**, and give each a fixed job.

| Voice | Face | Job |
|---|---|---|
| Serif italic | EB Garamond Italic, 400 to 600 | Titles, record names, artist lines, the tagline. The human voice |
| Sans | Space Grotesk, 300 to 700 | Interface, buttons, labels, the machine printed on the turntable |
| Mono | current mono | Client ID, codes, XP numbers, timestamps |

**Rules**
- Serif is for what a person would say or write. Sans is for what the machine labels. Do not use serif for buttons or sans for the tagline.
- Italic serif at display sizes only (22px and up) with tight tracking (about -0.015em). Below that, use the sans.
- Sentence case everywhere. No uppercase marketing labels. Small tracked uppercase is allowed only where it is printed on the hardware itself (SIDE A, 33⅓ RPM, SPEED).
- Scale (starting point, desktop only): 12 / 14 / 16 / 22 / 30 / 44 / 72.
- **(open)** The wordmark. A name and logo have not been settled (the workbook's "Fifty names" is blank). Until then, "analog" set in the italic serif, lowercase, is the working wordmark.

## 10. Imagery and motion

- **Hero asset:** the 3D turntable. Show it in motion: needle drop, side flip, spin-down.
- **Share image and stills:** the record under a lamp in a dark room, paper tracklist beside it.
- **Texture:** paper grain, vinyl crackle, faint shader noise. Never on text.
- **Motion:** slow, weighted, ease-out. 300 to 600ms for UI, longer for the hardware. Honor reduced motion.
- **Sound is part of the brand:** crackle, needle, flip. Default to a low volume, toggleable.
- **Audio-Technica:** the LP120X look and logo appear on the turntable. In promo, do not imply endorsement. **(open)** Consider a generic deck mark.

## 11. What to decide next

1. **Home mode:** dark or light as the lead. Recommended: dark.
2. **Name and wordmark:** keep "analog" and design a lowercase italic wordmark, or run the fifty-names exercise first.
3. **Origin story:** public or private.
4. **Audio-Technica branding** in promo.
5. **Palette lock:** accept the roles in section 8 as the system and document them as CSS tokens.

## 12. Brand test

Before shipping anything, ask:
- Is the record still the brightest thing?
- Would one person say this out loud?
- Does color here mean something?
- Does it feel like an object or an app?
