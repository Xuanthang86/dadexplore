import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n'

export function formatIsoToDdMmYyyy(iso?: string | null): string {
  if (!iso) return ''
  const match = String(iso).trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return ''
  return `${match[3]}/${match[2]}/${match[1]}`
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function parseIsoParts(iso?: string | null): { year: number; month: number; day: number } | null {
  if (!iso) return null
  const match = String(iso).trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  if (month < 0 || month > 11 || day < 1 || day > 31) return null
  return { year, month, day }
}

function parseDdMmYyyyToIso(text: string): string | null {
  const clean = text.trim()
  if (!clean) return ''
  const match = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (!match) return null
  const day = Number(match[1])
  const month = Number(match[2])
  const year = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) return null
  const dt = new Date(year, month - 1, day)
  if (dt.getFullYear() !== year || dt.getMonth() !== month - 1 || dt.getDate() !== day) return null
  return toIsoDate(year, month - 1, day)
}

function maskDdMmYyyy(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

function getTodayIso(): string {
  const now = new Date()
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate())
}

const WEEKDAYS_VI = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const WEEKDAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

const MONTHS_VI = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
]
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

interface CalendarCell {
  iso: string
  day: number
  inMonth: boolean
  disabled: boolean
  isToday: boolean
  isSelected: boolean
}

interface DateFieldProps {
  value: string
  onChange: (isoDate: string) => void
  min?: string
  max?: string
  required?: boolean
  disabled?: boolean
  id?: string
  name?: string
  placeholder?: string
  className?: string
  wrapperClassName?: string
}

/**
 * Locale-independent date input that always displays and accepts dd/mm/yyyy
 * while storing/emitting standard ISO YYYY-MM-DD values.
 * Uses a custom interactive calendar popover so it works reliably across
 * all browsers, mobile Safari, and embedded iframes (no native showPicker quirks).
 */
