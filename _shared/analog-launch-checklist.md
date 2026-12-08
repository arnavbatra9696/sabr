# analog: pre-launch checklist

Goal: listening community first, internships second. Tick as you go. Items marked (verify) are things I couldn't confirm from the files, so check them yourself.

## Schedule (set 2026-12-07)
Public launch: **Tuesday 5 Jan 2027**, the first full working week, when people are back and on socials. Testing starts now.

| Dates | Focus |
|---|---|
| 7-13 Dec | Test round 1: 3-5 close friends and family, guest list plus bring-your-own-app. Put "Premium required" everywhere. Fix setup snags. |
| 14-20 Dec | Test round 2: 10-15 people, mix of guest-list and bring-your-own-app. Start brand strategy and identity. |
| 21 Dec - 1 Jan | Design pass: type system, visuals, hero, footer. Ship quiet updates to testers. Collect their finished-record stories. |
| 2-3 Jan | Final stranger test, share image, setup video, posts written and scheduled. No new features. |
| Mon 4 Jan | Rest day, last checks, line up first listeners. |
| **Tue 5 Jan** | **Public launch.** Be online all day. |
| 6-31 Jan | Fix top setup problems, record of the week, first listening party. |

Rules: no deploys unless you ask. Keep the 25 Dec - 1 Jan stretch light, since people are away. Slip the launch to Tue 12 Jan rather than ship a rushed identity.

## 1. Decide (30 minutes, do these first)
- [ ] Pick the launch date and the first audience (friends and family, then a small community, then public).
- [ ] Decide who gets the first guest-list seats. Spotify caps them at a handful, so list names now.
- [ ] Decide how people request a guest-list seat (DM, form, or the "Message on X" button) and where requests land.
- [ ] Decide whether to keep the Audio-Technica logo and look in public promotion, and never imply their endorsement.
- [ ] Finish the brand workbook (`stages/02_review/output/reviews/brand-workbook.pdf`): why it exists, one listener, values. Even half of it sharpens the launch copy.
- [ ] Decide on a name/domain beyond `analog-swart.vercel.app` (optional; the "Fifty names" exercise is blank).

## 2. Product must-haves
- [ ] **Say "Spotify Premium required" everywhere a seat is requested:** setup screen (already lists it), request message, social posts, README. (verify the "Message on X" template says it)
- [ ] Walk the whole setup as a stranger on a fresh browser profile: create Spotify app, redirect URI, tick Web API and Web Playback SDK, paste Client ID, log in, play a record. Time it. Fix anything that confuses you.
- [ ] Confirm the redirect URI shown in setup matches production exactly (`https://analog-swart.vercel.app/...`).
- [ ] Test with a **non-Premium account**: what do they see? The page should say clearly why they can't play. (verify)
- [ ] Test a guest-list account (not yours) end to end.
- [ ] Confirm the owner exception behaves: you skip "Your three"/Your Crate, everyone else gets them and still sees Arnav's Crate. `OWNER_OFF` should be false.
- [ ] Test a finished record: end-of-album card, XP, crate progress, "Play it again".
- [ ] Test in Chrome, Edge and Firefox, and Safari if possible (Web Playback SDK and three.js differences). Desktop widths only.
- [ ] Check the desktop-only message at phone widths shows (no phone fixes needed).
- [ ] Check a slow connection and a returning visit (does the splash/loader feel fine?).
- [ ] Check what happens when a track is unavailable in a visitor's country (regional restrictions) or Spotify is open on another device.
- [ ] Add a visible way to send feedback or report a bug (X handle, email or form).

## 2b. Product design and brand (do before making launch assets)
Order matters: strategy first, then identity, then type and visuals, then hero and footer. Existing material to build on: `stages/02_review/output/reviews/unslop-audit.md` (direction: dark listening room, italic serif, cream paper tracklist, spinning record as the one bright element) and `stages/02_review/output/reviews/brand-workbook.pdf`.

### Brand strategy
- [ ] Finish the brand workbook: the record that did it, the enemy (skipping), one listener, values that cost something, purpose and mission.
- [ ] Write a one-page brand strategy: purpose, mission, audience (listening community first), positioning against Spotify's shuffle-first design, three values, voice.
- [ ] Write the voice rules as a short do/don't list (plain, warm, a little stubborn; record words used exactly; no hype, no exclamation marks, no em dashes).
- [ ] Settle the name and tagline ("Whole records, front to back") and where each is used.

