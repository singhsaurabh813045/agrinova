export default function Logo({ light = false, compact = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-2xl bg-pine-800 shadow-lg shadow-pine-950/20">
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="logo-leaf" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#bef264" />
              <stop offset="1" stopColor="#529a66" />
            </linearGradient>
          </defs>
          <path d="M20 30V17" stroke="#f5f8f2" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M20 22.5c-5.6 0-8.7-3.1-8.7-8.7 5.6 0 8.7 3.1 8.7 8.7Z" fill="url(#logo-leaf)" />
          <path d="M20 26.5c5 0 7.8-2.8 7.8-7.8-5 0-7.8 2.8-7.8 7.8Z" fill="#f5f8f2" fillOpacity="0.92" />
          <path d="M13 32.5h14" stroke="#bef264" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-display text-[19px] font-extrabold tracking-tight ${
              light ? 'text-white' : 'text-ink'
            }`}
          >
            AgriNova
          </span>
          <span
            className={`mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] ${
              light ? 'text-pine-200/70' : 'text-pine-700/50'
            }`}
          >
            Crop intelligence
          </span>
        </span>
      )}
    </span>
  )
}
