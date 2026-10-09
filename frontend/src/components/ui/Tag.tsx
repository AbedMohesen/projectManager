import { type HTMLAttributes, forwardRef, type MouseEvent } from 'react'
import { clsx } from 'clsx'

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'teal' | 'neutral' | 'amber'
  selected?: boolean
  removable?: boolean
  size?: 'sm' | 'md'
  onRemove?: () => void
}

const variantStyles = {
  primary: {
    base: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
    selected: 'bg-blue-800 text-white border-blue-800',
  },
  teal: {
    base: 'bg-teal-50 text-teal-700 border-teal-200 hover:bg-teal-100',
    selected: 'bg-teal-700 text-white border-teal-700',
  },
  neutral: {
    base: 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200',
    selected: 'bg-slate-800 text-white border-slate-800',
  },
  amber: {
    base: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
    selected: 'bg-amber-600 text-white border-amber-600',
  },
}

export const Tag = forwardRef<HTMLSpanElement, TagProps>(
  (
    {
      variant = 'primary',
      selected = false,
      removable = false,
      size = 'md',
      onRemove,
      className,
      children,
      onClick,
      ...props
    },
    ref
  ) => {
    const isInteractive = Boolean(onClick)
    const currentVariant = variantStyles[variant]

    const handleRemoveClick = (e: MouseEvent) => {
      e.stopPropagation()
      onRemove?.()
    }

    return (
      <span
        ref={ref}
        onClick={onClick}
        className={clsx(
          'inline-flex items-center gap-1.5 font-medium rounded-lg border transition-all duration-150',
          size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm',
          selected ? currentVariant.selected : currentVariant.base,
          isInteractive && 'cursor-pointer active:scale-95 select-none',
          className
        )}
        {...props}
      >
        <span>{children}</span>
        {removable && (
          <button
            type="button"
            onClick={handleRemoveClick}
            aria-label="Remove tag"
            className={clsx(
              'ms-1 p-0.5 rounded-full hover:bg-black/10 focus:outline-none transition-colors',
              selected ? 'text-white/80 hover:text-white' : 'text-slate-500 hover:text-slate-700'
            )}
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </span>
    )
  }
)
Tag.displayName = 'Tag'
