import { clsx } from 'clsx'

export interface ChartItem {
  label: string
  value: number
  total?: number
  percentage?: number
  color?: string
  sublabel?: string
}

export interface ReportChartProps {
  title: string
  subtitle?: string
  items: ChartItem[]
  type?: 'horizontal-bars' | 'columns' | 'distribution'
  emptyMessage?: string
}

export function ReportChart({
  title,
  subtitle,
  items,
  type = 'horizontal-bars',
  emptyMessage = 'لا توجد بيانات متاحة حالياً للعرض',
}: ReportChartProps) {
  const maxVal = Math.max(...items.map((i) => i.value), 1)

  const defaultColors = [
    'bg-blue-600',
    'bg-emerald-600',
    'bg-amber-500',
    'bg-indigo-600',
    'bg-teal-600',
    'bg-rose-500',
  ]

  if (!items || items.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs text-center">
        <h3 className="text-sm font-bold text-slate-800 mb-1">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mb-4">{subtitle}</p>}
        <p className="text-xs text-slate-400 py-6">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <span className="text-[11px] font-semibold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200">
            {items.length} مؤشرات
          </span>
        </div>

        {type === 'horizontal-bars' && (
          <div className="space-y-3.5">
            {items.map((item, idx) => {
              const pct =
                typeof item.percentage === 'number'
                  ? item.percentage
                  : Math.round((item.value / (item.total || maxVal)) * 100)
              const colorClass = item.color || defaultColors[idx % defaultColors.length]

              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 truncate max-w-[200px] sm:max-w-[280px]">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-2 font-mono">
                      {item.sublabel && (
                        <span className="text-[11px] text-slate-400">{item.sublabel}</span>
                      )}
                      <span className="font-bold text-slate-900">{item.value}</span>
                      <span className="text-[11px] text-slate-400">({pct}%)</span>
                    </div>
                  </div>

                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={clsx('h-full rounded-full transition-all duration-500', colorClass)}
                      style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {type === 'columns' && (
          <div className="flex items-end justify-between gap-2 h-44 pt-6 pb-2 border-b border-slate-100">
            {items.map((item, idx) => {
              const heightPct = Math.round((item.value / maxVal) * 100)
              const colorClass = item.color || defaultColors[idx % defaultColors.length]

              return (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                >
                  <span className="text-[10px] font-bold text-slate-700 mb-1 opacity-80 group-hover:opacity-100 transition-opacity">
                    {item.value}
                  </span>
                  <div className="w-full max-w-[36px] bg-slate-100 rounded-t-lg h-full flex items-end overflow-hidden">
                    <div
                      className={clsx(
                        'w-full rounded-t-lg transition-all duration-500 group-hover:brightness-95',
                        colorClass
                      )}
                      style={{ height: `${Math.min(100, Math.max(4, heightPct))}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-2 truncate w-full text-center">
                    {item.label}
                  </span>
                </div>
              )
            })}
          </div>
        )}

        {type === 'distribution' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            {items.map((item, idx) => {
              const colorClass = item.color || defaultColors[idx % defaultColors.length]
              return (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span className={clsx('w-2 h-2 rounded-full', colorClass)} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900 font-mono">
                    {item.value}
                  </div>
                  {item.sublabel && (
                    <div className="text-[11px] text-slate-400">{item.sublabel}</div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
