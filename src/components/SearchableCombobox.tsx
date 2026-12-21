import { useEffect, useMemo, useRef, useState } from 'react'

export interface ComboboxOption {
  value: string
  label: string
  sublabel?: string
  keywords?: string
}

function normalizeText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

interface SearchableComboboxProps {
  value: string
  onChange: (value: string) => void
  options: ComboboxOption[]
  placeholder?: string
  inputClassName?: string
  emptyText?: string
  suggestedLabel?: string
  maxItems?: number
  id?: string
  required?: boolean
}

export function SearchableCombobox({
  value,
  onChange,
  options,
  placeholder,
  inputClassName = '',
  emptyText = 'Không tìm thấy gợi ý phù hợp - bạn có thể tự nhập.',
  suggestedLabel = 'Gợi ý phổ biến',
  maxItems = 8,
  id,
  required,
}: SearchableComboboxProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const filtered = useMemo(() => {
    const q = normalizeText(value)
    if (!q) return options.slice(0, maxItems)
    const scored = options
      .map(opt => {
        const hayLabel = normalizeText(opt.label)
        const hayVal = normalizeText(opt.value)
        const haySub = normalizeText(opt.sublabel || '')
        const hayKw = normalizeText(opt.keywords || '')
        let score = 0
        if (hayLabel.startsWith(q) || hayVal.startsWith(q)) score = 3
        else if (hayLabel.includes(q) || hayVal.includes(q)) score = 2
        else if (haySub.includes(q) || hayKw.includes(q)) score = 1
        return { opt, score }
      })
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(x => x.opt)
    return scored.slice(0, maxItems)
  }, [options, value, maxItems])

  useEffect(() => {
    setActiveIndex(-1)
  }, [value, open])

  const handleSelect = (val: string) => {
    onChange(val)
    setOpen(false)
  }

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          required={required}
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={e => {
            onChange(e.target.value)
            setOpen(true)
          }}
          onKeyDown={e => {
            if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              setOpen(true)
              return
            }
            if (!open) return
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActiveIndex(prev => (prev + 1 < filtered.length ? prev + 1 : 0))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActiveIndex(prev => (prev - 1 >= 0 ? prev - 1 : filtered.length - 1))
            } else if (e.key === 'Enter' && activeIndex >= 0 && filtered[activeIndex]) {
              e.preventDefault()
              handleSelect(filtered[activeIndex].value)
            } else if (e.key === 'Escape') {
              setOpen(false)
            }
          }}
          className={`${inputClassName} pr-9`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle suggestions"
          onClick={() => setOpen(prev => !prev)}
          className="absolute right-2.5 top-1/2 mt-0.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-teal-dark/70 transition hover:bg-sand/70 hover:text-teal-dark"
        >
          <svg className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M6 9l6 6 6-6H6z" />
          </svg>
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-sand bg-white p-1.5 shadow-xl">
          {!value.trim() && (
            <p className="px-2.5 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wide text-ink/50">
              {suggestedLabel}
            </p>
          )}
          {filtered.length > 0 ? (
            <ul role="listbox" className="space-y-0.5">
              {filtered.map((opt, idx) => {
                const isSelected = value === opt.value
                const isActive = idx === activeIndex
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseDown={e => e.preventDefault()}
                      onClick={() => handleSelect(opt.value)}
                      className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                        isActive
                          ? 'bg-teal/15 text-teal-dark'
                          : isSelected
                            ? 'bg-teal/10 font-semibold text-teal-dark'
                            : 'text-ink hover:bg-ivory'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{opt.label}</span>
                        {opt.sublabel && (
                          <span className="block truncate text-xs text-ink/60">{opt.sublabel}</span>
                        )}
                      </span>
                      {isSelected && (
                        <svg className="mt-0.5 h-4 w-4 shrink-0 text-teal" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="px-3 py-2.5 text-xs text-ink/60">{emptyText}</p>
          )}
        </div>
      )}
    </div>
  )
}
