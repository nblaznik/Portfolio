import { getProfile } from '../lib/content.js'

const LINKS = [
  ['github', 'GitHub'],
  ['linkedin', 'LinkedIn'],
  ['scholar', 'Scholar'],
  ['instagram', 'Instagram'],
  ['cv', 'Full CV'],
]

export default function Footer() {
  const profile = getProfile()

  return (
    <footer className="mt-8 border-t border-line">
      <div className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-between gap-4 px-5 py-8 sm:px-6">
        <div>
          <p className="text-[15px] text-mut">{profile.intro}</p>
          <p className="mt-2 font-mono text-[11px] tracking-[0.1em] text-dim">
            ⌂ {profile.location}
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs">
          {LINKS.map(([key, label]) =>
            profile.links[key] ? (
              <a
                key={key}
                href={profile.links[key]}
                target="_blank"
                rel="noreferrer"
                className="text-dim underline decoration-dashed underline-offset-4 hover:text-fg"
              >
                {label}
              </a>
            ) : null,
          )}
          <a
            href={`mailto:${profile.links.email}`}
            className="text-dim underline decoration-dashed underline-offset-4 hover:text-fg"
          >
            say hi
          </a>
        </nav>
      </div>
    </footer>
  )
}
