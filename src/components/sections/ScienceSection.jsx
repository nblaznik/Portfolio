import { getScience } from '../../lib/content.js'
import SectionShell from './SectionShell.jsx'

export default function ScienceSection({ accent }) {
  const science = getScience()

  return (
    <SectionShell
      eyebrow="INST 01 · Holograph — science"
      title="Holography of ultracold gases"
      intro={science.blurb}
      accent={accent}
    >
      <div className="border border-line px-5 py-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-dim">Thesis</div>
        <p className="mt-1.5 font-mono text-[15px] font-medium">“{science.thesis.title}”</p>
        <p className="mt-1 font-mono text-xs text-dim">
          {science.thesis.institution} · {science.thesis.note}
        </p>
      </div>

      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <div>
          <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-dim">
            Selected work
          </h3>
          <ul className="mt-4 space-y-4">
            {science.highlights.map((h) => (
              <li key={h.title} className="flex gap-3">
                <span className="mt-0.5 select-none font-mono text-xs" style={{ color: accent }}>
                  ▸
                </span>
                <div>
                  <span className="font-mono text-sm font-medium">
                    {h.link ? (
                      <a
                        href={h.link}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-dashed underline-offset-4 hover:text-fg"
                      >
                        {h.title}
                      </a>
                    ) : (
                      h.title
                    )}
                  </span>
                  <p className="mt-0.5 text-[13px] leading-snug text-mut">{h.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-mono text-[11px] uppercase tracking-[0.2em] text-dim">On paper</h3>
          <ol className="mt-4 space-y-3">
            {science.publications.map((p, i) => (
              <li key={p.title} className="flex gap-3 text-[13px] leading-snug">
                <span className="select-none font-mono text-dim">[{i + 1}]</span>
                <span className="text-mut">
                  {p.authors} ({p.year}). <em className="text-fg/85">{p.title}</em>. {p.venue}.
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </SectionShell>
  )
}
