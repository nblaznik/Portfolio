import { getProjects } from '../../lib/content.js'
import SectionShell from './SectionShell.jsx'

export default function BuildsSection({ accent }) {
  const projects = getProjects()

  return (
    <SectionShell
      eyebrow="INST 05 · Blueprint — builds & DIY"
      title="Things I made on purpose"
      intro="Code, solder, glue — built for the joy of building. Lab software that runs a real BEC machine, algorithms that draw with triangles, and whatever the workbench produces next."
      accent={accent}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {projects.map((p) => (
          <article key={p.title} className="flex flex-col border border-line px-4 py-4">
            {p.imageUrl && (
              <img
                src={p.imageUrl}
                alt={p.title}
                loading="lazy"
                className="mb-3 max-h-44 w-full object-cover"
              />
            )}
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-mono text-sm font-semibold">{p.title}</h3>
              <span className="shrink-0 font-mono text-[11px] text-dim">{p.year}</span>
            </div>
            <p className="mt-1.5 flex-1 text-[13px] leading-snug text-mut">{p.description}</p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {p.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-dashed border-line px-2 py-0.5 font-mono text-[10px] text-dim"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              {p.link && (
                <a
                  href={p.link}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 font-mono text-[11px] hover:underline"
                  style={{ color: accent }}
                >
                  see it →
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  )
}
