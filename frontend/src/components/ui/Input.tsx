import { forwardRef, type InputHTMLAttributes } from 'react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Input component — implements text-input spec from the Academic Design System.
 * Source: Design System §5.2 (Form Inputs).
 *
 * Wraps a native <input> with label, error message, and helper text.
 */

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  /** Marks the field as required with a visible asterisk */
  required?: boolean
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, required, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-semibold text-[#0f172a] leading-tight"
          >
            {label}
            {required && (
              <span className="text-[#b91c1c] ms-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <input
          ref={ref}
          id={inputId}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
          className={twMerge(
            clsx(
              // Base — Design System text-input spec
              'block w-full px-3 py-2 text-sm text-[#0f172a] bg-white',
              'border border-[#cbd5e1] rounded-lg',
              'placeholder:text-[#64748b]',
              'transition-colors duration-150',
              // Focus state with primary ring
              'focus:outline-none focus:border-[#1e40af]',
              'focus:shadow-[0_0_0_3px_rgba(30,64,175,0.15)]',
              // Error state
              error && 'border-[#b91c1c] focus:border-[#b91c1c] focus:shadow-[0_0_0_3px_rgba(185,28,28,0.15)]',
              // Disabled state
              'disabled:bg-[#f8fafc] disabled:cursor-not-allowed disabled:text-[#94a3b8]',
              className
            )
          )}
          {...props}
        />

        {error && (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="text-xs text-[#b91c1c] flex items-center gap-1"
          >
            <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        )}

        {helperText && !error && (
          <p id={`${inputId}-helper`} className="text-xs text-[#64748b]">
            {helperText}
          </p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'

export { Input }
export type { InputProps }
