import { useState } from 'react'

// YouTube embed that only loads the iframe on click — until then it shows
// the video thumbnail with a sketched play button.
export function LazyYouTube({ id, title, accent = '#6fcf82' }) {
  const [playing, setPlaying] = useState(false)

  if (playing) {
    return (
      <div className="aspect-video w-full">
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className="group relative block aspect-video w-full overflow-hidden bg-black/40"
      aria-label={`Play: ${title}`}
    >
      <img
        src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
        alt={title}
        loading="lazy"
        className="h-full w-full object-cover opacity-80 saturate-[0.8] transition-all group-hover:opacity-100 group-hover:saturate-100"
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <svg
          width="60"
          height="60"
          viewBox="0 0 64 64"
          className="drop-shadow-lg transition-transform group-hover:scale-110"
        >
          <circle cx="32" cy="32" r="26" fill="#0b0d10" opacity="0.85" />
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke={accent}
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <path d="M26 21 L45 32 L26 43 Z" fill={accent} />
        </svg>
      </span>
    </button>
  )
}

function spotifyEmbedUrl(url) {
  try {
    const u = new URL(url)
    if (!u.pathname.startsWith('/embed')) u.pathname = '/embed' + u.pathname
    return u.toString()
  } catch {
    return url
  }
}

export function MusicEmbed({ track }) {
  if (track.type === 'youtube') {
    return <LazyYouTube id={track.id} title={track.title} accent="#e0906d" />
  }
  if (track.type === 'soundcloud') {
    return (
      <iframe
        className="w-full"
        height="130"
        allow="autoplay"
        title={track.title}
        src={`https://w.soundcloud.com/player/?url=${encodeURIComponent(track.id)}&color=%23e0906d&auto_play=false&show_user=true`}
      />
    )
  }
  if (track.type === 'spotify') {
    return (
      <iframe
        className="w-full"
        height="152"
        title={track.title}
        src={spotifyEmbedUrl(track.id)}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
      />
    )
  }
  return null
}
