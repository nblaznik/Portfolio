# Content directory — how to add your stuff

Everything the site shows lives here. No code changes needed — edit a JSON
file or drop an image in a folder, and it appears on the site after the next
build (`npm run dev` picks it up instantly).

## Art (`art/`)
Drop images straight into this folder: `.png .jpg .jpeg .gif .webp .svg`.
Each one becomes a piece in the gallery. The filename becomes the title
(`sunset-over-utrecht.jpg` → "Sunset over Utrecht").
Optional: add an entry in `art/captions.json` to override the title or add a
caption.

## Drone footage (`flight/videos.json`)
One JSON object per video:
```json
{ "youtubeId": "XXXXXXXXXXX", "title": "...", "location": "...", "date": "...", "note": "" }
```
The ID is the part after `watch?v=` in a YouTube URL. Videos are embedded —
nothing is hosted here.

## Music (`music/tracks.json`)
```json
{ "type": "youtube",    "id": "video ID",           "title": "...", "note": "" }
{ "type": "soundcloud", "id": "full track URL",     "title": "...", "note": "" }
{ "type": "spotify",    "id": "full spotify URL",   "title": "...", "note": "" }
```

## Projects / DIY (`projects/projects.json`)
```json
{ "title": "...", "year": "...", "description": "...", "tags": ["..."], "link": "https://... or null", "image": "photo.jpg or null" }
```
Photos go in `projects/images/`; reference them by filename in `"image"`.

## Sports (`sports/sports.json`)
Same idea: `{ "title", "note", "image" }`, photos in `sports/images/`.

## Science (`science/science.json`)
Blurb, thesis, highlights and publications. Edit freely.

## Profile (`profile.json`)
Name, tagline, intro paragraph and all external links (GitHub, LinkedIn,
Scholar, Instagram, email, CV site).
