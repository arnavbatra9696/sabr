# Unslop and copy audit: analog

Date: 2026-12-04. Screens checked: setup (step 1), shelf hero, crates, add-a-record dialog, sidebar, player, end-of-album card. All interface copy was pulled from `index.html` (283 strings) and read against the unslop signs, de-ai and humanizer.

## Verdict: light slop, polish mode

The look already has a direction: a dark listening room, an italic serif, a cream paper tracklist, and the spinning record as the one bright element. Keep the palette, type, layout and visuals. Fix only what is below. The Audio-Technica deck's layout, labels and logo stay untouched.

## Direction

- **Product:** a Spotify player that plays albums start to finish, in order, with no skipping.
- **Character:** patient, warm, a little stubborn.
- **World:** a record shop and a listening room at night: vinyl, paper sleeves, brass, lamp light.
- **Moments:** the spinning record on setup and on the shelf; the turntable with its paper tracklist in the player.
- **Signature:** record words, used exactly: needle, side, sleeve, run-out groove, "front to back".

## Copy

| # | Where | Now | Change |
|---|---|---|---|
| C1 | Shelf hero, under the headline | "Three crates, oldest to newest." | Wrong since Your Crate: visitors see four, and Your Crate keeps their order. Drop the count. |
| C2 | Shelf hero stat | "0 of 3 in your crate played front to back" | Counts Arnav's Crate but says "your crate". Count Your Crate for visitors and Arnav's Crate for the owner. |
| C3 | Toast after flipping | "Side B — set the needle down." | Em dash: "Side B. Set the needle down." |
| C4 | End-of-album card heading | "Played front to back." | Headings take no period. |
| C5 | Several messages | "isn’t", "didn’t" next to "isn't" | Use one apostrophe style (straight) everywhere. |
| C6 | Step 3 lead | "It's free, it's yours, and you won't have to wait on me." | Forced three-part list. Optional: "It's free, and you won't have to wait on me." |

Everything else reads like one person wrote it: no hype words, no exclamation marks, no chatbot wrappers.

## Visual

| # | Where | Sign | Change |
|---|---|---|---|
| V1 | Player, bottom of the tracklist | "27 min left in the album" is cut off by the card edge | Give it room so the line shows in full |
| V2 | Player header | The 3D and Crackle toggles, when on, are filled cream pills that look like the primary button | Show "on" as a quiet surface step with a small dot, so "Set the needle down" stays the one primary action |
| V3 | Shelf | The scroll cue bobs forever, and the "in progress" dot blinks forever | Bob three times then stop; make the dot still |
| V4 | Player and mini player | The Flip button pulses forever | Pulse a few times when a side ends, then hold still |
| V5 | Footer wordmark | The one gradient text on the site (brass fading out) | Optional: flat brass at low opacity |
| V6 | CSS | About 20 uppercase, tracked label rules that later rules override | Delete the dead rules. No visual change. |

## Left alone on purpose

The italic serif, the grain and the shader record (they're the world, not decoration); the stamp's bounce on the end-of-album card (a one-time moment); the deck itself.