### Brand identity
- [ ] Design an analog wordmark/logo that is yours (today the turntable carries Audio-Technica's logo; decide what stays).
- [ ] Make a small mark for favicon, app icon, share image and avatar; test it at 16px and 512px.
- [ ] Define colour: a named palette (room dark, lamp brass, sleeve cream, plus one accent) with contrast checked for text.
- [ ] Define the visual language for sleeves, stamps (the end-of-album card), badges and XP, so they feel like one family.
- [ ] Write a one-page identity sheet (logo rules, colours, type, spacing, do/don't) so launch assets stay consistent.

### Curated creative direction
- [ ] Build a moodboard (record shops, listening rooms, paper sleeves, brass, lamplight) and pick one direction; cut the rest.
- [ ] List the 2-3 signature moments (spinning record, needle drop and flip, finishing a record) and make each one excellent instead of adding more effects.
- [ ] Keep effects subtle (grain, crackle, shaders); check nothing competes with the record as the one bright element.
- [ ] Choose photography/illustration rules for promo (real record shop and turntable photos, or none), and avoid stock-looking imagery.

### Type system
- [ ] Pick a type pair with a clear job each: italic serif for voice and titles, a clean sans or mono for UI and data (the site ships EB Garamond and Space Grotesk in `site/assets/fonts`; decide whether that pair stays or changes).
- [ ] Define a scale (display, heading, body, caption, label), line heights and weights; replace the ~20 tracked uppercase label rules with a few.
- [ ] Check legibility on the dark background and the cream tracklist; test long album and artist names, and non-Latin names (Punjabi/Hindi titles in your crate).
- [ ] Confirm fonts load fast (`font-display`, preload the hero font) and are licensed for web use.

### Visuals
- [ ] Audit every screen for polish: setup steps, shelf, crates, add-a-record, player, end-of-album card, sidebar. List the 10 weakest things and fix those first.
- [ ] Fix the known audit items still open: cut-off "min left" line in the player, filled "on" pills that look like primary buttons, endlessly looping animations (scroll cue, in-progress dot, Flip pulse).
- [ ] Improve album shelf and sleeve presentation (not spined "book" sleeves; he rejected those).
- [ ] Make a proper share image (`site/assets/img/share.png`, 1200x630) that matches the new identity.
- [ ] Take screenshots and capture clips at a consistent size and light for launch assets.

### Hero section
- [ ] Write the hero in one breath: what it is, who it's for, the one action (Get started). Keep the line "Whole records, front to back".
- [ ] Make the spinning record the single focal point; check it loads fast and doesn't block the page (loader/percent).
- [ ] Say "Spotify Premium, desktop browser" in or right under the hero, so no one is surprised.
- [ ] Add a short, silent demo loop or product shot showing the turntable in use.
- [ ] Decide how the hero treats the two entry paths (bring your own app / request a guest-list seat) without clutter.
- [ ] Test at common desktop widths (1280, 1440, 1920) and on a short laptop screen.

### Footer
- [ ] Redesign the footer: wordmark (flat brass instead of the gradient text), short line on what analog is, links.
- [ ] Add: feedback/contact, how to request a guest-list seat, the "Runs on" credits (Spotify Web Playback SDK, three.js, LRCLIB), privacy/terms line, your name and year.
- [ ] Keep the credit "Album art and audio belong to their owners, streamed through Spotify" and add a no-endorsement line for Spotify and Audio-Technica if you keep their marks.
- [ ] Check footer links, focus order and contrast.

## 3. Trust, legal and privacy
- [ ] Say plainly what analog stores: Client ID and settings in the browser only, no server database. (Confirm that is true; check network calls.)
- [ ] Say what permissions it asks of Spotify (play in this tab, see what's playing, name and email) and that it can't touch playlists or saved music. The consent step already does this; make sure it matches the actual scopes in code.
- [ ] Footer line already credits album art and audio to owners via Spotify. Keep it. Check LRCLIB lyrics credit.
- [ ] Don't upload or host any audio or art yourself.
- [ ] Make sure `site/.env.local` is excluded from deploys (`site/.vercelignore`) and no secret is in `site/index.html`. Your Client ID is public by design; no client secret should appear anywhere.
- [ ] Decide if you need a short privacy note and terms line (a small page or footer link).

## 4. Deploy and hosting (you deploy only when you say so)
- [ ] When you are ready, ask for a deploy. Then confirm the alias is Ready and the live files match local.
- [ ] Check `/assets/img/share.png` loads and the link preview looks right on X, WhatsApp, iMessage and Discord.
- [ ] Set a custom domain only if you picked one.
- [ ] Keep a rollback copy (`stages/01_build/snapshots/`) of the version you launch.

## 5. Assets to make (before posting anything)
- [ ] 15-30 second screen capture: needle drop, spin, side flip, crackle.
- [ ] 60-90 second "set it up in two minutes" video and a written walkthrough with screenshots.
- [ ] 3-5 stills: shelf, player, end-of-album stamp card, the setup screen.
- [ ] One-line pitch, 30-second pitch, and a longer "why I built this" post in your voice (quiet, warm, no hype, no exclamation marks).
- [ ] A short invitation message for guest-list requests that opens with "Spotify Premium required".
- [ ] A crate to launch with: confirm Arnav's Crate and Discover list are final and every album ID plays (`site/discover.json` has links that can go stale).

## 6. Community setup
- [ ] Choose one home for conversation (a Discord/WhatsApp group, a Notion/page, or just X replies) and set it up before inviting.
- [ ] Write 3 starter prompts ("what's the record you never skip?").
- [ ] Line up 5-10 friends and family to be first listeners and to post their first finished record.
- [ ] Ask 1-3 artists on your shelf if they'd share it (optional).
- [ ] Plan the first listening party date and the first "record of the week".

## 7. Measure (keep it light)
- [ ] Decide the few numbers that matter: setup completions, first record finished, people who return in a week.
- [ ] Note that there is no analytics or backend today (verify). Either add a privacy-friendly counter, or track by asking people in the community.

## 8. Internship track (quiet channel, not the launch)
- [ ] Draft a case study: problem (skipping), constraint (Premium, BYO app), craft (turntable, crackle, shaders), what you learned.
- [ ] Add analog to your portfolio and application material once it has a few real listeners.
- [ ] Keep applications going in parallel; don't wait on the launch.

## 9. Launch day
- [ ] Sleep, then re-run the stranger test one more time.
- [ ] Post in your own words, with the video and the setup link.
- [ ] Be online for the first few hours to answer setup problems and add guest-list emails in Spotify's dashboard.
- [ ] Write down every setup snag people hit. Those are your fixes for week one.

## 10. First week after
- [ ] Fix the top three setup problems.
- [ ] Share the first finished-record moments (with permission).
- [ ] Post record of the week; thank the first listeners by name.
- [ ] Revisit the guest-list requests and the Premium messaging based on what people asked.
