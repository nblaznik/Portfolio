// ---------------------------------------------------------------------------
// The canyon engine.
//
// One infinite terrain, six lenses. The drone is the only lens that travels:
// it flies FPV through a gorge, and the canyon cross-section at its position
// — "the gate", lit by its own lights — becomes the subject that every other
// lens renders, at the bank angle it arrived at. The score lens can sonify
// the current subject (pitch follows the section profile).
// ---------------------------------------------------------------------------

export const INSTRUMENTS = [
  { id: 'science', key: 'INST 01', name: 'Holograph', passion: 'science', color: '#f0a72c', bg: '#0a1413' },
  { id: 'flight', key: 'INST 02', name: 'Drone', passion: 'flight', color: '#6fcf82', bg: '#0a120c' },
  { id: 'art', key: 'INST 03', name: 'Mesh', passion: 'digital art', color: '#6f9bdc', bg: '#0a0e16' },
  { id: 'music', key: 'INST 04', name: 'Score', passion: 'music', color: '#e0906d', bg: '#130d0b' },
  { id: 'builds', key: 'INST 05', name: 'Blueprint', passion: 'builds & DIY', color: '#cfe0f2', bg: '#0d2033' },
  { id: 'field', key: 'INST 06', name: 'Route', passion: 'field & sport', color: '#e8e2d0', bg: '#131511' },
]

const NPTS = 320
const SPAN = 6
// the gate sits one beat ahead of the drone; the subject is sampled THERE,
// so the lit wall row, the gate glow, and every lens plot are one curve
const GATE_D = 0.14
const GATE_AHEAD = GATE_D * SPAN
const SCORE_STEP = 0.26
const SCORE_NOTES = 16
export const SCORE_DUR = SCORE_NOTES * SCORE_STEP

// ---- moods: each a pentatonic flavour with harmony to match ----
// penta: 11 degrees (two octaves + crown) in semitones over A — always 11,
// so the staff's five lines mean the same thing in every mood.
// chords: [name, bass pitch-class over A, chord-tone pitch-classes], tonic
// first (the progression walks lean home onto index 0).
export const MOODS = [
  {
    id: 'minor', name: 'MINOR · ALPINE', label: 'A MIN PENTATONIC',
    penta: [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24],
    chords: [
      ['Am', 0, [0, 3, 7]], ['C', 3, [3, 7, 10]], ['Dm', 5, [5, 8, 0]],
      ['Em', 7, [7, 10, 2]], ['F', 8, [8, 0, 3]], ['G', 10, [10, 2, 5]],
    ],
    progs: [
      ['Am', 'F', 'C', 'G'], ['Am', 'G', 'F', 'Em'],
      ['Am', 'Dm', 'G', 'C'], ['F', 'C', 'G', 'Am'],
    ],
  },
  {
    id: 'major', name: 'MAJOR · SUNLIT', label: 'A MAJ PENTATONIC',
    penta: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24],
    chords: [
      ['A', 0, [0, 4, 7]], ['Bm', 2, [2, 5, 9]], ['C#m', 4, [4, 8, 11]],
      ['D', 5, [5, 9, 0]], ['E', 7, [7, 11, 2]], ['F#m', 9, [9, 0, 4]],
    ],
    progs: [
      ['A', 'D', 'E', 'A'], ['A', 'F#m', 'D', 'E'],
      ['D', 'A', 'E', 'F#m'], ['A', 'E', 'Bm', 'D'],
    ],
  },
  {
    id: 'blues', name: 'BLUES · DUSTY', label: 'A BLUES',
    penta: [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24],
    chords: [
      ['A7', 0, [0, 4, 10]], ['D7', 5, [5, 9, 3]],
      ['E7', 7, [7, 11, 5]], ['G', 10, [10, 2, 5]],
    ],
    progs: [
      ['A7', 'D7', 'A7', 'E7'], ['A7', 'A7', 'D7', 'E7'],
      ['A7', 'G', 'D7', 'A7'], ['D7', 'A7', 'E7', 'A7'],
    ],
  },
  {
    id: 'east', name: 'HIRAJŌSHI · MISTY', label: 'A HIRAJŌSHI',
    penta: [0, 2, 3, 7, 8, 12, 14, 15, 19, 20, 24],
    chords: [
      ['Am', 0, [0, 3, 7]], ['F', 8, [8, 0, 3]],
      ['E', 7, [7, 11, 2]], ['Dm', 5, [5, 8, 0]],
    ],
    progs: [
      ['Am', 'F', 'E', 'Am'], ['Am', 'Dm', 'F', 'E'],
      ['F', 'E', 'Am', 'Am'], ['Am', 'E', 'F', 'Am'],
    ],
  },
]

const hash = (i) => Math.abs((Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1)
const ease = (v) => (v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v))
// seeded rng (mulberry32) — the score's interpretation comes from the
// terrain, so the same valley performs identically every time
const mulberry = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// ---- the world -------------------------------------------------------------

function terra(x) {
  return 0.24 * Math.sin(0.9 * x + 1.0)
       + 0.15 * Math.sin(1.7 * x + 3.1)
       + 0.09 * Math.sin(3.1 * x + 0.5)
       + 0.05 * Math.sin(5.3 * x + 2.2)
       + 0.03 * Math.sin(8.9 * x + 4.4)
}

// walls breathe hard along the flight path: crest heights swell and dip
// at several rhythms so no two sections look alike
const crestRw = (z) => 0.55 + (terra(z) + 0.56) * 0.85 + 0.28 * Math.sin(z * 1.9 + 2.6)
                     + 0.15 * Math.sin(z * 3.7 + 0.8)
const crestLw = (z) => 1.25 + (terra(z * 1.31 + 17.3) + 0.56) * 1.25 + 0.2 * Math.sin(z * 2.3 + 4.0)

// ---- biomes: every stretch of the flight has a personality ----
// [name, wall exponent, crest scale, floor width, side-valley amp,
//  bench amp, roughness]
const BIOMES = [
  ['SLOT GORGE', 1.08, 1.35, 0.02, 0.2, 0.15, 0.7],
  ['TWIN VALLEY', 1.35, 0.95, 0.07, 1.5, 0.3, 0.9],
  ['TERRACED HIGHLANDS', 1.3, 1.1, 0.05, 0.45, 1.7, 0.85],
  ['OPEN BADLANDS', 1.75, 0.6, 0.22, 0.55, 0.4, 1.6],
  ['ROLLING MEADOWS', 1.9, 0.45, 0.12, 0.3, 0.1, 0.5],
]
const BIOME_LEN = 18
const bioIdx = (cell) => {
  const pick = (c) => Math.floor(hash(c * 7.13) * BIOMES.length)
  const a = pick(cell)
  return a === pick(cell - 1) ? (a + 1) % BIOMES.length : a
}
function biomeParams(z) {
  const cell = Math.floor(z / BIOME_LEN)
  const s = z / BIOME_LEN - cell
  const cur = BIOMES[bioIdx(cell)]
  const nxt = BIOMES[bioIdx(cell + 1)]
  const m = ease((s - 0.78) / 0.22) // crossfade through the last stretch
  const p = []
  for (let k = 1; k <= 6; k++) p.push(cur[k] + (nxt[k] - cur[k]) * m)
  return {
    name: m > 0.5 ? nxt[0] : cur[0],
    wallExp: p[0], crest: p[1], floorW: p[2], side: p[3], bench: p[4], jag: p[5],
  }
}

// ---- landmarks: rare singular features on their own cycle, so they
// drift through different biomes — a spire, a lake flat, a narrows ----
const LM_NAMES = ['THE SPIRE', 'THE LAKE', 'THE NARROWS']
const LM_LEN = 31
function landmark(z) {
  const cell = Math.floor(z / LM_LEN)
  const zc = (cell + 0.32 + 0.4 * hash(cell * 9.31)) * LM_LEN
  const d = (z - zc) / 1.6
  const type = Math.floor(hash(cell * 3.77) * LM_NAMES.length)
  return { type, e: Math.exp(-d * d), u0: (hash(cell * 5.21) - 0.5) * 0.5, name: LM_NAMES[type] }
}

