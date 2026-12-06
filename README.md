# newweb

A long, loud, scroll-driven portfolio with a real-time 3D scene (hand-written WebGL, no libraries) that dances to a beat.

It walks through nine projects, one chapter each:

| # | Project | Type |
|---|---------|------|
| 1 | Roblox Scripts | script |
| 2 | My First Portfolio | website |
| 3 | Ultron (Discord bot) | bot |
| 4 | Friday (device control bot) | bot |
| 5 | J.A.R.V.I.S (call handling bot) | bot |
| 6 | Indian Brainrot | game |
| 7 | Hollowpoint | game |
| 8 | This Website | website |
| 9 | Coming Soon | teaser |

Around the chapters: hero, marquee bands, pinned manifesto, counters, hover-preview project index, a sideways-scrolling "what I build" gallery, a "how I got here" timeline, about and contact.

## Run it

It uses `fetch` and audio, which browsers block on `file://`, so run a tiny local server:

```bash
cd newweb
python3 -m http.server 8000
# open http://localhost:8000
```

Any static host works (GitHub Pages, Netlify, Vercel, Cloudflare Pages). There is no build step.

For GitHub Pages: repo **Settings → Pages → Deploy from a branch → `main` / root**.

## Add your images

Put the files in `assets/images/` with exactly these names. Until a file exists, the site shows its built-in artwork, so nothing looks broken while you add them.

| Project | File |
|---------|------|
| Roblox Scripts | `assets/images/roblox-scripts.jpg` |
| My First Portfolio | `assets/images/first-portfolio.jpg` |
| Ultron | `assets/images/ultron.jpg` |
| Friday | `assets/images/friday.jpg` |
| J.A.R.V.I.S | `assets/images/jarvis.jpg` |
| Indian Brainrot | `assets/images/indian-brainrot.jpg` |
| Hollowpoint | `assets/images/hollowpoint.jpg` |
| This Website | `assets/images/this-website.jpg` |
| Link preview (optional) | `assets/images/og.jpg`, then see the `og:image` TODO in `index.html` |

The two live games (indianbrainrot.vercel.app and hollowpoint.vercel.app) are not screenshotted yet: open each one, take a screenshot and save it as `indian-brainrot.jpg` / `hollowpoint.jpg`.

Tips: about 1600×1000 (16:10), under 400 KB each. Different file names or extensions (`.png`, `.webp`) are fine, just change `image:` for that project in `js/config.js`.

Want a looping clip instead of a still? Drop an `.mp4`/`.webm` in `assets/video/` and set `video: 'assets/video/ultron.mp4'` on the project. Extra screenshots go in `gallery: [...]` and crossfade inside the frame.

## Add your sound

1. Put your track at **`assets/audio/track.mp3`**.
2. Press **Sound** on the site. The 3D toys, the page flashes and the beat HUD now follow *your* track (kick, snare and hat are detected from the audio).
3. No file there? The site plays a built-in disco loop it synthesises itself, so the button always works.

Optional click, hover, whoosh and copy sounds: set the paths under `audio.sfx` in `js/config.js` (for example `assets/audio/click.mp3`). Left empty, small synthesised blips are used.

Browsers only allow sound after a click or tap, so the site starts silent and the Sound button turns it on.

## What to edit

Almost everything lives in **`js/config.js`**. Search for `TODO`.

- **Identity:** `first`, `last`, `initials`, `city`, `email`
- **Projects:** each has `title`, `year`, `status`, `short`, `desc`, `tags`, `links`, `image`, `theme`
- **Links:** `links: [{ label: 'Visit the site', href: 'https://...' }]` adds a button under the project description
- **Coming soon:** set `releaseAt: '2027-01-15T18:00:00+05:30'` for a live countdown
- **About, toolbox, "right now" list, socials:** further down the same file

Colours for the page and the 3D scene are in `js/themes.js`. Every project picks one with `theme`.

## Files

```
index.html        page skeleton and meta tags
styles.css        all styling
js/config.js      YOUR content, edit this
js/themes.js      colour themes
js/main.js        builds the page from config, scroll effects, interactions
js/stage.js       WebGL 3D scene (toys, physics, lighting)
js/audio.js       synth beat, your track, sound effects
js/secret.js      the hidden page
tools/seal.js     encrypts your secret art
assets/           images, audio, video
```

## The secret page

A hidden page that shows one piece of ASCII art behind a passphrase. Nothing on the site mentions it.

**Ways in** (tell the right person which one):
- add `#secret` to the end of the address (the easiest one to share), or
- tap the round logo top-left seven times, fast, or
- type the Konami code on a keyboard: ↑ ↑ ↓ ↓ ← → ← → B A

It asks for the passphrase. A wrong one shakes and says access denied. The right one prints the art line by line, pulses it on the beat, and floats hearts behind it. Esc or the button top-right closes it. The passphrase ignores capital letters and extra spaces.

**It is really secret.** The art is not stored as readable text anywhere. `assets/secret/sealed.json` is encrypted (AES-256-GCM, key derived from the passphrase), so nobody reading your public repo or the page source can see it without the passphrase. A weak passphrase can still be guessed, so use a real phrase that only the right person would know, and never put it in the site or repo.

**Put your own art in:**
1. Save your ASCII art as a plain text file **outside the repo** (or in `secret-source/`, which is git-ignored). Around 60 rows and under 110 columns looks best, and stays readable on phones.
2. From the repo folder run: `node tools/seal.js path/to/art.txt "your passphrase" --title "Optional big title" --note "Optional message under the art"`
3. Commit `assets/secret/sealed.json` and push. Do not commit the original art file.

The file that ships right now is a harmless demo heart. Its passphrase is `demo`, so replace it before you share the link.

Needs https (GitHub Pages is fine) or localhost. If `assets/secret/sealed.json` is missing, the secret page quietly does nothing.

## Keyboard

`C` colours · `S` sound · `Home` top

Respects `prefers-reduced-motion`, and falls back to flat artwork if WebGL is unavailable.
