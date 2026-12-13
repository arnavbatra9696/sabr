# analog: retention, referral and community concepts

Date: 2026-12-13. Concept stage, no code changed.

**How this was done.** Five council advisors answered independently. Three peer reviewers (not the usual five) scored the anonymised, condensed answers. The chairman verdict is mine. The audit lenses were applied inline rather than by loading each audit skill. There is no usage data, so every Kano class and bloat verdict below is a judgement to test, not a measurement.

## Council verdict

**Agreed**
- A referral dies at the door: phone wall, then Premium, then "make a developer app".
- Lend a record is the only concept understood at once. Liner notes belong inside it, not beside it.
- Needle drop and Blind sleeve should be cut. Most also cut Two sides and Sleeve wear.
- XP and levels work against a quiet product (four of five).
- With no counting, "do people come back" cannot be answered.

**Clashed**
- How a stranger hears a lent record. Previews keep "front to back" but cover built-in records only and last 30 seconds. Opening Spotify plays the whole record but allows skipping.
- How big to think. The Expansionist wants zines, radio stations and record shops as lenders. The rest say prove one person first.
- Record of the week. Useful only if written every week. A stale one looks abandoned.

**Caught in peer review**
- The recipient has no way to answer, so add "lend one back".
- Nobody set a success threshold.
- Spotify's developer-mode limits and public-use terms need checking before any public push. Not verified here.
- Lending is acquisition. A "finished it" reply is what brings the lender back.

**Recommendation.** Build one thing: a lent record that anyone can open on any screen. It shows the cover, the sender's note, and "Hear it whole in Spotify". Built-in records also get previews. "Set up the player" comes last. Add "lend one back". Accept that Spotify will let them skip; the friend asking is the rule.

**First step.** Watch five people who have never seen analog try the setup unaided. If fewer than three finish a record, fix the door before building anything social.

## Kano priority

| Order | Feature | Kano class | Verdict |
|---|---|---|---|
| 0 | Counting: link opened, record started, record finished | Prerequisite, not a user feature | Build first |
| 1 | Recipient page on any screen, no login | Must-be | Build |
| 1 | Lend a record with note | Performance | Build |
| 2 | Lend one back, carrying "I finished it" | Performance | Build |
| 3 | Liner notes inside the lent link, cap 3 | Attractive | Build after 1 and 2 are used |
| 4 | Your three card | Attractive (acquisition) | Cheap, do when 1 is out |
| 5 | Record of the week, on the front page, no calendar button | Attractive if weekly, reverse if stale | Only with eight picks written ahead |
| Later | Year in sides | Attractive, needs a year of data | Revisit December 2027 |
| Cut | Two sides | Indifferent (Lend with more state) | Cut |
| Cut | Needle drop | Indifferent, disappoints without presence | Cut |
| Cut | Blind sleeve | Indifferent, the title leaks | Cut |
| Cut | Sleeve wear | Indifferent, may read as damage | Cut |
| Never | Streaks, leaderboards, XP for sharing | Reverse | Do not build |

**To validate the classes**, ask five to ten listeners two questions per feature: "How would you feel if analog had this?" and "How would you feel if it didn't?" Answers: like it, expect it, neutral, can live with it, dislike it.

**Success threshold (my proposal).** Ten records lent to real people; within two weeks at least three finish one and at least one lends back.

## Existing features: bloat audit

| Feature | Verdict | Why |
|---|---|---|
| Weather and city in the player | **Remove** | Sends the visitor's IP to get.geojs.io and rough coordinates to open-meteo with no prompt (`index.html:4265-4279`). The comment says browser location; the code uses IP. I found no mention of it in the UI. |
| Beat sync | **Remove** | Asks the visitor to share their tab to make a light pulse. Chrome and Edge only, and offered again on return (`index.html:5111-5114`). |
| Two guides: first-run checklist and spotlight tour | **Merge** | Two ways to teach one player. Keep the checklist and the short "basics" tour, drop the "more" tour. |
| Tour step "For show. They don't change the sound" | **Remove** | Spends the visitor's attention on parts that do nothing. |
| Speed, tempo, anti-skate, counterweight, 45 adapter | **Keep, freeze** | Cheap once built and good portfolio craft. Indifferent to listening. |
| View: 3D, Iso, Top | **Simplify** | Drop Iso. It needed its own glow and settings patches. |
| Glow: Orb, Edges, Off | **Simplify** | Pick one glow plus Off. |
| Word-by-word lyric wipe | **Simplify** | Word times are spread from line times (`index.html:4365`), so it claims precision it lacks. Line highlight is enough. |
| Mini deck in its own window | **Question** | Second copy of the in-page mini player, supported browsers only. |
| XP, levels, crate +100 | **Retire, your call** | Rewards collecting, not listening. Keep the stamp and "Played 2×". |
| Star rating | **Question** | The one-line note carries the meaning and seeds liner notes. |
| Splash on every landing load | **Simplify** | First visit only. |
| Stamp card, one-line note, flip, surface noise, sounds | **Keep** | This is the product. |
| Auto-flip, add record, tracklist preview, explicit/clean, lyrics, demo, backup/restore | **Keep** | Each removes real friction or protects data. |

## Audit lenses, concept level

Skipped: Backend (no Rust or server), Structural (no new modules yet), DX (no developer-facing surface).

| Lens | Verdict | Findings |
|---|---|---|
| Design | Approve with changes | The lent sleeve should reuse the sleeve back and cream paper card. Needs states: built-in record, other record, broken link, long note, no cover. |
| UX | Needs rework | The phone rule hides everything (`index.html:782-783`), so the recipient page must be exempt. One primary action. Plain words on this page: no "crate", "XP" or "needle drop". |
| Frontend | Approve with changes | Onboarding and the Spotify redirect drop the query string, so hold the lent record in `sessionStorage`, as `arrivedFrom()` does for `?from`. Cap link length. Chat previews will show the generic share image without a server function. |
| Repo maintainer | Approve with changes | `index.html` is already very large. Put the recipient page in its own file. Delete features before adding. |
| Production readiness | Needs rework | No counting. Link text is untrusted: render with `textContent`, cap length, accept the cover only as an image id on Spotify's image host. Check Spotify's terms. |
| Performance | Approve with changes | The recipient page must not load three.js or the deck. Keep it light for phones. |
| Accessibility | Approve with changes | Readable note text, real links and buttons, focus order, reduced motion, alt text for the cover, and a text equivalent for the Your three image. |

**Overall:** approve Lend a record with changes. Everything else waits for numbers.
