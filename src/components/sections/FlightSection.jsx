import { getFlightVideos } from '../../lib/content.js'
import { LazyYouTube } from '../Embeds.jsx'
import SectionShell from './SectionShell.jsx'

export default function FlightSection({ accent }) {
  const videos = getFlightVideos()

  return (
    <SectionShell
      eyebrow="INST 02 · Drone — flight"
      title="Europe, from 120 m up"
      intro="Aerial films from quiet mornings. Embedded from YouTube — nothing hosted here. The canyon you just flew is procedural; these are the real thing."
      accent={accent}
    >
      <div className="grid gap-6 sm:grid-cols-2">
        {videos.map((v, i) => (
          <figure key={`${v.youtubeId}-${i}`} className="border border-line p-2.5">
            <LazyYouTube id={v.youtubeId} title={v.title} accent={accent} />
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2 px-1 pt-2.5">
              <span className="text-sm font-medium">{v.title}</span>
              <span className="font-mono text-[11px] text-dim">
                {v.location} · {v.date}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-6 font-mono text-[11px] text-dim">
        add flights in <span style={{ color: accent }}>src/content/flight/videos.json</span>
      </p>
    </SectionShell>
  )
}