export function DateField({
  value,
  onChange,
  min,
  max,
  required,
  disabled,
  id,
  name,
  placeholder = 'dd/mm/yyyy',
  className = '',
  wrapperClassName = '',
}: DateFieldProps) {
  const { lang } = useI18n()
  const isVi = lang === 'vi'
  const [display, setDisplay] = useState<string>(() => formatIsoToDdMmYyyy(value))
  const [invalid, setInvalid] = useState(false)
  const [open, setOpen] = useState(false)
  const [openUp, setOpenUp] = useState(false)

  const todayIso = useMemo(() => getTodayIso(), [])

  const [viewYear, setViewYear] = useState<number>(() => {
    const initial = parseIsoParts(value) ?? parseIsoParts(min) ?? parseIsoParts(todayIso)!
    return initial.year
  })
  const [viewMonth, setViewMonth] = useState<number>(() => {
    const initial = parseIsoParts(value) ?? parseIsoParts(min) ?? parseIsoParts(todayIso)!
    return initial.month
  })

  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setDisplay(formatIsoToDdMmYyyy(value))
    setInvalid(false)
  }, [value])

  useEffect(() => {
    if (!open) return
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const syncViewToValueOrBound = () => {
    const parsed = parseIsoParts(value) ?? parseIsoParts(min) ?? parseIsoParts(todayIso)!
    setViewYear(parsed.year)
    setViewMonth(parsed.month)
  }

  const toggleCalendar = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (disabled) return
    if (!open) {
      syncViewToValueOrBound()
      if (rootRef.current) {
        const rect = rootRef.current.getBoundingClientRect()
        const spaceBelow = window.innerHeight - rect.bottom
        setOpenUp(spaceBelow < 340 && rect.top > 340)
      }
    }
    setOpen(prev => !prev)
  }

  const shiftMonth = (delta: number, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const d = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
  }

  const selectDate = (iso: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if ((min && iso < min) || (max && iso > max)) return
    setDisplay(formatIsoToDdMmYyyy(iso))
    setInvalid(false)
    onChange(iso)
    setOpen(false)
  }

  const commitText = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) {
      setInvalid(false)
      onChange('')
      return
    }
    const iso = parseDdMmYyyyToIso(trimmed)
    if (!iso) {
      setInvalid(true)
      return
    }
    if ((min && iso < min) || (max && iso > max)) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setDisplay(formatIsoToDdMmYyyy(iso))
    onChange(iso)
  }

  const cells = useMemo<CalendarCell[]>(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1)
    // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate()
    const list: CalendarCell[] = []

    for (let i = startOffset - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i
      const prev = new Date(viewYear, viewMonth - 1, day)
      const iso = toIsoDate(prev.getFullYear(), prev.getMonth(), prev.getDate())
      list.push({
        iso,
        day,
        inMonth: false,
        disabled: Boolean((min && iso < min) || (max && iso > max)),
        isToday: iso === todayIso,
        isSelected: iso === value,
      })
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDate(viewYear, viewMonth, day)
      list.push({
        iso,
        day,
        inMonth: true,
        disabled: Boolean((min && iso < min) || (max && iso > max)),
        isToday: iso === todayIso,
        isSelected: iso === value,
      })
    }

    const total = list.length <= 35 ? 35 : 42
    const remaining = total - list.length
    for (let day = 1; day <= remaining; day++) {
      const next = new Date(viewYear, viewMonth + 1, day)
      const iso = toIsoDate(next.getFullYear(), next.getMonth(), next.getDate())
      list.push({
        iso,
        day,
        inMonth: false,
        disabled: Boolean((min && iso < min) || (max && iso > max)),
        isToday: iso === todayIso,
        isSelected: iso === value,
      })
    }

    return list
  }, [viewYear, viewMonth, min, max, todayIso, value])

  const yearOptions = useMemo(() => {
    const baseYear = new Date().getFullYear()
    const minY = parseIsoParts(min)?.year ?? baseYear - 2
    const maxY = parseIsoParts(max)?.year ?? baseYear + 5
    const start = Math.min(minY, viewYear)
    const end = Math.max(maxY, viewYear)
    const years: number[] = []
    for (let y = start; y <= end; y++) years.push(y)
    return years
  }, [min, max, viewYear])

  const weekdays = isVi ? WEEKDAYS_VI : WEEKDAYS_EN
  const months = isVi ? MONTHS_VI : MONTHS_EN
  const todayDisabled = Boolean((min && todayIso < min) || (max && todayIso > max))

  return (
    <div ref={rootRef} className={`relative w-full ${wrapperClassName}`}>
      <input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        maxLength={10}
        value={display}
        aria-invalid={invalid || undefined}
        onChange={e => {
          const masked = maskDdMmYyyy(e.target.value)
          setDisplay(masked)
          if (!masked) {
            setInvalid(false)
            onChange('')
            return
          }
          if (masked.length === 10) {
            const iso = parseDdMmYyyyToIso(masked)
            if (iso && (!min || iso >= min) && (!max || iso <= max)) {
              setInvalid(false)
              onChange(iso)
              const parsed = parseIsoParts(iso)
              if (parsed) {
                setViewYear(parsed.year)
                setViewMonth(parsed.month)
              }
            } else {
              setInvalid(true)
            }
          } else {
            setInvalid(false)
          }
        }}
        onBlur={e => commitText(e.target.value)}
        className={`${className} pr-10 ${invalid ? 'border-red-400 focus:border-red-500' : ''}`}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={toggleCalendar}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={isVi ? 'Chọn ngày (dd/mm/yyyy)' : 'Open calendar (dd/mm/yyyy)'}
        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink/70 transition hover:bg-sand/70 hover:text-teal-dark disabled:opacity-40"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isVi ? 'Lịch chọn ngày' : 'Date picker calendar'}
          onClick={e => {
            e.stopPropagation()
          }}
          className={`absolute left-0 z-50 w-[18.5rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-sand bg-white p-3.5 text-ink shadow-2xl sm:left-auto sm:right-0 ${
            openUp ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={e => shiftMonth(-1, e)}
              aria-label={isVi ? 'Tháng trước' : 'Previous month'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sand text-ink/75 transition hover:border-teal/40 hover:bg-ivory hover:text-teal-dark"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <div className="flex min-w-0 flex-1 items-center justify-center gap-1">
              <select
                aria-label={isVi ? 'Chọn tháng' : 'Select month'}
                value={viewMonth}
                onChange={e => setViewMonth(Number(e.target.value))}
                className="rounded-lg border border-sand bg-ivory px-2 py-1 text-xs font-semibold text-ink focus:border-teal focus:outline-none"
              >
                {months.map((label, idx) => (
                  <option key={label} value={idx}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                aria-label={isVi ? 'Chọn năm' : 'Select year'}
                value={viewYear}
                onChange={e => setViewYear(Number(e.target.value))}
                className="rounded-lg border border-sand bg-ivory px-2 py-1 text-xs font-semibold text-ink focus:border-teal focus:outline-none"
              >
                {yearOptions.map(y => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={e => shiftMonth(1, e)}
              aria-label={isVi ? 'Tháng sau' : 'Next month'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sand text-ink/75 transition hover:border-teal/40 hover:bg-ivory hover:text-teal-dark"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase tracking-wide text-ink/50">
            {weekdays.map(w => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map(cell => (
              <button
                key={cell.iso}
                type="button"
                disabled={cell.disabled}
                onClick={e => selectDate(cell.iso, e)}
                className={`flex h-9 w-full items-center justify-center rounded-lg text-xs font-semibold transition ${
                  cell.isSelected
                    ? 'bg-teal text-white shadow-sm'
                    : cell.disabled
                      ? 'cursor-not-allowed text-ink/25'
                      : cell.isToday
                        ? 'border border-teal/50 bg-teal/10 text-teal-dark hover:bg-teal/20'
                        : cell.inMonth
                          ? 'text-ink hover:bg-sand/70 hover:text-teal-dark'
                          : 'text-ink/40 hover:bg-ivory'
                }`}
              >
                {cell.day}
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-sand pt-2.5 text-xs font-semibold">
            <button
              type="button"
              onClick={e => {
                e.preventDefault()
                e.stopPropagation()
                setDisplay('')
                setInvalid(false)
                onChange('')
                setOpen(false)
              }}
              className="rounded-lg px-2 py-1 text-ink/60 transition hover:bg-ivory hover:text-red-600"
            >
              {isVi ? 'Xóa ngày' : 'Clear'}
            </button>
            <button
              type="button"
              disabled={todayDisabled}
              onClick={e => selectDate(todayIso, e)}
              className="rounded-lg bg-teal/10 px-2.5 py-1 text-teal-dark transition hover:bg-teal hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isVi ? 'Hôm nay' : 'Today'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
