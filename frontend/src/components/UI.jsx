import { Sparkles } from 'lucide-react'

export function BrandLogo({ size = 'md', subtitle = false }) {
  const iconWrap = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl'
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl'
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className={`${iconWrap} bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 flex items-center justify-center shadow-md shadow-indigo-500/25`}>
        <Sparkles className={`${iconSize} text-white`} />
      </div>
      <div className="leading-tight">
        <span className={`${textSize} font-extrabold tracking-tight bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 dark:from-indigo-400 dark:via-violet-400 dark:to-cyan-300 bg-clip-text text-transparent`}>
          SmartCV
        </span>
        {subtitle && (
          <p className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 font-semibold">
            AI Resume Suite
          </p>
        )}
      </div>
    </div>
  )
}

export function LoadingSpinner({ label = 'Loading...', fullPage = false }) {
  const inner = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="w-10 h-10 rounded-full border-4 border-indigo-200 dark:border-indigo-500/20 border-t-indigo-600 dark:border-t-cyan-400 animate-spin" />
      <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</p>
    </div>
  )
  if (fullPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        {inner}
      </div>
    )
  }
  return inner
}

export function ScoreRing({ score = 0, size = 120, label = 'Score' }) {
  const radius = (size - 16) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, Number(score) || 0))
  const offset = circumference - (clamped / 100) * circumference

  const color =
    clamped >= 75 ? '#10b981' : clamped >= 50 ? '#6366f1' : '#f59e0b'

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="-rotate-90" width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth="10"
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-slate-900 dark:text-white leading-none">
          {Math.round(clamped)}
        </span>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1">
          {label}
        </span>
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card p-10 text-center flex flex-col items-center justify-center gap-3 animate-fade-in">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
          <Icon className="w-7 h-7" />
        </div>
      )}
      <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function SampleDataBanner({ text }) {
  return (
    <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
      <span className="px-2 py-0.5 rounded-md bg-amber-200/80 dark:bg-amber-500/25 font-bold text-[10px] uppercase tracking-wider shrink-0 mt-0.5">
        Sample Data
      </span>
      <p className="leading-relaxed">
        {text ||
          'Displayed job listings come from a clearly labelled fictional sample dataset stored in MongoDB for academic demonstration. No live external job openings or URLs are invented.'}
      </p>
    </div>
  )
}
