import { SITE } from '../config'
import { useI18n } from '../lib/i18n'
import { getPriceDisplay, ServicePrice } from '../lib/pricing'

interface PriceDisplayProps {
  price: ServicePrice
  variant?: 'badge' | 'inline' | 'large'
  usdToVnd?: number
  contactHref?: string
  contactLabel?: string
  onContactClick?: () => void
}

function isSafeHref(href?: string): href is string {
  if (!href) return false
  return /^(https?:\/\/|mailto:|tel:|\/)/i.test(href.trim())
}

function ChatArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  )
}

export default function PriceDisplay({
  price,
  variant = 'badge',
  usdToVnd,
  contactHref,
  contactLabel,
  onContactClick,
}: PriceDisplayProps) {
  const { lang, currency, t } = useI18n()
  const display = getPriceDisplay(price, currency, lang, usdToVnd || SITE.usdToVnd)

  if (display.isContact) {
    const safeHref = isSafeHref(contactHref) ? contactHref : null
    const external = safeHref ? /^https?:\/\//i.test(safeHref) : false
    const actionLabel =
      contactLabel || (lang === 'vi' ? 'Liên hệ báo giá' : 'Contact for quote')

    if (variant === 'badge') {
      if (safeHref) {
        return (
          <a
            href={safeHref}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            onClick={e => {
              e.stopPropagation()
              onContactClick?.()
            }}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-ivory/95 px-3 py-1 text-xs font-bold text-teal-dark shadow-sm transition hover:bg-teal hover:text-white"
          >
            <span>{t('contactPrice')}</span>
            <ChatArrowIcon className="h-3.5 w-3.5 shrink-0" />
          </a>
        )
      }
      return (
        <span className="inline-flex items-center rounded-full bg-ivory/95 px-3 py-1 text-xs font-bold text-teal-dark shadow-sm">
          {t('contactPrice')}
        </span>
      )
    }

    if (variant === 'large') {
      if (safeHref) {
        return (
          <a
            href={safeHref}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            onClick={() => onContactClick?.()}
            className="inline-flex items-center gap-2 rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark sm:text-base"
          >
            <span>{actionLabel}</span>
            <ChatArrowIcon className="h-4 w-4 shrink-0" />
          </a>
        )
      }
      return (
        <span className="text-2xl font-bold text-teal-dark">
          {display.label}
        </span>
      )
    }

    if (safeHref) {
      return (
        <a
          href={safeHref}
          target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}
          onClick={e => {
            e.stopPropagation()
            onContactClick?.()
          }}
          className="inline-flex items-center gap-1 text-sm font-bold text-teal-dark underline decoration-teal/45 underline-offset-2 transition hover:text-teal hover:decoration-teal"
        >
          <span>{contactLabel || display.label}</span>
          <ChatArrowIcon className="h-3.5 w-3.5 shrink-0" />
        </a>
      )
    }

    return (
      <span className="text-sm font-bold text-teal-dark">
        {display.label}
      </span>
    )
  }

  if (variant === 'badge') {
    return (
      <div className="inline-flex flex-col items-end rounded-xl bg-amber px-3 py-1.5 text-right text-ink shadow-sm">
        <div className="flex items-center gap-1.5">
          {display.originalText && (
            <span className="text-[11px] font-medium line-through opacity-75">
              {display.originalText}
            </span>
          )}
          <span className="text-sm font-bold leading-none">
            {t('from')} {display.currentText}
            <span className="text-[11px] font-semibold">{display.unitText}</span>
          </span>
        </div>
        {display.discountPct > 0 && (
          <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-dark">
            -{display.discountPct}%
          </span>
        )}
      </div>
    )
  }

  if (variant === 'large') {
    return (
      <div className="flex flex-wrap items-baseline gap-2.5">
        <span className="text-3xl font-bold text-teal-dark">
          {t('from')} {display.currentText}
          <span className="text-base font-medium text-ink/70">{display.unitText}</span>
        </span>
        {display.originalText && (
          <>
            <span className="text-lg text-ink/45 line-through">{display.originalText}</span>
            <span className="rounded bg-amber px-2 py-0.5 text-xs font-bold text-ink">
              -{display.discountPct}%
            </span>
          </>
        )}
        {display.needsConfirmation && (
          <p className="w-full text-xs text-ink/60">{t('referencePriceNote')}</p>
        )}
      </div>
    )
  }

  return (
    <span className="inline-flex flex-wrap items-baseline gap-1.5 text-sm">
      {display.originalText && (
        <span className="text-xs text-ink/45 line-through">{display.originalText}</span>
      )}
      <span className="font-bold text-teal-dark">
        {t('from')} {display.currentText}
        <span className="font-medium text-ink/70">{display.unitText}</span>
      </span>
      {display.discountPct > 0 && (
        <span className="rounded bg-amber px-1.5 py-0.5 text-[10px] font-bold text-ink">
          -{display.discountPct}%
        </span>
      )}
    </span>
  )
}
