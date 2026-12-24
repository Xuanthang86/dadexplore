import {
  ChangeEvent,
  Children,
  isValidElement,
  KeyboardEvent,
  ReactNode,
  SelectHTMLAttributes,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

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

interface ParsedOption {
  value: string
  label: string
  disabled?: boolean
}

function extractText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractText).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return extractText(node.props.children)
  return ''
}

function parseOptions(children: ReactNode): ParsedOption[] {
  const result: ParsedOption[] = []
  Children.forEach(children, child => {
    if (!isValidElement<{ value?: string | number | readonly string[]; disabled?: boolean; children?: ReactNode }>(child)) {
      return
    }
    if (child.type === 'option') {
      const label = extractText(child.props.children)
      const rawVal = child.props.value
      const value = rawVal !== undefined ? String(rawVal) : label
      result.push({ value, label, disabled: Boolean(child.props.disabled) })
    } else if (child.props.children) {
      result.push(...parseOptions(child.props.children))
    }
  })
  return result
}

interface SelectWrapperProps extends SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string
  iconClassName?: string
}

/**
 * Bounded custom dropdown rendered via portal so the open menu ALWAYS matches
 * the trigger width and never overflows cards or gets clipped by overflow containers.
 */
export function SelectField({
  wrapperClassName = '',
  iconClassName = 'right-2.5 h-5 w-5 text-teal-dark',
  className = '',
  children,
  value,
  defaultValue,
  onChange,
  disabled,
  id,
  name,
  required,
  'aria-label': ariaLabel,
  title,
}: SelectWrapperProps) {
  const options = useMemo(() => parseOptions(children), [children])
  const isControlled = value !== undefined
  const [internalVal, setInternalVal] = useState<string>(() =>
    defaultValue !== undefined ? String(defaultValue) : options[0]?.value ?? ''
  )
  const currentVal = isControlled ? String(value ?? '') : internalVal
  const selectedOption = options.find(o => o.value === currentVal) ?? options[0]

  const [open, setOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState(0)
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; maxHeight: number; flipUp: boolean } | null>(null)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const updatePosition = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const viewportW = window.innerWidth
    const viewportH = window.innerHeight
    const pad = 8
    const width = Math.min(Math.max(rect.width, 80), viewportW - pad * 2)
    let left = rect.left
    if (left + width > viewportW - pad) left = viewportW - pad - width
    if (left < pad) left = pad

    const spaceBelow = viewportH - rect.bottom - pad
    const spaceAbove = rect.top - pad
    const flipUp = spaceBelow < 160 && spaceAbove > spaceBelow
    const available = flipUp ? spaceAbove : spaceBelow
    const maxHeight = Math.max(120, Math.min(260, available - 6))
    const top = flipUp ? rect.top - 4 : rect.bottom + 4
    setCoords({ top, left, width, maxHeight, flipUp })
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    const selectedIdx = options.findIndex(o => o.value === currentVal)
    setActiveIdx(selectedIdx >= 0 ? selectedIdx : 0)
  }, [open, updatePosition, options, currentVal])

  useEffect(() => {
    if (!open) return
    const onDocDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onScroll = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return
      setOpen(false)
    }
    const onResize = () => setOpen(false)
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDocDown)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const commitValue = (opt: ParsedOption) => {
    if (opt.disabled) return
    if (!isControlled) setInternalVal(opt.value)
    setOpen(false)
    if (onChange) {
      const synthetic = {
        target: { value: opt.value, name: name ?? '', id: id ?? '' },
        currentTarget: { value: opt.value, name: name ?? '', id: id ?? '' },
      } as unknown as ChangeEvent<HTMLSelectElement>
      onChange(synthetic)
    }
    triggerRef.current?.focus()
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) {
        setOpen(true)
        return
      }
      const delta = e.key === 'ArrowDown' ? 1 : -1
      setActiveIdx(prev => {
        let next = prev
        for (let i = 0; i < options.length; i++) {
          next = (next + delta + options.length) % options.length
          if (!options[next]?.disabled) return next
        }
        return prev
      })
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!open) {
        setOpen(true)
      } else if (options[activeIdx] && !options[activeIdx].disabled) {
        commitValue(options[activeIdx])
      }
    }
  }

  const marginMatches = className.match(/\bmt-[^\s]+/g) ?? []
  const wrapperMargin = marginMatches[marginMatches.length - 1] ?? ''
  const sanitizedClass = className
    .replace(/\b(block|appearance-none|mt-[^\s]+)\b/g, '')
    .trim()
  const hasExplicitPr = /\bpr-\d+/.test(sanitizedClass)

  return (
    <div className={`relative ${wrapperMargin} ${wrapperClassName}`}>
      {name && <input type="hidden" name={name} value={currentVal} required={required} />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        title={title ?? selectedOption?.label}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen(v => !v)}
        onKeyDown={handleKeyDown}
        className={`w-full items-center justify-between text-left disabled:cursor-not-allowed disabled:opacity-60 ${sanitizedClass} !flex ${hasExplicitPr ? '' : '!pr-9'}`}
      >
        <span className="block min-w-0 flex-1 truncate">
          {selectedOption?.label ?? ''}
        </span>
      </button>
      <DropdownIcon
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 transition-transform duration-150 ${
          open ? 'rotate-180' : ''
        } ${iconClassName}`}
      />
      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: 'fixed',
              top: coords.flipUp ? undefined : coords.top,
              bottom: coords.flipUp ? window.innerHeight - coords.top : undefined,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
              zIndex: 120,
            }}
            className="overflow-y-auto overflow-x-hidden rounded-xl border border-sand bg-white p-1 shadow-xl"
          >
            {options.map((opt, idx) => {
              const selected = opt.value === currentVal
              const active = idx === activeIdx
              return (
                <button
                  key={`${opt.value}-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  disabled={opt.disabled}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => commitValue(opt)}
                  className={`block w-full truncate rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                    opt.disabled
                      ? 'cursor-not-allowed text-ink/40'
                      : selected
                        ? 'bg-teal text-white font-semibold'
                        : active
                          ? 'bg-ivory text-teal-dark font-medium'
                          : 'text-ink hover:bg-ivory'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>,
          document.body
        )}
    </div>
  )
}
