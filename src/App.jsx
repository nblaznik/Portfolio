import { useCallback, useEffect, useRef, useState } from 'react'
import { createCanyonEngine, INSTRUMENTS, MOODS } from './engine/canyon.js'
import { getProfile } from './lib/content.js'
import ScienceSection from './components/sections/ScienceSection.jsx'
import FlightSection from './components/sections/FlightSection.jsx'
import ArtSection from './components/sections/ArtSection.jsx'
import MusicSection from './components/sections/MusicSection.jsx'
import BuildsSection from './components/sections/BuildsSection.jsx'
import FieldSection from './components/sections/FieldSection.jsx'
import Footer from './components/Footer.jsx'

const SECTIONS = {
  science: ScienceSection,
  flight: FlightSection,
  art: ArtSection,
  music: MusicSection,
  builds: BuildsSection,
  field: FieldSection,
}

function initialInstrument() {
  const hash = window.location.hash.slice(1)
  return INSTRUMENTS.some((m) => m.id === hash) ? hash : 'science'
}

// the viewport is the website; each instrument's material lives on its
// own page, opened in a new tab via #page/<id>
export default function App() {
  const hash = window.location.hash.slice(1)
  if (hash.startsWith('page/')) {
    const id = hash.slice(5)
    if (SECTIONS[id]) return <SectionPage id={id} />
  }
  return <Workbench />
}

function SectionPage({ id }) {
  const profile = getProfile()
  const inst = INSTRUMENTS.find((m) => m.id === id)
  const Section = SECTIONS[id]
  return (
    <div className="min-h-screen" style={{ backgroundColor: inst.bg }}>
      <header className="mx-auto flex max-w-5xl items-baseline justify-between px-5 pb-3 pt-5 sm:px-6">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.22em]">
            {profile.name}
          </span>
          <span
            className="ml-3 hidden align-middle font-mono text-[11px] tracking-[0.1em] sm:inline"
            style={{ color: inst.color }}
          >
            {inst.key} — {inst.name.toUpperCase()}
          </span>
        </div>
        <a
          href={`#${id}`}
          onClick={(e) => {
            e.preventDefault()
            window.location.hash = `#${id}`
            window.location.reload()
          }}
          className="font-mono text-[11px] tracking-[0.1em] text-dim underline decoration-dashed underline-offset-4 hover:text-fg"
        >
          ← the instruments
        </a>
      </header>
      <main className="mx-auto max-w-5xl px-5 sm:px-6">
        <Section accent={inst.color} />
      </main>
      <Footer />
    </div>
  )
}

