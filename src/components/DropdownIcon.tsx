import type { SelectHTMLAttributes } from 'react'

interface DropdownIconProps {
  className?: string
}

/** Unified solid downward triangle icon used across all dropdowns and selects. */
export function DropdownIcon({ className = 'h-4 w-4 text-teal-dark' }: DropdownIconProps) {
  return (
    <svg
      className={`shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6H6z" />
    </svg>
  )
}

interface SelectWrapperProps extends SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string
  iconClassName?: string
}

/** Accessible native select wrapped with appearance-none and the unified DropdownIcon. */
export function SelectField({
  wrapperClassName = '',
  iconClassName = 'right-2.5 h-5 w-5 text-teal-dark',
  className = '',
  children,
  ...rest
}: SelectWrapperProps) {
  return (
    <div className={`relative ${wrapperClassName}`}>
      <select
        {...rest}
        className={`w-full appearance-none pr-9 ${className}`}
      >
        {children}
      </select>
      <DropdownIcon
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 ${iconClassName}`}
      />
    </div>
  )
}
