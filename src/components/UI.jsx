import { Link } from 'react-router-dom'

const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50'

const variants = {
  primary:
    'bg-pine-800 text-white shadow-lg shadow-pine-900/20 hover:-translate-y-0.5 hover:bg-pine-900 hover:shadow-xl hover:shadow-pine-900/25',
  secondary:
    'border border-pine-900/10 bg-white text-pine-900 shadow-sm hover:-translate-y-0.5 hover:border-pine-900/25 hover:bg-pine-50',
  ghost: 'text-pine-800 hover:bg-pine-50',
  harvest:
    'bg-harvest-500 text-pine-950 shadow-lg shadow-harvest-900/10 hover:-translate-y-0.5 hover:bg-harvest-400',
  light:
    'bg-white text-pine-900 shadow-lg shadow-pine-950/20 hover:-translate-y-0.5 hover:bg-pine-50',
  outlineLight:
    'border border-white/25 text-white hover:border-white/50 hover:bg-white/10',
}

const sizes = {
  sm: 'px-4 py-2 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-sm sm:text-base',
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  to,
  href,
  type = 'button',
  ...props
}) {
  const classes = `${btnBase} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    )
  }
  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    )
  }
  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  )
}

export function Badge({ children, tone = 'pine', className = '' }) {
  const tones = {
    pine: 'border-pine-900/10 bg-pine-50 text-pine-800',
    harvest: 'border-harvest-600/10 bg-harvest-50 text-harvest-800',
    white: 'border-white/20 bg-white/10 text-white',
    red: 'border-red-200 bg-red-50 text-red-700',
    slate: 'border-slate-200 bg-slate-50 text-slate-600',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tones[tone] || tones.pine} ${className}`}
    >
      {children}
    </span>
  )
}

export function SectionHeading({ eyebrow, title, description, align = 'center', light = false }) {
  const alignment = align === 'left' ? 'text-left' : 'mx-auto text-center'
  return (
    <div className={`max-w-2xl ${alignment}`}>
      {eyebrow && (
        <p className={`eyebrow ${light ? '!text-pine-200/80' : ''}`}>
          <span className={`h-px w-6 ${light ? 'bg-pine-300/50' : 'bg-pine-500/50'}`} />
          {eyebrow}
        </p>
      )}
      <h2
        className={`mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl ${
          light ? 'text-white' : 'text-ink'
        }`}
      >
        {title}
      </h2>
      {description && (
        <p className={`mt-4 text-base leading-relaxed ${light ? 'text-pine-100/75' : 'text-pine-900/60'}`}>
          {description}
        </p>
      )}
    </div>
  )
}

export function ScoreRing({ score, size = 148, label = 'prob.', light = false }) {
  const stroke = size > 120 ? 10 : 8
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - Math.min(Math.max(score, 0), 100) / 100)
  const scoreText = size >= 130 ? 'text-4xl' : size >= 100 ? 'text-3xl' : 'text-2xl'
  const suffixText = size >= 130 ? 'text-xl' : size >= 100 ? 'text-lg' : 'text-base'

  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={light ? 'rgba(255,255,255,0.16)' : '#e2ecdd'}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={light ? '#bef264' : '#337c4c'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span
          className={`font-display font-extrabold leading-none tracking-tight ${scoreText} ${
            light ? 'text-white' : 'text-ink'
          }`}
        >
          {score}
          <span className={`${suffixText} ${light ? 'text-pine-200' : 'text-pine-600'}`}>%</span>
        </span>
        <span
          className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${
            light ? 'text-pine-200/70' : 'text-pine-900/40'
          }`}
        >
          {label}
        </span>
      </div>
    </div>
  )
}

export function FactorBar({ label, value, tone = 'pine', className = '' }) {
  const colors = {
    pine: 'bg-pine-600',
    lime: 'bg-lime-400',
    harvest: 'bg-harvest-500',
  }
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-pine-900/60">{label}</span>
        <span className="text-xs font-bold text-pine-900">{value}%</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-pine-100">
        <div
          className={`h-full origin-left animate-grow-bar rounded-full ${colors[tone] || colors.pine}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  )
}

export function Stat({ value, label, detail }) {
  return (
    <div>
      <p className="stat-value">{value}</p>
      <p className="mt-1 text-sm font-semibold text-pine-800">{label}</p>
      {detail && <p className="mt-0.5 text-xs text-pine-900/50">{detail}</p>}
    </div>
  )
}

export function CropIcon({ crop, size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-10 w-10 text-xl rounded-xl',
    md: 'h-14 w-14 text-3xl rounded-2xl',
    lg: 'h-20 w-20 text-4xl rounded-3xl',
  }
  return (
    <span
      className={`grid shrink-0 place-items-center bg-gradient-to-br from-pine-50 via-white to-harvest-50 shadow-inner ring-1 ring-pine-900/5 ${sizes[size]} ${className}`}
      aria-hidden="true"
    >
      {crop.icon}
    </span>
  )
}