function Workbench() {
  const profile = getProfile()
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const [active, setActive] = useState(initialInstrument)
  const [km, setKm] = useState(0)
  const [throttle, setThrottle] = useState(1)
  const [prog, setProg] = useState('0')
  const [vibe, setVibe] = useState('minor')

  useEffect(() => {
    const engine = createCanyonEngine(canvasRef.current)
    engineRef.current = engine
    const kmTimer = setInterval(() => setKm(engine.getKm()), 300)
    return () => {
      clearInterval(kmTimer)
      engine.destroy()
    }
  }, [])

  useEffect(() => {
    engineRef.current?.setMode(active)
    history.replaceState(null, '', `#${active}`)
  }, [active])

  const cycle = useCallback((dir) => {
    setActive((cur) => {
      const i = INSTRUMENTS.findIndex((m) => m.id === cur)
      return INSTRUMENTS[(i + dir + INSTRUMENTS.length) % INSTRUMENTS.length].id
    })
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea')) return
      if (e.key === 'ArrowRight') cycle(1)
      if (e.key === 'ArrowLeft') cycle(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cycle])

  const inst = INSTRUMENTS.find((m) => m.id === active)

  return (
    <div
      className="app-h flex flex-col overflow-hidden transition-colors duration-700"
      style={{ backgroundColor: inst.bg }}
    >
      <header className="flex items-baseline justify-between px-4 py-3 sm:px-6 sm:py-4">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.22em]">
            {profile.name}
          </span>
          <span className="ml-3 hidden align-middle font-mono text-[11px] tracking-[0.1em] text-dim sm:inline">
            {profile.tagline}
          </span>
        </div>
        <a
          href={profile.links.cv}
          target="_blank"
          rel="noreferrer"
          className="font-mono text-[11px] tracking-[0.1em] text-dim underline decoration-dashed underline-offset-4 hover:text-fg"
        >
          formal CV ↗
        </a>
      </header>

      <main className="flex min-h-0 flex-1 flex-col px-4 pb-3 sm:px-6">
        {/* the viewport — the whole site lives in here */}
        <div className="relative min-h-0 flex-1 overflow-hidden border border-line">
          <canvas ref={canvasRef} className="block h-full w-full" />
          <span className="absolute left-4 top-3.5 font-mono text-[10px] tracking-[0.18em] text-fg/75">
            <span className="max-sm:hidden">VIEWPORT 01 — LIVE · </span>KM {km.toFixed(1)}
          </span>
          <span
            className="absolute right-4 top-3.5 font-mono text-[10px] tracking-[0.18em] max-sm:hidden"
            style={{ color: inst.color }}
          >
            {inst.key} — {inst.name.toUpperCase()}
          </span>
          <a
            href={`#page/${active}`}
            target="_blank"
            rel="noreferrer"
            className="absolute right-4 top-3.5 border bg-black/40 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] hover:bg-black/60 sm:top-9"
            style={{ borderColor: `${inst.color}66`, color: inst.color }}
          >
            OPEN {inst.passion.toUpperCase()} ↗
          </a>
          {active === 'music' && (
            <div className="absolute bottom-4 right-4 flex flex-col items-end gap-2 sm:flex-row sm:items-center">
              <select
                value={vibe}
                onChange={(e) => {
                  setVibe(e.target.value)
                  engineRef.current?.setMood(e.target.value)
                }}
                aria-label="Scale mood"
                className="border border-[#e0906d]/40 bg-black/60 px-2 py-2.5 font-mono text-[10px] tracking-[0.1em] text-[#ffd6be]"
              >
                {MOODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <select
                value={prog}
                onChange={(e) => {
                  setProg(e.target.value)
                  engineRef.current?.setProgression(e.target.value)
                }}
                aria-label="Chord progression"
                className="border border-[#e0906d]/40 bg-black/60 px-2 py-2.5 font-mono text-[10px] tracking-[0.1em] text-[#ffd6be]"
              >
                {MOODS.find((m) => m.id === vibe).progs.map((p, i) => (
                  <option key={p.join()} value={String(i)}>
                    {p.join(' – ')}
                  </option>
                ))}
                <option value="random">SURPRISE ME</option>
              </select>
              <button
                type="button"
                onClick={() => engineRef.current?.playValley()}
                className="border border-fg/40 bg-black/40 px-3.5 py-2 font-mono text-[11px] tracking-[0.14em] hover:border-fg"
              >
                ▶ PLAY THIS VALLEY
              </button>
            </div>
          )}
          {active === 'flight' && (
            <label className="absolute bottom-4 right-4 flex items-center gap-3 border border-[#6fcf82]/40 bg-black/50 px-3.5 py-2.5 font-mono text-[10px] tracking-[0.16em] text-[#beffcd] max-sm:gap-2 max-sm:px-2.5 max-sm:py-2 max-sm:tracking-[0.08em]">
              <span className="max-sm:hidden">THROTTLE</span>
              <span className="sm:hidden">THR</span>
              <input
                type="range"
                min="0.25"
                max="3"
                step="0.05"
                value={throttle}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setThrottle(v)
                  engineRef.current?.setSpeed(v)
                }}
                onPointerUp={(e) => e.currentTarget.blur()}
                className="w-28 accent-[#6fcf82] max-sm:w-20"
                aria-label="Drone speed"
              />
              <span className="w-10 text-right tabular-nums max-sm:w-9">{Math.round(throttle * 100)}%</span>
            </label>
          )}
        </div>

        {/* the bench — tabs switch the lens; ↗ opens the material */}
        <div
          className="grid grid-cols-3 border border-t-0 border-line sm:grid-cols-6"
          role="tablist"
          aria-label="Instruments"
        >
          {INSTRUMENTS.map((m) => (
            <div
              key={m.id}
              className="relative border-l border-line first:border-l-0 max-sm:border-t max-sm:[&:nth-child(-n+3)]:border-t-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={m.id === active}
                onClick={() => setActive(m.id)}
                className="group w-full px-3 py-2.5 text-left hover:bg-fg/[0.04] focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-4 focus-visible:outline-fg/50"
              >
                <span
                  className="block font-mono text-[10px] tracking-[0.16em]"
                  style={{ color: m.id === active ? m.color : undefined }}
                >
                  <span className={m.id === active ? '' : 'text-dim'}>{m.key}</span>
                </span>
                <span className="mt-0.5 block text-sm font-medium">{m.name}</span>
                <span className="block text-[11px] text-dim">{m.passion}</span>
              </button>
              <a
                href={`#page/${m.id}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open the ${m.name} page`}
                className="absolute right-0.5 top-0 p-2 font-mono text-xs text-mut hover:text-fg"
              >
                ↗
              </a>
              <span
                className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5 transition-colors"
                style={{ backgroundColor: m.id === active ? m.color : 'transparent' }}
              />
            </div>
          ))}
        </div>

        <p className="mt-2 text-center font-mono text-[10px] tracking-[0.14em] text-dim">
          <span className="max-sm:hidden">
            ← → SWITCH INSTRUMENTS · WASD FLIES THE DRONE · ↗ OPENS THE MATERIAL — EVERY FLIGHT REWRITES THE SITE
          </span>
          <span className="sm:hidden">TAP AN INSTRUMENT · ↗ OPENS THE MATERIAL</span>
        </p>
      </main>
    </div>
  )
}
