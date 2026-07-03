// ---------------------------------------------------------------------------
// Content loading.
//
// Everything the site displays lives in src/content/. Drop files there and
// they show up on the site — see src/content/README.md for the rules.
// ---------------------------------------------------------------------------

import profile from '../content/profile.json'
import flightVideos from '../content/flight/videos.json'
import musicTracks from '../content/music/tracks.json'
import projects from '../content/projects/projects.json'
import science from '../content/science/science.json'
import sports from '../content/sports/sports.json'
import artCaptions from '../content/art/captions.json'

// Every image dropped into src/content/art/ is picked up here at build time.
const artFiles = import.meta.glob('../content/art/*.{png,jpg,jpeg,gif,webp,svg}', {
  eager: true,
  import: 'default',
})

const projectImageFiles = import.meta.glob(
  '../content/projects/images/*.{png,jpg,jpeg,gif,webp,svg}',
  { eager: true, import: 'default' },
)

const sportsImageFiles = import.meta.glob(
  '../content/sports/images/*.{png,jpg,jpeg,gif,webp,svg}',
  { eager: true, import: 'default' },
)

function basename(path) {
  return path.split('/').pop()
}

// "sunset-over-utrecht.jpg" -> "Sunset over Utrecht"
function titleFromFilename(name) {
  const stem = name.replace(/\.[^.]+$/, '')
  const words = stem.replace(/[-_]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function getArtPieces() {
  return Object.entries(artFiles)
    .map(([path, url]) => {
      const file = basename(path)
      const meta = artCaptions[file] || {}
      return {
        file,
        url,
        title: meta.title || titleFromFilename(file),
        note: meta.note || '',
      }
    })
    .sort((a, b) => a.file.localeCompare(b.file))
}

function imagesByFile(files) {
  return Object.fromEntries(Object.entries(files).map(([path, url]) => [basename(path), url]))
}

export function getProjects() {
  const images = imagesByFile(projectImageFiles)
  return projects.map((p) => ({ ...p, imageUrl: p.image ? images[p.image] : null }))
}

export function getSports() {
  const images = imagesByFile(sportsImageFiles)
  return sports.map((s) => ({ ...s, imageUrl: s.image ? images[s.image] : null }))
}

export function getFlightVideos() {
  return flightVideos
}

export function getMusicTracks() {
  return musicTracks
}

export function getProfile() {
  return profile
}

export function getScience() {
  return science
}
