import { getSports } from '../../lib/content.js'
import SectionShell from './SectionShell.jsx'

export default function FieldSection({ accent }) {
  const sports = getSports()

  return (
    <SectionShell
      eyebrow="INST 06 · Route — field & sport"
      title="Chess, mountains, and everything sweaty"
      intro="A climber reads a ridge as a sequence of moves — so does a chess player. The off-duty record lives here."
      accent={accent}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {sports.map((s) => (
          <div key={s.title} className="border border-line px-4 py-4">
            {s.imageUrl && (
              <img
                src={s.imageUrl}
                alt={s.title}
                loading="lazy"
                className="mb-3 max-h-44 w-full object-cover"
              />
            )}
            <h3 className="text-lg font-medium">{s.title}</h3>
            <p className="mt-1 text-[13px] leading-snug text-mut">{s.note}</p>
          </div>
        ))}
      </div>
    </SectionShell>
  )
}