function crossH(u, z) {
  const au = Math.abs(u)
  const p = biomeParams(z)
  const lm = landmark(z)
  // the narrows: walls surge up as the canyon closes in
  const crest = (u < 0 ? crestLw(z) : crestRw(z)) * p.crest
              * (lm.type === 2 ? 1 + 0.8 * lm.e : 1)
  // the valley floor widens and narrows; a lake flattens it right out
  let fw = p.floorW + 0.09 * Math.max(0, Math.sin(z * 0.31 + 2.5))
  if (lm.type === 1) fw += (0.5 - fw) * lm.e
  if (lm.type === 2) fw *= 1 - 0.8 * lm.e
  const tw = Math.max(0, au - fw) / (1 - fw)
  // the walls climb at whatever pitch the biome sets
  let wall = Math.pow(tw, p.wallExp) * crest
  // side valleys: notches carved into either wall — they drift across the
  // slope, deepen, and close up again as the drone flies
  const nL = Math.pow(Math.max(0, Math.sin(z * 0.37 + 0.9)), 2)
  const nR = Math.pow(Math.max(0, Math.sin(z * 0.29 + 4.2)), 2)
  const uL = -0.58 + 0.12 * Math.sin(z * 0.7)
  const uR = 0.6 + 0.1 * Math.sin(z * 0.5 + 2.0)
  wall *= 1 - Math.min(0.85,
    0.72 * p.side * nL * Math.exp(-((u - uL) * (u - uL)) / 0.045)
    + 0.66 * p.side * nR * Math.exp(-((u - uR) * (u - uR)) / 0.032))
  // benches: stretches of wall soften toward terraced ledges now and then
  const tr = 0.35 * p.bench * Math.pow(Math.max(0, Math.sin(z * 0.23 + (u < 0 ? 1.1 : 3.8))), 2)
  const q = Math.round(wall / 0.38) * 0.38
  wall += (q - wall) * tr
  // the spire: a lone tower standing off-center in the valley
  if (lm.type === 0) wall += 1.15 * lm.e * Math.exp(-((u - lm.u0) * (u - lm.u0)) / 0.005)
  // bumps at four scales — boulders, outcrops, ledges, shoulder hills;
  // a lake stills them, badlands sharpen them
  const calm = lm.type === 1 ? 1 - 0.85 * lm.e : 1
  const jag = (Math.sin(u * 21 + z * 4.7) + Math.sin(u * 43 + z * 9.1)
             + 1.6 * Math.sin(u * 9 + z * 2.3) + 1.2 * Math.sin(u * 13 + z * 3.7))
              * 0.06 * p.jag * calm * Math.min(1, au * 2.5)
  // and the floor itself rolls — real hills flowing under the drone
  const rolling = 0.05 + (0.01 + 0.09 * Math.sin(z * 1.15 + u * 0.6)
                + 0.05 * Math.sin(z * 2.9 + 1.2)) * calm
  return rolling + wall + jag
}

const meander = (x) =>
  1.05 * Math.sin(0.36 * x + 2.0) + 0.55 * Math.sin(0.17 * x + 0.7)
  + 0.22 * Math.sin(0.61 * x + 3.9)

// ---- the engine ------------------------------------------------------------

