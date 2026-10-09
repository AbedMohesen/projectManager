import { type ButtonHTMLAttributes, forwardRef } from 'react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Button component — implements all variants defined in the Academic Design System.
 * Source: Design System §5.1 (Buttons).
 *
 * Variants: primary | secondary | danger | outline-primary | icon
 * States: default | hover | active | disabled | loading
 */

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'danger'
  | 'outline-primary'
  | 'outline'
  | 'ghost'
  | 'icon'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  loading?: boolean
  loadingText?: string
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#1e40af] text-white border border-[#1e40af] hover:bg-[#1d4ed8] active:bg-[#172554] disabled:opacity-50 disabled:cursor-not-allowed',
  secondary:
    'bg-white text-[#0f172a] border border-[#cbd5e1] hover:bg-[#f1f5f9] active:bg-[#e2e8f0] disabled:opacity-50 disabled:cursor-not-allowed',
  danger:
    'bg-[#b91c1c] text-white border border-[#b91c1c] hover:bg-[#991b1b] active:bg-[#7f1d1d] disabled:opacity-50 disabled:cursor-not-allowed',
  'outline-primary':
    'bg-white text-[#1e40af] border border-[#1e40af] hover:bg-[#eff6ff] active:bg-[#dbeafe] disabled:opacity-50 disabled:cursor-not-allowed',
  outline:
    'bg-white text-[#1e40af] border border-[#cbd5e1] hover:bg-[#eff6ff] hover:border-[#1e40af] active:bg-[#dbeafe] disabled:opacity-50 disabled:cursor-not-allowed',
  ghost:
    'bg-transparent text-[#334155] border-transparent hover:bg-slate-100 hover:text-[#0f172a] active:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed',
  icon:
    'bg-white text-[#334155] border border-[#e2e8f0] rounded-full hover:bg-[#f1f5f9] disabled:opacity-50 disabled:cursor-not-allowed',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',   // Design System: spacing.sm spacing.lg, button-md font
  lg: 'px-6 py-2.5 text-base',
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      loading = false,
      loadingText,
      disabled,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const isActuallyLoading = isLoading || loading
    const isDisabled = disabled || isActuallyLoading

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={twMerge(
          clsx(
            // Base
            'inline-flex items-center justify-center gap-2 font-semibold',
            'rounded-lg transition-colors duration-150 focus-visible:outline-none',
            'focus-visible:ring-2 focus-visible:ring-[#1e40af] focus-visible:ring-offset-1',
            variant === 'icon' ? 'p-2' : sizeClasses[size],
            variantClasses[variant],
            className
          )
        )}
        {...props}
      >
        {isActuallyLoading && (
          <svg
            className="animate-spin h-4 w-4 shrink-0"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12" cy="12" r="10"
              stroke="currentColor" strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        )}
        {isActuallyLoading ? (loadingText ?? children) : children}
      </button>
    )
  }
)

Button.displayName = 'Button'

export { Button }
