# analog: project handoff for the launch / marketing agent

Written 2026-12-06 from the project files, the in-app copy, the audit docs and the build conversations. Anything marked **(inferred)** is my reading of the product, not something Arnav said. Anything marked **(open)** is undecided and worth asking him about before you commit to it.

---

## 1. What it is, in one line

**analog is a record player for Spotify that plays whole albums front to back, in order, with no skipping.**

Live at https://analog-swart.vercel.app/ (Vercel project "analog", repo `arnav21/analog`). Share image is `/assets/img/share.png` (1200x630).

Tagline on the site: **"Whole records, front to back."**
Meta description: "A record player for Spotify that plays albums front to back, the way they were sequenced. Pull a record from the crate and it plays straight through, no skipping."
Intro line on the setup screen: **"A small thing I built."** (Arnav's own framing: personal, modest, handmade.)

## 2. What it does

- You log in with your own Spotify account (Premium required for browser playback) and see a shelf of "crates" of albums.
- Pick a record and put it on. It plays through in order. **No skipping, no scrubbing.** The "House rules" on the site say exactly this: No skipping, No scrubbing, Flip at the end of a side, Let the run-out groove turn.
- A 3D turntable (three.js) sits in the player, modeled on an Audio-Technica LP120X: spinning record, tonearm, paper tracklist, brake and spin-down.
- Analogue feel: vinyl crackle and surface noise generated in WebAudio (toggle), subtle grain and shader effects, "Side A / Side B" flip at the halfway point, lights-off Focus mode, a mini deck (small spinning record, bottom right) so the album keeps playing while you browse the shelf.
- Synced lyrics from LRCLIB.
- Light progress layer: **XP and levels.** +1 XP per minute played, +20 first time through a record, +15% if the needle never lifted for 20+ minutes, +100 for finishing every record in a crate. Finishing a record gives an end-of-album card ("Played front to back", with a stamp and the XP earned).
- **Crates:**
  - *Arnav's Crate* (his own curated list, always present for every visitor; his picks include Sidemont, J. Cole, Travis Scott, Nusrat Fateh Ali Khan, Larry June, Gurinder Gill, Chaar Diwari, Killer Mike, S-X, and others, a mix of hip-hop, Punjabi/Indian independent music and qawwali via Nusrat Fateh Ali Khan).
  - *Your Crate*: during onboarding ("Your three") a visitor picks three albums they "would never skip", and those wait in a crate of their own.
  - *Discover*: a curated list of critically acclaimed classics (Kind of Blue, A Love Supreme, Pet Sounds, Rumours, What's Going On, Blue, etc.) plus newer well-reviewed projects, each with a one-line note. Data lives in `site/discover.json`.
  - Visitors can add records and flip through crates with the arrow keys.
- Desktop only for now. Below 767px it shows a "Desktop only, for now" message. Do **not** build phone-first marketing; the product can't be used on a phone yet.

## 3. Who it is for

Stated by Arnav's own copy and decisions, plus my inference:

- **People who still listen to albums as albums.** Fans of records, sequencing, and sitting with a project (inferred from "the way it was sequenced" and the no-skip rule).
- **Spotify Premium users on a laptop or desktop.** Hard requirement.
- **People willing to do a two-minute setup.** The primary onboarding is **bring your own Spotify app**: each user creates a free app in their own Spotify developer dashboard (dev mode), pastes the redirect URI, ticks Web API and Web Playback SDK, and pastes their Client ID (stored only in their browser). They then build on top of their own account, so nobody depends on Arnav. The guest-list route (ask Arnav to add their email) is a separate, request-based invitation with a handful of seats; see section 6. The setup is the main friction point in launch. See section 8.
- **Taste communities Arnav belongs to** (inferred from his crate): independent hip-hop, Punjabi and desi underground, jazz/soul classics. His crate is the first thing every visitor sees, so the product carries his taste.
- **Design/dev audience** as a second ring: it also works as a portfolio piece, which is the secondary goal (Arnav is building a design-engineer portfolio; see sessions "Design engineer portfolio strategy" and "WebGL shaders and visual effects").

## 4. Why it exists

Arnav wanted a listening tool that removes the temptation to skip and shuffle, built around a small, fixed set of albums rather than a customizable library. It began as a personal tool with 10 sample albums and grew into something for other people to discover records through.

## 5. Values and voice

From the unslop/copy audit (`stages/02_review/output/reviews/unslop-audit.md`, 2026-12-04):

- **Character:** patient, warm, a little stubborn.
- **World:** a record shop and a listening room at night. Vinyl, paper sleeves, brass, lamp light.
- **Words are used exactly:** needle, side, sleeve, run-out groove, "front to back".
- **Voice rules:** plain, one person talking. No hype words, no exclamation marks, no chatbot wrappers, no em dashes, no forced triads. Headings take no period. Straight apostrophes.
- **Visual:** dark listening room, an italic serif, cream paper tracklist, the spinning record as the one bright element. Subtle effects only (a recurring note from Arnav).
- **Principles that show up in decisions:**
  1. Constraint as a feature (no skipping, no scrubbing, no customizing).
  2. Curated over infinite (a few crates, not a catalog).
  3. Small and honest: it says what it can and can't do (the Spotify permission screen lists what analog can and can't touch).
  4. Respect the artist: "Album art and audio belong to their owners, streamed through Spotify." Nothing is hosted or redistributed.
  5. Feels like an object, not an app: physical metaphors, tactile animation, sound.

## 6. Objective

**A passion project. Listening community first, internship second.** (Arnav, 2026-12-06.)

1. **Primary: a listening community.** Get real people to hear whole albums through analog, come back, and talk about records. Success is people finishing records and returning, not traffic or revenue. Spreading his taste (Arnav's Crate) and helping people find records (Discover) serve this.
2. **Secondary: internships.** The project is also proof of craft for design-engineer internships (he is searching in a separate session). Treat this as a by-product of doing the community well, not the headline. Keep public copy about the music and the listening, not a job pitch. Save the case study, build notes and portfolio framing for a quieter channel (portfolio site, applications, LinkedIn).

### Two ways in
- **Everyone: bring your own Spotify app (dev mode).** The default, open to anyone with Premium on a desktop. No waiting on Arnav.
- **By request: Arnav's Spotify guest list.** Skips the setup. Spotify caps it at a handful of people, so it is a scarce, personal invitation, not a funnel. Use it deliberately: friends, artists whose records are on the shelf, early community members, and people who can't be asked to do the setup. Handle it as request-based (a short request form or DM; Arnav adds the email manually).
  - Intended guests (Arnav, 2026-12-06): friends and family, **including people who do not have Premium.**
  - **Decided (2026-12-06): say it up front.** Premium is required to listen, and the guest list does not waive it. Every invitation, request form and the site itself must state "Spotify Premium required" before anyone asks for a seat. Non-Premium friends and family can still be on the list for the shelf, lyrics and browsing, but cannot play records. Do not market the guest list as a way around Premium.
  - **Changed (2026-12-09): a no-Premium demo exists.** The fork comes after "Your three": step 3 (Your app) opens with "No Premium? Try the demo" (also `?demo`, `?demo=0` to leave). Demo visitors keep Your Crate: their picks, and "Add a record", are matched against the demo's records, and any it doesn't have are listed as "Not in the demo". A demo run-through never counts as a play: no stamp, no XP, no "played front to back". Its end card reads "Previewed front to back" and offers "Set up the full version" (back to the app step, picks kept). Demo places, reviews and spins live under `ftb:demo:` keys, apart from real progress. Previews are counted on their own (`ftb:demo:prev:<id>`): the shelf caption reads "Previewed 1× in the demo" / "Not previewed yet", and the profile shows "Previews only", "No XP in the demo", preview counts and "Most previewed" / "Also previewed", with no levels or XP guide. No login: the crates come from `site/assets/demo.json` (re-bake with `node _tools/bake_demo.js` after changing the crates) and each track plays Spotify's public preview, up to 30 s and often shorter, in order, with the flip and end card. Lyrics are off in the demo.

## 7. Process and what has been built (timeline)

- **Nov 30:** first session. Local prototype, Spotify app set up, 10 sample albums. Iterations v1 to v5 kept as `stages/01_build/versions/index.v1.html` ... `index.v5-svg.html` (v4 = crate, v5 = SVG record).
- **Dec 1:** light mode, Audio-Technica LP120X-inspired turntable, vinyl FX and crackle, brake and spin-down, flip animation, microanimation ideas from a screen recording. Shelf redesigned (no spined "book" sleeves). Deployed to Vercel as **analog**.
- **Dec 2:** discover flow, mini deck widget, analogue textures and shaders, splash screen, "Your three" onboarding and Your Crate, owner exception, desktop-only decision, step-by-step Spotify app setup flow.
- **Dec 3-4:** deck3d (three.js turntable), audits (UX, plan, finish, flip, unslop/copy), animation pass, test with real Spotify (session "deploy audit fixes and test with Spotify").
- **Dec 6:** button UI audit and cleanup, border/overlay polish, many incremental backups (now in `stages/01_build/snapshots/`).
- Design docs live in `stages/02_review/output/reviews/`: `audit-as-ux-eng.md`, `audit-finish.md`, `audit-flip.md`, `audit-plan-full.md`, `unslop-audit.md`, plus `brand-workbook.html/pdf` (a printable two-sitting exercise Arnav was given to define why it exists and what it's called; **blank, not completed yet**, so brand foundations are still open).
- Stack: single `index.html` (about 376 KB, vanilla), `deck3d.js` (three.js), Spotify Web Playback SDK + Web API, LRCLIB for lyrics, Vercel static hosting. Local dev: `start.bat`, or `node server.js` from `site/` (port 8765).

### Working rules from Arnav (carry these into any agent that touches the code)
- **Never deploy unless he asks in that message.** Test locally, send a screengrab, stop. (2026-12-06.)
- **Desktop only.** Don't check or design for phones.
- **Keep his crate** for every visitor. He himself skips "Your three"/Your Crate (via `?owner` or `OWNER_IDS`).
- Never deploy `site/.env.local`.

## 8. Constraints that shape the launch (read before planning)

1. **Setup friction, not a user cap.** Because every user runs analog on their own Spotify app in dev mode, Arnav is not the bottleneck and the app can grow past a handful of people. The cost is a roughly two-minute, multi-step setup (create app, copy redirect URI, tick two API options, paste Client ID) that will lose some visitors. Marketing has to sell the payoff before the setup, show the steps are short and safe (the Client ID is not a password and stays in the browser; the consent screen lists what analog can and cannot touch), and ideally show a video of the setup. The guest list is capped by Spotify at a handful of people, so it is for request-based invitations only; do not build the launch around it. Its scarcity can be part of the story ("a few seats at the listening room, by request").
2. **Premium only, desktop only.** Narrows the funnel; say so up front so nobody bounces.
3. **Copyright/brand:** uses Audio-Technica's look and logo for the turntable. Arnav chose to use the logo; be careful in promotional material (don't imply endorsement) **(open)**.
4. **No cost model.** It's free and personal. Don't promise support or uptime.

## 9. Brief for the launch planning agent

Please build a **pre-launch, launch-day and post-launch** plan, with creative ideas, for analog. Keep it consistent with the voice in section 5 (quiet, warm, no hype). Constraints: tiny budget, one builder (Arnav), a setup flow that asks users to build on their own Spotify account, desktop Premium users.

Give me for each phase:

- **Goal and one metric** (e.g. setup completions, first record finished, completed records, return listeners).
- **5-10 specific creative ideas**, ranked by effort vs. payoff.
- **Assets Arnav would need** (clips, copy, images) and what in the product already provides them (3D turntable, flip animation, end-of-album stamp card, XP, crates).
- **A weekly calendar** for the 2 weeks before, launch week, and 4 weeks after.

Idea seeds to start from (feel free to discard):

**Pre-launch**
- Short screen-capture loops of the turntable, needle drop, side flip and crackle. The visuals are the strongest asset.
- "Albums I never skip" series: Arnav posts one record a day from his crate with a line on why it must be heard in order.
- A short "set it up in two minutes" video and a clean written walkthrough, posted early so people trust the flow before launch. Optionally a waitlist or email list for the launch date, but it is not needed to gate access.
- Print or share the brand workbook as a "Side A / Side B" worksheet (a real thing already made): content for design communities.
- Behind-the-build thread: why skipping is the enemy, the vinyl shader, the LP120X reference.

**During launch**
- A "listening party": everyone presses play on the same record at the same time and chats (a time-boxed event fits a no-skip product). Pair with the Live streaming plan session he already did.
- Launch on a day with a famous anniversary album.
- Post to communities that value albums and craft: r/vinyl, r/musicsuggestions, r/InternetIsBeautiful, Hacker News "Show HN" (be upfront about Premium + setup), Product Hunt (lead with the setup video so the BYO-app step reads as easy), design Twitter/X, Awwwards-style galleries, three.js and creative-coding communities.
- Desi/Punjabi independent-music corners where his crate is relevant (artist shout-outs; ask artists to share the page for their own record).

**Post-launch**
- "Record of the week": one Discover pick with a one-line note and a link that opens straight to it.
- Share cards from the end-of-album stamp ("Played front to back. +120 XP"), so finishing a record becomes a shareable moment.
- Guest crates: invite a musician, DJ, designer or writer to make a crate of 5.
- A weekly "most finished records" board (privacy permitting; today there is no backend, so this needs design).
- Case study write-up for portfolio use: problem, constraint, craft, numbers.

## 10. Open questions for Arnav (ask before executing)

1. Settled: community first, internship second. Remaining: who should get the first guest-list seats?
2. How much of the origin story goes public?
3. Is the bring-your-own-Spotify-app flow staying the primary path long term, or does he want to attempt Spotify extended quota later?
4. Is a name/domain beyond `analog-swart.vercel.app` planned? (The brand workbook's "Fifty names" exercise is still blank.)
5. Is he okay promoting while using the Audio-Technica logo on the turntable?
6. Is there appetite for a feedback loop (a form, or an X/Twitter handle for the "Message on X" button in setup)?
7. Which platforms does he actually use daily? Start where he already posts.

## 11. Key files

- `site/index.html` (the app), `site/deck3d.js` (turntable), `site/discover.json` (discover list); `site/` is the Vercel web root
- `stages/02_review/output/reviews/` (all audits, brand workbook)
- `site/assets/` (logo, fonts, images), `stages/01_build/snapshots/` (pre-change snapshots)
- `AGENTS.md` (workspace map and standing rules)
- Memory notes: `C:\Users\msi pc\.claude\projects\D--FrontToBack\memory\`
