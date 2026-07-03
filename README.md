# Nejc Blaznik — Instruments

Personal portfolio built around one idea: **everything I do is a way of seeing.**

One infinite procedural terrain, six lenses. The centerpiece is a live canvas
viewport; the six instruments below it are the site's navigation:

| Instrument | Section | What the lens shows |
|---|---|---|
| Holograph | science | interference fringes radiating from the subject |
| Drone | flight | FPV run through a slot canyon — **the only lens that travels** |
| Mesh | digital art | the subject rebuilt from evolving triangles |
| Score | music | the subject as playable sheet music (synthesized piano) |
| Blueprint | builds & DIY | the subject surveyed: datum, spot heights |
| Route | field & sport | an ascent line with chess-move waypoints |

**The mechanic:** the drone flies FPV through the gorge; the cross-section it
is passing through — "the gate", lit by its lights — becomes the subject every
other lens renders, at the exact bank angle it was flying. Fly somewhere new
and the whole site rewrites itself: the fringes, the survey, the melody.

Companion to the [Online CV](../OnlineCV).

## Stack

React 19 · Vite · Tailwind CSS · a hand-rolled canvas engine
(`src/engine/canyon.js`, zero dependencies) · Web Audio piano synthesis.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build → dist/
```

## Adding content

**All content lives in `src/content/` — see [`src/content/README.md`](src/content/README.md).**

- **Art** — drop images in `src/content/art/`, they appear in the gallery.
- **Drone videos** — add YouTube IDs to `src/content/flight/videos.json`.
- **Music** — YouTube/SoundCloud/Spotify entries in `src/content/music/tracks.json`.
- **Builds / field / science / profile** — edit the matching JSON file.

No code changes needed for any of it.

## Deploy

Pushing to `main` builds and deploys to GitHub Pages via
`.github/workflows/static.yml`. Vite base path is `/Portfolio/`
(auto `/` on Cloudflare Pages).

## Deep links

`#science` `#flight` `#art` `#music` `#builds` `#field` select the instrument
directly. ← → cycles instruments.
