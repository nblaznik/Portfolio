import { getMusicTracks } from '../../lib/content.js'
import { MusicEmbed } from '../Embeds.jsx'
import SectionShell from './SectionShell.jsx'

export default function MusicSection({ accent }) {
  const tracks = getMusicTracks()

  return (
    <SectionShell
      eyebrow="INST 04 · Score — music"
      title="Organized noise, occasionally in key"
      intro="Recordings and experiments. And one instrument that never repeats itself: press ▶ PLAY THIS VALLEY in the viewport — the melody is wherever the drone last flew."
      accent={accent}
    >
      <div className="space-y-5">
        {tracks.map((track) => (
          <div key={`${track.type}-${track.id}`} className="border border-line p-3">
            <div className="mb-2 flex items-baseline justify-between px-1">
              <span className="text-sm font-medium">{track.title}</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-dim">
                {track.type}
              </span>
            </div>
            <MusicEmbed track={track} />
            {track.note && <p className="mt-2 px-1 text-[13px] text-mut">{track.note}</p>}
          </div>
        ))}
      </div>
      <p className="mt-6 font-mono text-[11px] text-dim">
        add tracks in <span style={{ color: accent }}>src/content/music/tracks.json</span>
      </p>
    </SectionShell>
  )
}
