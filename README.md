<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="_shared/readme/film-light.webp">
    <img src="_shared/readme/film-dark.webp" alt="A close-up of a turntable pulls back until the whole deck is in view, its record turning under an orange SABR label" width="100%">
  </picture>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="_shared/logo/sabr-wordmark-black.svg">
    <img src="_shared/logo/sabr-wordmark-white.svg" alt="SABR" width="260">
  </picture>
</p>

<p align="center">
  A turntable in your browser. It plays a whole album in order,<br>and stops at the end of each side until you turn the record over.
</p>

<p align="center">
  <a href="https://sabr-selects.vercel.app/"><b>Open SABR</b></a>
  &nbsp;·&nbsp;
  <a href="https://sabr-selects.vercel.app/?demo=1">Hear the demo</a>
  &nbsp;·&nbsp;
  <a href="https://sabr-selects.vercel.app/records">The records</a>
  &nbsp;·&nbsp;
  <a href="https://sabr-selects.vercel.app/about">About</a>
</p>

सब्र, *sabr*, means patience in Hindi and Urdu. Say it "sub-r".

## House rules

| | |
|---|---|
| **No skipping** | Tracks play in the order they were sequenced. There is no skip button. |
| **No scrubbing** | There is no bar to drag. After track one, lifting the needle takes a two-second hold. |
| **Flip at the end of a side** | Side A stops. You turn the record over to hear Side B. |
| **Let the run-out groove turn** | After the last track the record keeps spinning. |

## The parts

### The deck

<img src="_shared/brand-guidelines/source/assets/s-dark-player.jpg" alt="The player: a black turntable lit by the colours of the album cover, with the clock above and the track below" width="100%">

A 3D turntable drawn in three.js and modelled on the Audio-Technica AT-LP120X. The needle, motor and flip all work, and the light around the deck comes from the album cover. Lyrics follow along when LRCLIB has them.

### The crates

<img src="_shared/brand-guidelines/source/assets/s-dark-crate.jpg" alt="The Classics Crate, with Kind of Blue at the front and the next records behind it" width="100%">

149 albums in three crates: classics, recent acclaimed records, and Arnav's own. Start a crate with three albums you'd never skip, or add any album on Spotify.

### For You

<img src="_shared/brand-guidelines/source/assets/s-dark-you.jpg" alt="For You, suggesting one album, with its length and the point where it flips" width="100%">

One record at a time, picked to fit the time you have: any length, up to 40 minutes, or up to an hour. Play it first. When it ends, keep it in your crate or leave it.

### How It Plays

<img src="_shared/brand-guidelines/source/assets/s-dark-how.jpg" alt="Love Deluxe by Sade drawn as a record, each track a band of grooves as wide as the track is long" width="100%">

An album drawn to scale. Each track is a band of grooves, as wide as it is long. A side ends at the track break nearest the middle, so Side A and Side B run about as long as each other.

### Your Log

<img src="_shared/brand-guidelines/source/assets/s-dark-log.jpg" alt="Your Log, showing today's record" width="100%">

What you've played, and a record of the day that's the same for everyone.

| XP | For |
|---|---|
| +1 | each minute played through |
| +20 | the first time through a record |
| +15% | the needle never lifted, for 20 minutes or more |
| +100 | every record in a crate |

### The phone remote

<p align="center">
  <img src="_shared/brand-guidelines/source/assets/r-dark-play.png" alt="The remote while a record plays" width="31%">
  &nbsp;
  <img src="_shared/brand-guidelines/source/assets/r-dark-flip.png" alt="The remote when Side A is done, asking for a flip" width="31%">
  &nbsp;
  <img src="_shared/brand-guidelines/source/assets/r-dark-crate.png" alt="The remote browsing a crate" width="31%">
</p>

Pair a phone with a QR code. It shows the record that's playing, turns it over and browses the crates, while the music stays on your computer. The house rules hold here too.

