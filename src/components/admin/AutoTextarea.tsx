import { TextareaHTMLAttributes, useEffect, useRef } from 'react'

interface AutoTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  minRows?: number
}

export function AutoTextarea({ minRows = 2, className = '', value, onChange, ...rest }: AutoTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null)

  const adjust = () => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  useEffect(() => {
    adjust()
  }, [value])

  return (
    <textarea
      ref={ref}
      rows={minRows}
      value={value}
      onChange={e => {
        onChange?.(e)
        adjust()
      }}
      className={`${className} resize-none overflow-hidden`}
      {...rest}
    />
  )
}
