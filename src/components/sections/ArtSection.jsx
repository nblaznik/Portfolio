import { getArtPieces } from '../../lib/content.js'
import SectionShell from './SectionShell.jsx'

export default function ArtSection({ accent }) {
  const pieces = getArtPieces()

  return (
    <SectionShell
      eyebrow="INST 03 · Mesh — digital art"
      title="Pixels arranged with intent"
      intro="Generative work, renders, drawings — including portraits evolved from triangles, the same family as the mesh in the viewport."
      accent={accent}
    >
      {pieces.length === 0 ? (
        <div className="border border-dashed border-line px-6 py-14 text-center">
          <p className="text-lg text-mut">The gallery is still empty.</p>
          <p className="mx-auto mt-3 max-w-sm font-mono text-[11px] leading-relaxed text-dim">
            drop images into <span style={{ color: accent }}>src/content/art/</span> and they hang
            themselves here. captions optional — see captions.json.
          </p>
        </div>
      ) : (
        <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 [&>*]:mb-5">
          {pieces.map((piece) => (
            <figure key={piece.file} className="break-inside-avoid border border-line p-2">
              <img src={piece.url} alt={piece.title} loading="lazy" className="w-full" />
              <figcaption className="px-1 pt-2">
                <span className="text-sm font-medium">{piece.title}</span>
                {piece.note && (
                  <p className="mt-0.5 font-mono text-[11px] text-dim">{piece.note}</p>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </SectionShell>
  )
}
