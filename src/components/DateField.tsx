import { useEffect, useRef, useState } from 'react'

export function formatIsoToDdMmYyyy(iso?: string | null): string {
  if (!iso) return ''
  const match = String(iso).trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return ''
  return `${match[3]}/${match[2]}/${match[1]}`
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
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function maskDdMmYyyy(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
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
  const [display, setDisplay] = useState<string>(() => formatIsoToDdMmYyyy(value))
  const [invalid, setInvalid] = useState(false)
  const pickerRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setDisplay(formatIsoToDdMmYyyy(value))
    setInvalid(false)
  }, [value])

  const openPicker = () => {
    if (disabled) return
    const input = pickerRef.current
    if (!input) return
    try {
      if (typeof input.showPicker === 'function') {
        input.showPicker()
        return
      }
    } catch {
      // Fallback below for browsers restricting showPicker
    }
    input.focus()
    input.click()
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

  return (
    <div className={`relative w-full ${wrapperClassName}`}>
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
        tabIndex={-1}
        disabled={disabled}
        onClick={openPicker}
        aria-label="Chọn ngày (dd/mm/yyyy)"
        className="absolute right-2.5 top-1/2 mt-0.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink/65 transition hover:bg-sand/70 hover:text-teal-dark disabled:opacity-40"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        min={min}
        max={max}
        onChange={e => {
          const next = e.target.value
          setDisplay(formatIsoToDdMmYyyy(next))
          setInvalid(false)
          onChange(next)
        }}
        className="pointer-events-none absolute right-2 top-1/2 h-0 w-0 opacity-0"
      />
    </div>
  )
}