export function createCanyonEngine(canvas, opts = {}) {
  const ctx = canvas.getContext('2d')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const coarse = window.matchMedia('(pointer: coarse)').matches // touch device
  // offscreen layer for the holograph's reconstruction beam — its content
  // is masked to a feather-edged circle before compositing
  const off = document.createElement('canvas')
  const octx = off.getContext('2d')

  let W = 0
  let H = 0
  let clock = 0
  let raf = 0
  let pos = opts.startKm ? opts.startKm / 0.8 : 0
  let droneRoll = 0
  let subjectFreezeT = -10
  let handoffRoll = 0
  let gatePts = null // gate silhouette in screen space at handoff, normalized
  let plotPts = null // flat plot in screen space when the drone takes over
  let arriveT = -10
  const MORPH = 1.4 // seconds for the handoff merge, both directions
  let scorePlayStart = -1
  let speedMul = 1
  let currentId = 'science'
  let prevId = null
  let fade = 1
  const enterT = {}
  INSTRUMENTS.forEach((m) => { enterT[m.id] = -10 })

  // ---- the subject: fixed-scale samples of the section at `pos` ----
  let R = []
  let peaks = []
  let saddleT = 0.5
  let melodyDeg = [] // pentatonic degree per note slot, read off the ridge
  let melodyOff = [] // per-note swing offset in step units — the groove
  let melodyTie = new Set() // tie starts: n holds through n+1 — two per piece, apart
  let barCand = [] // per bar: every palette chord scored against the melody
  let bars = [] // the progression currently on the stand
  let progMode = '0' // preset index as a string, or 'random'
  let mood = MOODS[0] // the active scale + harmony flavour
  const chordOf = (name) => mood.chords.find((c) => c[0] === name)
  let scoreAC = null // the running performance — retrigger cuts it off
  let dtS = 0.016 // real seconds since last frame
  let mx = -1 // cursor on the canvas — the holograph's reconstruction beam
  let my = -1

  // ---- manual flight (the game): WASD takes the controls ----
  const BASE_ALT = 0.52 // cruise height over the valley floor, world units
  let manual = false
  let muX = 0 // lateral position in section units (-1 left wall, +1 right)
  let muV = 0
  let altO = 0 // altitude offset from cruise, world units
  let altV = 0
  let crashT = -10
  let runStart = 0 // pos at takeover/respawn — the current run's origin
  let bestRun = 0
  const keys = new Set()

  function rebuildWindow() {
    // normalize each section to its own full range — the same thing the
    // FPV camera's perspective does — so the plots carry the canyon's
    // drama: floor at the bottom of the frame, crests at the top
    const raw = []
    let mn = 1e9
    let mx = -1e9
    for (let i = 0; i <= NPTS; i++) {
      const v = crossH((i / NPTS) * 2 - 1, pos + GATE_AHEAD)
      raw.push(v)
      mn = Math.min(mn, v)
      mx = Math.max(mx, v)
    }
    R = raw.map((v) => (v - mn) / (mx - mn + 1e-9))
    const cand = []
    for (let i = 10; i < NPTS - 10; i++) {
      if (R[i] > R[i - 10] && R[i] > R[i + 10] && R[i] >= R[i - 3] && R[i] >= R[i + 3]) {
        cand.push({ t: i / NPTS, h: R[i] })
      }
    }
    cand.sort((a, b) => b.h - a.h)
    peaks = []
    for (const c of cand) {
      if (peaks.every((p) => Math.abs(p.t - c.t) > 0.14)) peaks.push(c)
      if (peaks.length === 2) break
    }
    if (peaks.length === 0) peaks.push({ t: 0.5, h: R[NPTS >> 1] })
    if (peaks.length === 1) {
      const t2 = peaks[0].t > 0.5 ? 0.2 : 0.8
      peaks.push({ t: t2, h: R[Math.round(t2 * NPTS)] })
    }
    const [a, b] = [peaks[0].t, peaks[1].t].sort((x, y) => x - y)
    let smn = 1e9
    for (let i = Math.round(a * NPTS); i <= Math.round(b * NPTS); i++) {
      if (R[i] < smn) { smn = R[i]; saddleT = i / NPTS }
    }

    // the melody: one pentatonic degree per notehead, read off the ridge
    melodyDeg = []
    for (let n = 0; n < SCORE_NOTES; n++) {
      const h = R[Math.round(((n + 0.5) / SCORE_NOTES) * NPTS)]
      melodyDeg.push(Math.round(Math.min(1, h) * (mood.penta.length - 1)))
    }
    melodyOff = melodyDeg.map(() => 0) // straight until performed
    // ties: where the terrain repeats a degree, at most two notes join —
    // and at most two such pairs per piece, never side by side
    melodyTie = new Set()
    let tieEnd = -3
    for (let n = 0; n < SCORE_NOTES - 1 && melodyTie.size < 2; n++) {
      if (melodyDeg[n + 1] !== melodyDeg[n]) continue
      if (n <= tieEnd + 1) continue
      melodyTie.add(n)
      tieEnd = n + 1
    }
    // the harmony: score every palette chord against each bar's melody
    // pitch-classes (downbeat counts double). ALL scores are kept, so each
    // performance can walk a different progression through the same melody
    barCand = []
    for (let bar = 0; bar < SCORE_NOTES / 4; bar++) {
      barCand.push(mood.chords.map((c, ci) => {
        let s = 0
        for (let k = 0; k < 4; k++) {
          const pc = mood.penta[melodyDeg[bar * 4 + k]] % 12
          if (c[2].includes(pc)) s += k === 0 ? 2 : 1
        }
        return { ci, s }
      }))
    }
    applyProgression()
  }

  // put the selected progression on the stand (the shuffled walk happens
  // at performance time, so at rest 'random' previews the best fit)
  function applyProgression() {
    bars = progMode === 'random'
      ? pickProgression(false)
      : mood.progs[+progMode].map(chordOf)
  }

  // walk the bars choosing a chord for each: the deterministic walk takes
  // the best fit (what the score displays at rest); the shuffled walk draws
  // among near-best fits — a different progression, built for the same melody
  function pickProgression(shuffle, rnd = Math.random) {
    const out = []
    let prevC = -1
    for (let bi = 0; bi < barCand.length; bi++) {
      const scores = barCand[bi]
      const lastBar = bi === barCand.length - 1
      // the walk leans home at the end — no dominant left hanging
      const adj = scores.map(({ ci, s }) => ({
        ci,
        s: s - (ci === prevC ? 0.6 : 0) + (lastBar && ci === 0 ? 1.2 : 0),
      }))
      const top = Math.max(...adj.map((c) => c.s))
      let pick
      if (shuffle) {
        const pool = adj.filter((c) => c.s >= top - 1.5)
        const w = pool.map((c) => Math.exp(c.s - top))
        let r = rnd() * w.reduce((a, b) => a + b, 0)
        pick = pool[pool.length - 1].ci
        for (let i = 0; i < pool.length; i++) {
          r -= w[i]
          if (r <= 0) { pick = pool[i].ci; break }
        }
      } else {
        pick = adj.reduce((a, b) => (b.s > a.s ? b : a)).ci
      }
      out.push(mood.chords[pick])
      prevC = pick
    }
    return out
  }
  rebuildWindow()

  const ridge = (t) => R[Math.max(0, Math.min(NPTS, Math.round(t * NPTS)))]

  // freeze the gate exactly as the FPV camera projects it — perspective,
  // meander offset, bob, bank and all — so the next lens can start its
  // line on those very pixels and relax into its own plot
  function captureGate() {
    const m0 = meander(pos)
    const look = (meander(pos + 1.2) - m0) / 1.2
    const bob = Math.sin(clock * 0.9) * 4 + Math.sin(clock * 0.53) * 2.5
    const pitch = -9 * Math.sin(clock * 0.13)
    const horY = H * 0.34 + bob * 0.4 + pitch
    const near = Math.pow(1 - GATE_D, 1.7)
    const rowY = horY + near * H * 0.9
    const amp = H * (0.06 + near * 1.05)
    const half = W * (0.042 + near * 0.46)
    const cxG = W / 2 + (meander(pos + GATE_AHEAD) - m0 - look * GATE_AHEAD * 0.85) * half * 0.5
              - muX * half
    const cosR = Math.cos(droneRoll)
    const sinR = Math.sin(droneRoll)
    const pts = []
    for (let i = 0; i <= NPTS; i++) {
      const u = (i / NPTS) * 2 - 1
      const x0 = cxG + u * half
      const y0 = rowY - (crossH(u, pos + GATE_AHEAD) - altO) * amp
      const dx = x0 - W / 2
      const dy = y0 - H * 0.55
      pts.push([
        (W / 2 + dx * cosR - dy * sinR) / W,
        (H * 0.55 + dx * sinR + dy * cosR) / H,
      ])
    }
    gatePts = pts
  }

  // the subject as the lenses see it: gate proportions, sheared by the bank
  // angle it arrived at — only the line tilts, the lens stays level.
  // Right after a handoff the line IS the gate, mid-merge toward the plot.
  const rp = (t) => {
    const x = t * W
    const y = H * 0.96 - ridge(t) * H * 0.92
    const fy = y + (x - W / 2) * Math.tan(handoffRoll)
    const m = gatePts ? ease((clock - subjectFreezeT) / MORPH) : 1
    if (m >= 1) return { x, y: fy }
    const g = gatePts[Math.max(0, Math.min(NPTS, Math.round(t * NPTS)))]
    const gx = g[0] * W
    const gy = g[1] * H
    return { x: gx + (x - gx) * m, y: gy + (fy - gy) * m }
  }
  const meters = (h) => Math.round(900 + h * 1400)

  function ridgePath(off = 0) {
    ctx.beginPath()
    for (let i = 0; i <= NPTS; i++) {
      const p = rp(i / NPTS)
      if (i) ctx.lineTo(p.x, p.y + off)
      else ctx.moveTo(p.x, p.y + off)
    }
  }

  // ---- lens renderers ----

  const DRAW = {
    science(t, te) {
      for (let k = 1; k <= 16; k++) {
        const born = ease(te * 2.2 - k * 0.09)
        if (born <= 0) continue
        const a = 0.5 * Math.exp(-k / 6) * (0.75 + 0.25 * Math.sin(t * 1.5 + k)) * born
        ctx.strokeStyle = `rgba(240,167,44,${a})`
        ctx.lineWidth = 1
        ridgePath(-k * k * 0.55); ctx.stroke()
        ridgePath(k * k * 0.55); ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(240,167,44,0.95)'
      ctx.lineWidth = 1.8
      ridgePath(); ctx.stroke()

      // the reconstruction beam: bring a light to the plate and the fringes
      // resolve into what wrote them — spherical wavefronts leaving the
      // peaks. Drawn on an offscreen layer, then masked to a circle whose
      // rim feathers out to transparent
      if (mx >= 0) {
        const rad = Math.min(W, H) * 0.19
        octx.clearRect(0, 0, W, H)
        octx.fillStyle = 'rgba(10,20,19,0.82)'
        octx.fillRect(0, 0, W, H)
        const lam = 13
        const drift = (t * 16) % lam
        octx.lineWidth = 1
        peaks.forEach((pk, pi) => {
          const c = rp(pk.t)
          const d0 = Math.hypot(mx - c.x, my - c.y)
          const k0 = Math.max(1, Math.floor((d0 - rad - drift) / lam))
          const k1 = Math.ceil((d0 + rad - drift) / lam)
          octx.strokeStyle = pi ? 'rgba(240,167,44,0.5)' : 'rgba(255,214,140,0.55)'
          for (let k = k0; k <= k1; k++) {
            octx.beginPath()
            octx.arc(c.x, c.y, k * lam + drift, 0, 7)
            octx.stroke()
          }
          octx.fillStyle = 'rgba(255,244,214,0.95)'
          octx.beginPath()
          octx.arc(c.x, c.y, 2.5, 0, 7)
          octx.fill()
        })
        // and the subject itself, bright under the light
        octx.strokeStyle = 'rgba(255,240,200,0.95)'
        octx.lineWidth = 2
        octx.beginPath()
        for (let i = 0; i <= NPTS; i++) {
          const p = rp(i / NPTS)
          if (i) octx.lineTo(p.x, p.y)
          else octx.moveTo(p.x, p.y)
        }
        octx.stroke()
        // the window: full strength inside, feathering to nothing at the rim
        const mask = octx.createRadialGradient(mx, my, 0, mx, my, rad)
        mask.addColorStop(0, 'rgba(255,255,255,1)')
        mask.addColorStop(0.72, 'rgba(255,255,255,1)')
        mask.addColorStop(1, 'rgba(255,255,255,0)')
        octx.globalCompositeOperation = 'destination-in'
        octx.fillStyle = mask
        octx.fillRect(0, 0, W, H)
        octx.globalCompositeOperation = 'source-over'
        ctx.drawImage(off, 0, 0)
      }
      hudText(W < 640
        ? `OBJECT BEAM @ KM ${(pos * 0.8).toFixed(1)} · λ 589 nm`
        : `OBJECT BEAM: TERRAIN @ KM ${(pos * 0.8).toFixed(1)} · λ 589 nm · SHINE THE CURSOR ON THE PLATE`,
      'rgba(240,167,44,0.6)')
    },

    flight(t, te) {
      // canyon run: fast, with a breathing throttle; the subject follows.
      // Only while this lens is ACTIVE — during the fade-out after a switch
      // the drone must not keep flying, or the handed-over curve would
      // drift away from the gate the visitor just saw.
      if (currentId === 'flight') {
        pos += dtS * (1.5 + 0.3 * Math.sin(t * 0.13)) * speedMul
        rebuildWindow()

        // manual flight: momentum steering, and the walls are real —
        // crossH is the collision map, not scenery
        if (manual) {
          muV += ((keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0)) * 2.2 * dtS
          altV += ((keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0)) * 2.6 * dtS
          muV *= Math.exp(-2.5 * dtS)
          altV *= Math.exp(-3 * dtS)
          muX = Math.max(-0.92, Math.min(0.92, muX + muV * dtS))
          altO = Math.max(-0.4, Math.min(1.7, altO + altV * dtS))
          if (clock - crashT > 1.2 && BASE_ALT + altO < crossH(muX, pos) + 0.03) {
            // a crash hands the drone back to the autopilot
            crashT = clock
            bestRun = Math.max(bestRun, (pos - runStart) * 0.8)
            runStart = pos
            muX = 0; muV = 0; altO = 0; altV = 0
            manual = false
            keys.clear()
          }
        }
      }

      const ROWS = 30
      const m0 = meander(pos)
      const look = (meander(pos + 1.2) - m0) / 1.2
      droneRoll += ((look * 0.55 + muV * 0.5) - droneRoll) * Math.min(1, dtS * 4.8)
      const bob = Math.sin(t * 0.9) * 4 + Math.sin(t * 0.53) * 2.5
      const pitch = -9 * Math.sin(t * 0.13)
      const horY = H * 0.34 + bob * 0.4 + pitch

      // horizon haze: a soft band that fades out on BOTH edges — a hard
      // edge here reads as half the screen turning green
      const haze = ctx.createLinearGradient(0, horY - H * 0.2, 0, horY + H * 0.12)
      haze.addColorStop(0, 'rgba(111,207,130,0)')
      haze.addColorStop(0.55, 'rgba(111,207,130,0.05)')
      haze.addColorStop(1, 'rgba(111,207,130,0)')
      ctx.fillStyle = haze
      ctx.fillRect(0, horY - H * 0.2, W, H * 0.32)

      ctx.save()
      ctx.translate(W / 2, H * 0.55); ctx.rotate(droneRoll); ctx.translate(-W / 2, -H * 0.55)

      // a distant range beyond the gorge, slow parallax
      ctx.strokeStyle = 'rgba(111,207,130,0.16)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let i = 0; i <= 60; i++) {
        const u = i / 60
        const y = horY - (terra(pos * 0.35 + u * 9 + 40) + 0.55) * H * 0.07
        if (i) ctx.lineTo(u * W, y)
        else ctx.moveTo(u * W, y)
      }
      ctx.stroke()

      let prevPts = null
      for (let r = ROWS; r >= 1; r--) {
        const d = r / ROWS
        const worldZ = pos + d * SPAN
        const near = Math.pow(1 - d, 1.7)
        const rowY = horY + near * H * 0.9
        const amp = H * (0.06 + near * 1.05)
        const half = W * (0.042 + near * 0.46)
        const cx = W / 2 + (meander(worldZ) - m0 - look * d * SPAN * 0.85) * half * 0.5
                 - muX * half
        const born = ease(te * 2 - d * 0.6)
        if (born <= 0) { prevPts = null; continue }
        const alpha = (0.1 + (1 - d) * 0.55) * born
        const secY = (u) => rowY - (crossH(u, worldZ) - altO) * amp

        ctx.strokeStyle = `rgba(111,207,130,${alpha})`
        ctx.lineWidth = d < 0.12 ? 1.8 : 1
        const pts = []
        ctx.beginPath()
        for (let s = 0; s <= 64; s++) {
          const u = s / 32 - 1
          const x = cx + u * half
          const y = secY(u)
          pts.push([x, y])
          if (s) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        }
        ctx.stroke()
        if (prevPts) {
          ctx.strokeStyle = `rgba(111,207,130,${alpha * 0.55})`
          ctx.lineWidth = 1
          for (let s = 0; s <= 64; s += 8) {
            ctx.beginPath()
            ctx.moveTo(prevPts[s][0], prevPts[s][1])
            ctx.lineTo(pts[s][0], pts[s][1])
            ctx.stroke()
          }
        }
        prevPts = pts
        ctx.fillStyle = `rgba(190,255,205,${(0.18 + (1 - d) * 0.4) * born})`
        ctx.fillRect(cx - half - 1, secY(-1) - 1, 2, 2)
        ctx.fillRect(cx + half - 1, secY(1) - 1, 2, 2)
      }

      ctx.restore()

      // THE GATE: the drone's lights washing over the section ahead —
      // this lit curve is exactly what every other lens receives. Drawn
      // outside the roll transform (rotation applied by hand) so that on
      // arrival it can pick the flat plot up off the page and carry it
      // into the canyon — the reverse of the drone→lens handoff.
      {
        const near = Math.pow(1 - GATE_D, 1.7)
        const rowY = horY + near * H * 0.9
        const amp = H * (0.06 + near * 1.05)
        const half = W * (0.042 + near * 0.46)
        const cxG = W / 2 + (meander(pos + GATE_AHEAD) - m0 - look * GATE_AHEAD * 0.85) * half * 0.5
                  - muX * half
        const cosR = Math.cos(droneRoll)
        const sinR = Math.sin(droneRoll)
        const mIn = plotPts ? ease((clock - arriveT) / MORPH) : 1
        // sampled at the gate's own row — the glow traces the wall it lights
        const gpt = (u) => {
          const x0 = cxG + u * half
          const y0 = rowY - (crossH(u, pos + GATE_AHEAD) - altO) * amp
          const dx = x0 - W / 2
          const dy = y0 - H * 0.55
          const x = W / 2 + dx * cosR - dy * sinR
          const y = H * 0.55 + dx * sinR + dy * cosR
          if (mIn >= 1) return [x, y]
          const p = plotPts[Math.max(0, Math.min(NPTS, Math.round(((u + 1) / 2) * NPTS)))]
          return [p[0] * W + (x - p[0] * W) * mIn, p[1] * H + (y - p[1] * H) * mIn]
        }
        const segs = 64
        for (let s = 0; s < segs; s++) {
          const u0 = (s / segs) * 2 - 1
          const u1 = ((s + 1) / segs) * 2 - 1
          const um = (u0 + u1) / 2
          const [xa, ya] = gpt(u0)
          const [xb, yb] = gpt(u1)
          const fall = Math.max(0, 1 - Math.abs(um) * 0.85)
          const flick = 0.9 + 0.1 * Math.sin(t * 7 + s * 0.9)
          ctx.strokeStyle = `rgba(255,244,214,${0.13 * fall * fall})`
          ctx.lineWidth = 8
          ctx.beginPath()
          ctx.moveTo(xa, ya); ctx.lineTo(xb, yb)
          ctx.stroke()
          ctx.strokeStyle = `rgba(255,250,235,${0.55 * fall * fall * flick})`
          ctx.lineWidth = 2.2
          ctx.beginPath()
          ctx.moveTo(xa, ya); ctx.lineTo(xb, yb)
          ctx.stroke()
        }
      }

      // ---- DJI-style telemetry panel (compact, near-square) ----
      const slim = W < 480 // phones: tighter panel, shorter labels
      const pw = slim ? 150 : 196
      const phh = 118
      const px0 = 16
      const py0 = H - phh - 16
      ctx.fillStyle = 'rgba(5,10,7,0.6)'
      ctx.fillRect(px0, py0, pw, phh)
      ctx.strokeStyle = 'rgba(111,207,130,0.3)'
      ctx.lineWidth = 1
      ctx.strokeRect(px0, py0, pw, phh)

      const batt = Math.max(21, Math.round(98 - pos * 0.6))
      const volts = (14.1 + batt * 0.012).toFixed(1)
      const sats = 16 + Math.round(Math.sin(t * 0.4) + Math.sin(t * 0.13))
      const fmin = String(Math.floor(Math.max(0, te) / 60)).padStart(2, '0')
      const fsec = String(Math.floor(Math.max(0, te) % 60)).padStart(2, '0')

      ctx.font = '9px ui-monospace, Menlo, monospace'
      ctx.textAlign = 'left'
      // where the drone is: the biome, and any landmark it's passing
      const bio = biomeParams(pos + GATE_AHEAD)
      const lmk = landmark(pos + GATE_AHEAD)
      ctx.fillStyle = 'rgba(190,255,205,0.85)'
      ctx.fillText(lmk.e > 0.45 ? `${bio.name} · ${lmk.name}` : bio.name, px0, py0 - 8)
      ctx.fillStyle = 'rgba(190,255,205,0.75)'
      if (manual) {
        ctx.fillText(`MANUAL · FLT ${fmin}:${fsec}`, px0 + 10, py0 + 16)
        ctx.fillText(
          slim
            ? `RUN ${((pos - runStart) * 0.8).toFixed(1)} · TOP ${bestRun.toFixed(1)}`
            : `RUN ${((pos - runStart) * 0.8).toFixed(1)}KM · BEST ${bestRun.toFixed(1)}KM`,
          px0 + 10, py0 + 30)
      } else {
        ctx.fillText(slim ? `SPORT · FLT ${fmin}:${fsec}` : `SPORT · GPS ${sats} · FLT ${fmin}:${fsec}`, px0 + 10, py0 + 16)
        ctx.fillText(`BAT ${batt}% · ${volts}V`, px0 + 10, py0 + 30)
      }
      const drawBars = (x, y, n) => {
        for (let b = 0; b < 5; b++) {
          ctx.fillStyle = b < n ? 'rgba(190,255,205,0.85)' : 'rgba(190,255,205,0.18)'
          ctx.fillRect(x + b * 5, y + (4 - b) * 2, 3, 2 + b * 2)
        }
      }
      ctx.fillStyle = 'rgba(190,255,205,0.5)'
      ctx.fillText('RC', px0 + 10, py0 + 46)
      drawBars(px0 + 28, py0 + 36, 4 + (Math.sin(t * 1.7) > 0.8 ? 1 : 0))
      ctx.fillStyle = 'rgba(190,255,205,0.5)'
      ctx.fillText('HD', px0 + 70, py0 + 46)
      drawBars(px0 + 88, py0 + 36, 3 + (Math.sin(t * 0.9 + 2) > 0 ? 1 : 0))

      // 2×2 value grid
      const gs = (37.4 + 7.5 * Math.sin(t * 0.13)) * speedMul
      const alt = 118 + bob * 1.5
      const vs = (3.6 * Math.cos(t * 0.9) + 1.3 * Math.cos(t * 0.53)) * 0.4
      const fields = [
        ['D', `${(pos * 0.8).toFixed(1)}KM`],
        ['H', `${alt.toFixed(0)}M`],
        ['H.S', `${gs.toFixed(0)}M/S`],
        ['V.S', `${(vs >= 0 ? '+' : '') + vs.toFixed(1)}M/S`],
      ]
      fields.forEach(([k, v], i) => {
        const fx = px0 + 10 + (i % 2) * ((pw - 20) / 2)
        const fy = py0 + 66 + Math.floor(i / 2) * 27
        ctx.font = '9px ui-monospace, Menlo, monospace'
        ctx.fillStyle = 'rgba(190,255,205,0.5)'
        ctx.fillText(k, fx, fy)
        ctx.font = '600 12px ui-monospace, Menlo, monospace'
        ctx.fillStyle = 'rgba(222,255,232,0.95)'
        ctx.fillText(v, fx, fy + 13)
      })

      // HUD (level — it belongs to the camera, not the world)
      ctx.strokeStyle = 'rgba(111,207,130,0.5)'
      ctx.lineWidth = 1
      const B = 16
      const L = 22
      const corners = [
        [B, B, 1, 0], [B, B, 0, 1], [W - B, B, -1, 0], [W - B, B, 0, 1],
        [B, H - B, 1, 0], [B, H - B, 0, -1], [W - B, H - B, -1, 0], [W - B, H - B, 0, -1],
      ]
      for (const [x, y, dx, dy] of corners) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * L, y + dy * L); ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(190,255,205,0.55)'
      ctx.beginPath(); ctx.moveTo(W / 2 - 14, H * 0.42); ctx.lineTo(W / 2 - 5, H * 0.42); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(W / 2 + 5, H * 0.42); ctx.lineTo(W / 2 + 14, H * 0.42); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(W / 2, H * 0.42 - 9); ctx.lineTo(W / 2, H * 0.42 - 3); ctx.stroke()
      // REC, top center
      ctx.font = '10px ui-monospace, Menlo, monospace'
      ctx.textAlign = 'center'
      if (Math.sin(t * 4) > 0) {
        ctx.fillStyle = 'rgba(255,92,70,0.95)'
        ctx.fillText('●', W / 2 - 28, 32)
      }
      ctx.fillStyle = 'rgba(232,236,239,0.75)'
      ctx.fillText(`REC ${fmin}:${fsec}`, W / 2 + 4, 32)

      // the game layer: an invitation to take over, and the price of a
      // wall — no invitation on touch devices, they have no keys
      if (!manual && !coarse) {
        ctx.font = '10px ui-monospace, Menlo, monospace'
        ctx.fillStyle = `rgba(190,255,205,${0.4 + 0.25 * Math.sin(t * 2.2)})`
        ctx.fillText('WASD — TAKE THE CONTROLS', W / 2, H - 18)
      }
      const cf = 1 - (clock - crashT) / 0.7
      if (cf > 0) {
        ctx.fillStyle = `rgba(255,70,50,${cf * 0.32})`
        ctx.fillRect(0, 0, W, H)
        ctx.font = '600 15px ui-monospace, Menlo, monospace'
        ctx.fillStyle = `rgba(255,205,195,${Math.min(1, cf * 1.6)})`
        ctx.fillText('CRASHED — AUTOPILOT RE-ENGAGED', W / 2, H * 0.3)
      }
    },

    art(t, te) {
      const cols = 26
      const rows = 5
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const born = ease(te * 1.6 - hash(i * 31 + j * 7) * 1.1)
          if (born <= 0) continue
          const t0 = i / cols
          const t1 = (i + 1) / cols
          const tm = (t0 + t1) / 2
          const yTop = (tt) => rp(tt).y
          const lerpY = (tt, jj) => yTop(tt) + (H * 0.9 - yTop(tt)) * (jj / rows)
          const jx = (hash(i * 7 + j) - 0.5) * 14
          const jy = (hash(i * 13 + j * 3) - 0.5) * 14
          const pulse = 0.65 + 0.35 * Math.sin(t * 1.2 + i * 0.7 + j)
          const bright = (1 - j / rows) * pulse * born
          ctx.fillStyle = `rgba(${70 + bright * 60},${110 + bright * 60},${190 + bright * 40},${(0.1 + bright * 0.3) * born})`
          ctx.beginPath()
          ctx.moveTo(t0 * W + jx, lerpY(t0, j) + jy)
          ctx.lineTo(t1 * W - jx, lerpY(t1, j) - jy)
          ctx.lineTo(tm * W + jy, lerpY(tm, j + 1) + jx)
          ctx.closePath()
          ctx.fill()
          ctx.fillStyle = `rgba(${90 + bright * 70},${130 + bright * 60},${210 + bright * 30},${(0.06 + bright * 0.22) * born})`
          ctx.beginPath()
          ctx.moveTo(t0 * W + jx, lerpY(t0, j) + jy)
          ctx.lineTo(t1 * W - jx, lerpY(t1, j) - jy)
          ctx.lineTo(tm * W - jy, lerpY(tm, Math.max(0, j - 1)))
          ctx.closePath()
          ctx.fill()
        }
      }
      ctx.strokeStyle = 'rgba(160,195,240,0.5)'
      ctx.lineWidth = 1
      ridgePath(); ctx.stroke()
      const gen = Math.min(4812, Math.floor(te * 2400))
      hudText(`GENERATION ${gen.toLocaleString()} · FITNESS ${Math.min(0.973, te * 0.5).toFixed(3)} · SUBJECT KM ${(pos * 0.8).toFixed(1)}`, 'rgba(111,155,220,0.65)')
    },

    music(t, te) {
      // the staff is tuned to the lens: one pentatonic degree per
      // half-space on the SAME vertical scale every other lens uses, so
      // the subject curve and the written notes agree by construction
      const yOf = (d) => H * 0.96 - (d / (mood.penta.length - 1)) * H * 0.92
      for (let s = 0; s < 5; s++) {
        const y = yOf(1 + 2 * s)
        ctx.strokeStyle = 'rgba(224,144,109,0.22)'
        ctx.lineWidth = 1
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke()
      }
      // the clef: pentatonic tablature has no traditional sign, so it
      // borrows guitar TAB's convention — the system's name written down
      // the staff, with the tonic marked on its line (A sits mid-staff)
      {
        const fs = Math.round(H * 0.062)
        ctx.font = `600 ${fs}px ui-monospace, Menlo, monospace`
        ctx.textAlign = 'left'
        ctx.fillStyle = 'rgba(224,144,109,0.18)'
        const letters = ['P', 'E', 'N', 'T']
        letters.forEach((ch, i) => {
          ctx.fillText(ch, 9, yOf(8 - i * 2) + fs * 0.36)
        })
        ctx.font = '9px ui-monospace, Menlo, monospace'
        ctx.fillStyle = 'rgba(224,144,109,0.3)'
        ctx.fillText('A 440', 13 + fs * 0.75, yOf(5) - 4)
      }
      // the window stretches past the last bar so the score stays lit
      // while the closing chord rings out
      const playing = scorePlayStart >= 0 && t - scorePlayStart < SCORE_DUR + 4
      const ph = playing ? (t - scorePlayStart) / SCORE_DUR : -1
      const noteXY = (n) => ({
        x: ((n + 0.5 + (melodyOff[n] || 0)) / SCORE_NOTES) * W,
        y: yOf(melodyDeg[n]),
      })
      // the subject: the same curve every lens shows, nudged through each
      // notehead — the nudge is at most the pitch quantization (half a
      // staff space), interpolated between notes so the shape survives.
      // It eases in on arrival and lets go on departure, so switching
      // lenses never snaps the line
      {
        const cf = currentId === 'music' ? ease(te / MORPH) : 1 - fade
        const nodes = []
        for (let n = 0; n < SCORE_NOTES; n++) {
          const p = noteXY(n)
          nodes.push({ tx: p.x / W, dy: (p.y - rp(p.x / W).y) * cf })
        }
        const corr = (tt) => {
          if (tt <= nodes[0].tx) return nodes[0].dy
          for (let k = 0; k < nodes.length - 1; k++) {
            if (tt <= nodes[k + 1].tx) {
              const u = (tt - nodes[k].tx) / (nodes[k + 1].tx - nodes[k].tx)
              return nodes[k].dy + (nodes[k + 1].dy - nodes[k].dy) * u
            }
          }
          return nodes[nodes.length - 1].dy
        }
        ctx.strokeStyle = 'rgba(224,144,109,0.30)'
        ctx.lineWidth = 1
        ctx.beginPath()
        for (let i = 0; i <= NPTS; i++) {
          const tt = i / NPTS
          const p = rp(tt)
          if (i) ctx.lineTo(p.x, p.y + corr(tt))
          else ctx.moveTo(p.x, p.y + corr(tt))
        }
        ctx.stroke()
      }
      for (let n = 0; n < SCORE_NOTES; n++) {
        const noteAt = (n + 0.5 + (melodyOff[n] || 0)) / SCORE_NOTES
        const p = noteXY(n)
        let on
        if (playing) on = ph > noteAt && ph < noteAt + 0.12 ? 1 : ph > noteAt ? 0.45 : 0.08
        else on = 0.25 + 0.15 * Math.sin(t * 1.4 - n * 0.6)
        ctx.fillStyle = `rgba(224,144,109,${0.35 + on * 0.65})`
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 5 + on * 3, 3.6 + on * 2, -0.3, 0, 7); ctx.fill()
        ctx.strokeStyle = `rgba(224,144,109,${0.3 + on * 0.4})`
        ctx.lineWidth = 1.2
        // stems follow convention: high notes hang down, low notes reach up
        ctx.beginPath()
        if (p.y >= H * 0.5) { ctx.moveTo(p.x + 5, p.y); ctx.lineTo(p.x + 5, p.y - 26) }
        else { ctx.moveTo(p.x - 5, p.y); ctx.lineTo(p.x - 5, p.y + 26) }
        ctx.stroke()
      }
      // tie arcs mark the held pairs, bowing away from the stems
      ctx.strokeStyle = 'rgba(224,144,109,0.5)'
      ctx.lineWidth = 1.2
      for (const n of melodyTie) {
        const a = noteXY(n)
        const b = noteXY(n + 1)
        const dir = a.y >= H * 0.5 ? 1 : -1
        ctx.beginPath()
        ctx.moveTo(a.x + 4, a.y + 9 * dir)
        ctx.quadraticCurveTo(
          (a.x + b.x) / 2,
          (dir > 0 ? Math.max(a.y, b.y) : Math.min(a.y, b.y)) + 18 * dir,
          b.x - 4, b.y + 9 * dir)
        ctx.stroke()
      }
      // bar lines and the harmony the algorithm read into this section
      ctx.font = '11px ui-monospace, Menlo, monospace'
      ctx.textAlign = 'left'
      bars.forEach(([name], b) => {
        const bx = ((b * 4) / SCORE_NOTES) * W
        if (b > 0) {
          ctx.strokeStyle = 'rgba(224,144,109,0.25)'
          ctx.lineWidth = 1
          ctx.beginPath(); ctx.moveTo(bx, yOf(9)); ctx.lineTo(bx, yOf(1)); ctx.stroke()
        }
        const cur = playing && ph >= b / bars.length && ph < (b + 1) / bars.length
        ctx.fillStyle = `rgba(224,144,109,${cur ? 0.95 : 0.45})`
        ctx.fillText(name, bx + 8, yOf(9) - 12)
      })
      if (playing && ph >= 0 && ph <= 1) {
        ctx.fillStyle = 'rgba(255,214,190,0.9)'
        ctx.fillRect(ph * W - 0.5, H * 0.1, 1, H * 0.78)
      }
      hudText(W < 640
        ? `OPUS KM ${(pos * 0.8).toFixed(1)}`
        : `OPUS KM ${(pos * 0.8).toFixed(1)} · ${mood.label} · ${bars.map((c) => c[0]).join(' – ')}`,
      'rgba(224,144,109,0.65)')
    },

    builds(t, te) {
      ctx.strokeStyle = 'rgba(207,224,242,0.08)'
      ctx.lineWidth = 1
      for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke() }
      for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() }
      ctx.strokeStyle = 'rgba(207,224,242,0.95)'
      ctx.lineWidth = 1.6
      ridgePath(); ctx.stroke()
      const base = H * 0.9
      ctx.setLineDash([6, 5])
      ctx.strokeStyle = `rgba(207,224,242,${0.4 * ease(te * 1.4)})`
      ctx.beginPath(); ctx.moveTo(0, base); ctx.lineTo(W * ease(te * 1.2), base); ctx.stroke()
      ctx.setLineDash([])
      ctx.font = '10px ui-monospace, Menlo, monospace'
      ctx.textAlign = 'center'
      peaks.forEach((pk, idx) => {
        const grow = ease(te * 1.4 - 0.4 - idx * 0.4)
        if (grow <= 0) return
        const p = rp(pk.t)
        ctx.strokeStyle = `rgba(207,224,242,${0.6 * grow})`
        ctx.beginPath(); ctx.moveTo(p.x, base); ctx.lineTo(p.x, base + (p.y - 6 - base) * grow); ctx.stroke()
        if (grow >= 1) {
          ctx.beginPath()
          ctx.moveTo(p.x - 4, p.y - 2); ctx.lineTo(p.x, p.y - 8); ctx.lineTo(p.x + 4, p.y - 2)
          ctx.stroke()
          ctx.fillStyle = 'rgba(207,224,242,0.9)'
          ctx.fillText(meters(pk.h) + ' m', p.x, p.y - 14)
        }
      })
      hudText(W < 640
        ? `SURVEY @ KM ${(pos * 0.8).toFixed(1)} · 1:25 000`
        : `SHEET 01 · SURVEY @ KM ${(pos * 0.8).toFixed(1)} · SCALE 1:25 000 · DRAWN: N.B.`,
      'rgba(207,224,242,0.65)')
    },

    field(t, te) {
      ctx.strokeStyle = 'rgba(232,226,208,0.45)'
      ctx.lineWidth = 1.4
      ridgePath(); ctx.stroke()
      const hi = peaks[0]
      const lo = peaks[1]
      const wps = [
        [0.05, '1. approach'],
        [lo.t, '2. fore-summit'],
        [saddleT, '3. the col'],
        [hi.t, '4. summit ♔'],
      ].sort((a, b) => a[0] - b[0])
      const endT = Math.max(hi.t, lo.t, saddleT)
      const prog = ease(te * 0.3)
      ctx.fillStyle = '#c4553a'
      const steps = 70
      for (let i = 0; i < steps * prog; i++) {
        const tt = 0.04 + (i / steps) * (endT - 0.04)
        const p = rp(tt)
        ctx.beginPath(); ctx.arc(p.x, p.y - 10, 1.8, 0, 7); ctx.fill()
      }
      ctx.font = '11px ui-monospace, Menlo, monospace'
      ctx.textAlign = 'center'
      for (const [tt, label] of wps) {
        if (prog < (tt - 0.04) / (endT - 0.04 + 1e-9)) continue
        const p = rp(tt)
        ctx.strokeStyle = 'rgba(232,226,208,0.8)'
        ctx.lineWidth = 1.2
        ctx.beginPath(); ctx.arc(p.x, p.y - 10, 5, 0, 7); ctx.stroke()
        ctx.fillStyle = 'rgba(232,226,208,0.85)'
        ctx.fillText(label, p.x, p.y - 26)
      }
      hudText(`GRADE: PD · SECTOR KM ${(pos * 0.8).toFixed(1)} · WHITE TO MOVE`, 'rgba(232,226,208,0.6)')
    },
  }

  function hudText(text, color) {
    ctx.font = '10px ui-monospace, Menlo, monospace'
    ctx.textAlign = 'left'
    ctx.fillStyle = color
    ctx.fillText(text, 16, H - 18)
  }

  // ---- lifecycle ----

  function resize() {
    W = canvas.clientWidth
    H = canvas.clientHeight
    canvas.width = W
    canvas.height = H
    off.width = W
    off.height = H
  }

  function bgOf(id) {
    return INSTRUMENTS.find((m) => m.id === id).bg
  }

  let lastTS = 0
  function frame(now) {
    // real elapsed time, not per-frame constants — on 120 Hz displays a
    // fixed step would run the world (and the playhead) at double speed
    dtS = lastTS ? Math.min(0.05, (now - lastTS) / 1000) : 0.016
    lastTS = now
    clock += dtS
    fade = Math.min(1, fade + dtS * 2.7)
    ctx.globalAlpha = 1
    ctx.fillStyle = prevId && fade < 1 ? bgOf(prevId) : bgOf(currentId)
    ctx.fillRect(0, 0, W, H)
    if (prevId && fade < 1) {
      ctx.globalAlpha = 1 - fade
      DRAW[prevId](clock, clock - enterT[prevId])
    }
    ctx.globalAlpha = fade
    if (fade < 1) { ctx.fillStyle = bgOf(currentId); ctx.fillRect(0, 0, W, H) }
    DRAW[currentId](clock, clock - enterT[currentId])
    // handoff: the subject arrives in white and keeps its tilt (rp carries
    // the bank angle, so everything anchored to the line follows it)
    const flash = 1 - (clock - subjectFreezeT) / 1.8
    if (currentId !== 'flight' && flash > 0) {
      ctx.strokeStyle = `rgba(255,250,235,${flash * 0.9})`
      ctx.lineWidth = 1.8
      ridgePath(); ctx.stroke()
    }
    ctx.globalAlpha = 1
    raf = requestAnimationFrame(frame)
  }

  const onMove = (e) => {
    const r = canvas.getBoundingClientRect()
    mx = e.clientX - r.left
    my = e.clientY - r.top
  }
  const onLeave = () => { mx = -1; my = -1 }
  canvas.addEventListener('mousemove', onMove)
  canvas.addEventListener('mouseleave', onLeave)

  // WASD flies the drone (arrows stay reserved for switching lenses);
  // the first press takes over from the autopilot and starts a run
  const FLY_KEYS = new Set(['w', 'a', 's', 'd'])
  const onKeyDown = (e) => {
    const k = e.key.toLowerCase()
    if (!FLY_KEYS.has(k) || e.repeat) return
    // sliders don't eat WASD — only real text/choice inputs do
    if (e.target.matches?.('input:not([type="range"]), textarea, select')) return
    if (currentId !== 'flight') return
    if (!manual) { manual = true; runStart = pos }
    keys.add(k)
  }
  const onKeyUp = (e) => keys.delete(e.key.toLowerCase())
  const onBlur = () => keys.clear()
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)

  resize()
  window.addEventListener('resize', resize)
  if (!reduced) {
    enterT[currentId] = 0
    raf = requestAnimationFrame(frame)
  }

  // ---- piano (built from scratch: inharmonic partials + hammer noise) ----

  function pianoNote(ac, master, f, t0, vel, dur = 1.5) {
    const note = ac.createGain()
    note.gain.setValueAtTime(0, t0)
    note.gain.linearRampToValueAtTime(vel, t0 + 0.006)
    note.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    const partials = [[1, 1], [2, 0.5], [3, 0.26], [4, 0.12], [5, 0.07], [6, 0.04]]
    for (const [h, a] of partials) {
      const o = ac.createOscillator()
      o.type = 'sine'
      o.frequency.value = f * h * (1 + 0.0007 * h * h)
      const og = ac.createGain()
      og.gain.setValueAtTime(a, t0)
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * Math.max(0.25, 1 - h * 0.13))
      o.connect(og); og.connect(note)
      o.start(t0); o.stop(t0 + dur)
    }
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.02), ac.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
    const noise = ac.createBufferSource()
    noise.buffer = buf
    const bp = ac.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = Math.min(6000, f * 3)
    bp.Q.value = 0.8
    const ng = ac.createGain()
    ng.gain.value = 0.3 * vel
    noise.connect(bp); bp.connect(ng); ng.connect(note)
    noise.start(t0)
    note.connect(master)
  }

  // a string pad: detuned saws breathing through a slow lowpass sweep —
  // the chords bloom under the melody instead of striking with it
  function stringChord(ac, master, freqs, t0, dur, vel, atk = 0.3) {
    const g = ac.createGain()
    g.gain.setValueAtTime(0, t0)
    g.gain.linearRampToValueAtTime(vel, t0 + dur * atk)
    g.gain.setValueAtTime(vel, t0 + dur * 0.72)
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur)
    const lp = ac.createBiquadFilter()
    lp.type = 'lowpass'
    lp.Q.value = 0.4
    lp.frequency.setValueAtTime(650, t0)
    lp.frequency.linearRampToValueAtTime(1500, t0 + dur * 0.45)
    lp.frequency.linearRampToValueAtTime(800, t0 + dur)
    lp.connect(g)
    g.connect(master)
    for (const f of freqs) {
      for (const det of [-7, 3, 11]) {
        const o = ac.createOscillator()
        o.type = 'sawtooth'
        o.frequency.value = f
        o.detune.value = det
        const og = ac.createGain()
        og.gain.value = 0.055
        o.connect(og)
        og.connect(lp)
        o.start(t0)
        o.stop(t0 + dur + 0.1)
      }
    }
  }

  // ---- public API ----

  return {
    setMode(id) {
      if (id === currentId || !DRAW[id]) return
      if (currentId === 'flight') {
        subjectFreezeT = clock
        handoffRoll = droneRoll
        captureGate()
      }
      if (id === 'flight') {
        // snapshot the flat plot so the gate can gather it up
        const pts = []
        for (let i = 0; i <= NPTS; i++) {
          const p = rp(i / NPTS)
          pts.push([p.x / W, p.y / H])
        }
        plotPts = pts
        arriveT = clock
      }
      prevId = currentId
      currentId = id
      fade = 0
      enterT[id] = clock
    },

    playValley() {
      // one performance at a time — retriggering cuts the previous one off
      if (scoreAC) scoreAC.close().catch(() => {})
      const AC = window.AudioContext || window.webkitAudioContext
      const ac = new AC()
      scoreAC = ac
      const master = ac.createGain()
      master.gain.value = 0.2
      master.connect(ac.destination)
      const T0 = ac.currentTime + 0.1
      const fOf = (deg) => 220 * Math.pow(2, mood.penta[deg] / 12)
      // seeded by the melody itself: the same valley always performs the
      // same way; fly somewhere new and the interpretation changes too
      const rnd = mulberry(melodyDeg.reduce((a, d) => (a * 31 + d) | 0, 7))

      // every performance is an interpretation: its own dynamic arc,
      // ornaments, bass style and pad voicing — the terrain writes the
      // notes, the player decides how to play them (tempo stays steady)
      const step = SCORE_STEP
      const arcs = [
        () => 1,
        (n) => 0.72 + 0.55 * (n / SCORE_NOTES),
        (n) => 0.78 + 0.5 * Math.sin((Math.PI * n) / SCORE_NOTES),
      ]
      const arc = arcs[Math.floor(rnd() * arcs.length)]
      const bassStyle = Math.floor(rnd() * 3) // held / pulsed / arpeggiated
      // syncopation: one or two notes land half a beat late — just enough
      // jazz to make you look up. Only cleanly struck, untied notes get
      // pushed; the bass stays on the grid so the push reads as groove
      melodyOff = melodyDeg.map(() => 0)
      const pushes = 1 + Math.floor(rnd() * 2)
      for (let k = 0; k < pushes; k++) {
        const c = 2 + Math.floor(rnd() * (SCORE_NOTES - 4))
        if (melodyDeg[c] !== melodyDeg[c - 1] && melodyDeg[c] !== melodyDeg[c + 1]) {
          melodyOff[c] = 0.5
        }
      }
      const lifted = rnd() < 0.5 // pad voicing: third popped up an octave

      // the melody: each notehead sounds exactly as the playhead crosses
      // it. Durations follow the terrain: the marked ties hold through
      // their second note, gentle steps sing legato, big leaps snap short
      for (let n = 0; n < SCORE_NOTES; n += 0) {
        const run = melodyTie.has(n) ? 2 : 1
        const last = n + run >= SCORE_NOTES
        const leap = last ? 1 : Math.abs(melodyDeg[n + run] - melodyDeg[n])
        const dur = last ? 3
          : run > 1 ? 0.6 + run * step * 2.2
          : leap >= 3 ? 0.55 : 1.3
        const t0 = T0 + (n + 0.5 + melodyOff[n]) * step + (rnd() - 0.5) * 0.02
        // emphasis: downbeats land harder, low notes carry more weight,
        // and the performance's dynamic arc shapes the whole phrase
        const vel = (0.6 + 0.3 * (1 - melodyDeg[n] / (mood.penta.length - 1)))
                  * arc(n) * (n % 4 === 0 ? 1.15 : 1) * (0.94 + rnd() * 0.12)
        pianoNote(ac, master, fOf(melodyDeg[n]), t0, vel, dur)
        n += run
      }

      // the backing: the selected progression — 'random' re-walks the bars
      // each performance — played as string pads, root under a blooming triad
      if (progMode === 'random') bars = pickProgression(true, rnd)
      else applyProgression()
      bars.forEach(([, rootPc, tones], b) => {
        const bt = T0 + b * 4 * step
        const bassF = 110 * Math.pow(2, rootPc / 12)
        const voiced = tones.map((pc, i) =>
          220 * Math.pow(2, pc / 12) * (lifted && i === 1 ? 2 : 1))
        // the last bar stops at the bar line so the ending lands clean
        const padDur = b === bars.length - 1 ? 4 * step * 1.02 : 4 * step * 1.3
        stringChord(ac, master, bassStyle === 0 ? [bassF, ...voiced] : voiced, bt, padDur, 0.8)
        if (bassStyle === 1) {
          pianoNote(ac, master, bassF, bt, 0.5, 1.3)
          pianoNote(ac, master, bassF, bt + 2 * step, 0.38, 1.3)
        } else if (bassStyle === 2) {
          ;[0, 7, 12, 7].forEach((semi, i) =>
            pianoNote(ac, master, bassF * Math.pow(2, semi / 12), bt + i * step, 0.34, 0.9))
        }
      })

      // and it ends at home: the tonic struck on the final bar line under
      // a long tonic pad that decays on its own — never left on the dominant
      const [, homePc, homeTones] = mood.chords[0]
      const endT = T0 + SCORE_NOTES * step
      stringChord(ac, master, [
        55 * Math.pow(2, homePc / 12),
        110 * Math.pow(2, homePc / 12),
        ...homeTones.map((pc) => 220 * Math.pow(2, pc / 12)),
      ], endT, 5, 0.75, 0.1)
      pianoNote(ac, master, 220, endT, 0.5, 3)

      scorePlayStart = clock + 0.1
    },

    getKm() {
      return pos * 0.8
    },

    setSpeed(mul) {
      speedMul = Math.max(0.1, Math.min(4, mul))
    },

    setProgression(mode) {
      progMode = String(mode)
      applyProgression()
    },

    setMood(id) {
      const m = MOODS.find((x) => x.id === id)
      if (!m || m === mood) return
      mood = m
      rebuildWindow() // remap the melody and rescore the harmony
    },

    destroy() {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('mousemove', onMove)
      canvas.removeEventListener('mouseleave', onLeave)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      if (scoreAC) scoreAC.close().catch(() => {})
    },
  }
}
