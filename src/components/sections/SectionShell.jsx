// Shared frame for every section: eyebrow in the instrument's ink,
// title, intro, then whatever the section renders.
export default function SectionShell({ eyebrow, title, intro, accent, children }) {
  return (
    <section className="animate-[fadein_0.5s_ease] py-12 sm:py-16">
      <style>{'@keyframes fadein { from { opacity: 0; transform: translateY(8px); } }'}</style>
      <div className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: accent }}>
        {eyebrow}
      </div>
      <h2 className="mt-2 text-3xl font-light tracking-tight sm:text-4xl">{title}</h2>
      {intro && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-mut">{intro}</p>}
      <div className="mt-8">{children}</div>
    </section>
  )
}