### Light and dark

| Dark | Light |
|---|---|
| <img src="_shared/brand-guidelines/source/assets/r-dark-play.png" alt="Remote in dark mode" width="280"> | <img src="_shared/brand-guidelines/source/assets/r-light-play.png" alt="Remote in light mode" width="280"> |
| <img src="_shared/brand-guidelines/source/assets/s-dark-player.jpg" alt="Player in dark mode"> | <img src="_shared/brand-guidelines/source/assets/s-light-player.jpg" alt="Player in light mode"> |

### The brand

<img src="_shared/brand-guidelines/source/assets/records.jpg" alt="SABR record sleeves with the wordmark and the S symbol in orange" width="100%">

<img src="_shared/brand-guidelines/source/assets/posters.jpg" alt="Three SABR posters: Flip at the End of a Side, The Art of Listening, Put a Record On" width="100%">

The wordmark is flat and in one colour. The steel icon is for home screens and the splash. The full kit is in [SABR brand guidelines.pdf](_shared/brand-guidelines/SABR%20brand%20guidelines.pdf), and the logo files are in [`_shared/logo`](_shared/logo).

## What you need

- A desktop browser. Phones can only be the remote.
- Spotify Premium, which Spotify requires for full playback in a browser.
- A free Spotify app, made in Spotify's developer dashboard. It takes about two minutes, and SABR walks you through it.

No Premium? [The demo](https://sabr-selects.vercel.app/?demo=1) needs no login and plays up to 30 seconds of each track.

SABR can see your name, your email and what's playing, and your saved albums if you ask. It can't touch your playlists, change your music or post.

## How it's built

Plain JavaScript, HTML and CSS, with three.js for the deck. There is nothing to install.

```mermaid
flowchart LR
    analog["site/<br>the app underneath"] --> build["page.js + deck.js<br>make it SABR"]
    skin["skin, pages, motion, sound"] --> build
    build --> deck["SABR on your computer"]
    deck <--> spotify["Spotify"]
    deck <--> relay["api/remote.js"]
    relay <--> phone["Remote on your phone"]
    lyrics["LRCLIB"] --> deck
```

SABR grew out of an earlier app called analog. `site/` is still that app, and SABR is made from it each time it builds.

### Run it

```bash
node stages/02_review/output/variations/sabr-swiss/live.js 8768
```

Then open <http://127.0.0.1:8768/?demo=1>.

### Build it

```bash
node stages/02_review/output/variations/sabr-swiss/build.js OUT_DIR
```

`OUT_DIR` has to be a folder that doesn't exist yet.

### Find your way around

Everything below is in [`stages/02_review/output/variations/sabr-swiss`](stages/02_review/output/variations/sabr-swiss) unless it says otherwise.

| Part | Files |
|---|---|
| Deck | [`site/deck3d.js`](site/deck3d.js), `deck.js` |
| Hero, How It Plays, Your Log, footer | `index.html`, `styles.css`, `pages.js` |
| Shelf, sign-in, sidebar, dialogs | `skin.js`, `skin.css` |
| For You | `you.js` |
| Phone remote | `remote.js`, `remote/`, `api/remote.js` |
| Splash film | `intro.js`, `bake-intro-scene.js` |
| Motion and sound | `motion.js`, `sound.js`, `ruido/` |
| Title spacing, set letter by letter | `kern.js` |
| About and records pages | `about/`, `records.js`, `seo.js` |

## Credits

Designed and made by [Arnav Batra](https://arnavbatra.in).

Plays through Spotify. Lyrics from [LRCLIB](https://lrclib.net). Deck drawn in [three.js](https://threejs.org). Interface sounds use ruido.

Album art and audio belong to their owners. SABR isn't made or endorsed by Spotify or Audio-Technica.

## Licence

SABR is open source under the [MIT licence](LICENSE). Album art, typefaces and other people's libraries in this repo keep their own terms.
