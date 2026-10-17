import type { LucideIcon } from 'lucide-react'
import { clsx } from 'clsx'

export interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon?: LucideIcon
  badge?: string
  color?: 'blue' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate'
  progress?: number
  loading?: boolean
}

const colorStyles = {
  blue: {
    iconBg: 'bg-blue-50 text-blue-700',
    border: 'border-slate-200 hover:border-blue-300',
    progress: 'bg-blue-600',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-700',
    border: 'border-slate-200 hover:border-emerald-300',
    progress: 'bg-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-700',
    border: 'border-slate-200 hover:border-amber-300',
    progress: 'bg-amber-600',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  rose: {
    iconBg: 'bg-rose-50 text-rose-700',
    border: 'border-slate-200 hover:border-rose-300',
    progress: 'bg-rose-600',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  indigo: {
    iconBg: 'bg-indigo-50 text-indigo-700',
    border: 'border-slate-200 hover:border-indigo-300',
    progress: 'bg-indigo-600',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  slate: {
    iconBg: 'bg-slate-100 text-slate-700',
    border: 'border-slate-200 hover:border-slate-300',
    progress: 'bg-slate-600',
    badge: 'bg-slate-50 text-slate-700 border-slate-200',
  },
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  color = 'blue',
  progress,
  loading = false,
}: KpiCardProps) {
  const styles = colorStyles[color]

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs animate-pulse space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-4 bg-slate-200 rounded-md w-24" />
          <div className="w-10 h-10 bg-slate-100 rounded-xl" />
        </div>
        <div className="h-8 bg-slate-200 rounded-md w-16" />
        <div className="h-3 bg-slate-100 rounded-md w-32" />
      </div>
    )
  }

  return (
    <div
      className={clsx(
        'bg-white border rounded-2xl p-5 shadow-xs transition-all duration-200',
        styles.border
      )}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="space-y-1">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide block">
            {title}
          </span>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-sans">
            {value}
          </div>
        </div>

        {Icon && (
          <div
            className={clsx(
              'w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-2xs',
              styles.iconBg
            )}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {(subtitle || badge) && (
        <div className="flex items-center justify-between gap-2 pt-1 text-xs">
          {subtitle && <span className="text-slate-500 font-medium truncate">{subtitle}</span>}
          {badge && (
            <span
              className={clsx(
                'px-2 py-0.5 rounded-md font-semibold text-[11px] border shrink-0',
                styles.badge
              )}
            >
              {badge}
            </span>
          )}
        </div>
      )}

      {typeof progress === 'number' && (
        <div className="mt-3">
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div
              className={clsx('h-full rounded-full transition-all duration-500', styles.progress)}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
