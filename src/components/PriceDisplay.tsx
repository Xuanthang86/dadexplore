import { SITE } from '../config'
import { useI18n } from '../lib/i18n'
import { getPriceDisplay, ServicePrice } from '../lib/pricing'

interface PriceDisplayProps {
  price: ServicePrice
  variant?: 'badge' | 'inline' | 'large'
  usdToVnd?: number
}

export default function PriceDisplay({ price, variant = 'badge', usdToVnd }: PriceDisplayProps) {
  const { lang, currency, t } = useI18n()
  const display = getPriceDisplay(price, currency, lang, usdToVnd || SITE.usdToVnd)

  if (display.isContact) {
    if (variant === 'badge') {
      return (
        <span className="inline-flex items-center rounded-full bg-ivory/95 px-3 py-1 text-xs font-bold text-teal-dark shadow-sm">
          {t('contactPrice')}
        </span>
      )
    }
    return (
      <span className={variant === 'large' ? 'text-2xl font-bold text-teal-dark' : 'text-sm font-bold text-teal-dark'}>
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
