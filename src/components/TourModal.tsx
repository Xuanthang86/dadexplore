import { useEffect, useState } from 'react'
import { SITE } from '../config'
import { categoryLabelsVi, getLocalizedStops, Tour } from '../data/tours'
import { useI18n } from '../lib/i18n'
import { getPriceDisplay } from '../lib/pricing'
import { shareUrl, wa } from '../lib/share'
import PriceDisplay from './PriceDisplay'

interface TourModalProps {
  tour: Tour
  onClose: () => void
  onFullDetail: (slug: string) => void
  onCustomize: (tour: Tour) => void
  usdToVnd?: number
  whatsappNumber?: string
}

export default function TourModal({
  tour,
  onClose,
  onFullDetail,
  onCustomize,
  usdToVnd,
  whatsappNumber,
}: TourModalProps) {
  const { t, lang, currency } = useI18n()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  const activeRate = usdToVnd || SITE.usdToVnd
  const name = lang === 'vi' ? tour.nameVi : tour.name
  const duration = lang === 'vi' ? tour.durationVi : tour.duration
  const summary = lang === 'vi' ? tour.summaryVi : tour.summary
  const pickup = lang === 'vi' ? tour.pickupVi : tour.pickup
  const priceNote = lang === 'vi' ? tour.pricing.noteVi : tour.pricing.noteEn
  const included = lang === 'vi' ? tour.includedVi : tour.included
  const excluded = lang === 'vi' ? tour.excludedVi : tour.excluded
  const stops = getLocalizedStops(tour, lang)
  const catLabel = lang === 'vi' ? categoryLabelsVi[tour.category] : tour.category
  const priceDisplay = getPriceDisplay(tour.pricing, currency, lang, activeRate)

  const msg =
    lang === 'vi'
      ? `Xin chào DAD Explore, tôi muốn đặt tour: ${name}${priceDisplay.isContact ? ' (vui lòng báo giá)' : ` (${priceDisplay.label})`}.`
      : `Hi DAD Explore, I'd like to book: ${name}${priceDisplay.isContact ? ' (please quote)' : ` (${priceDisplay.label})`}.`

  const handleCopyLink = async () => {
    const clean = shareUrl(`/tours/${tour.slug}`)
    try {
      await navigator.clipboard.writeText(clean)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`tour-modal-${tour.id}`}
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-ivory shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-sand">
          <img
            src={tour.image}
            alt={lang === 'vi' ? tour.imageAltVi : tour.imageAlt}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full bg-ivory/95 px-3 py-1 text-xl leading-none text-ink shadow hover:bg-white"
            aria-label={t('close')}
          >
            ×
          </button>
          <span className="absolute bottom-3 left-4 rounded bg-ivory/95 px-2.5 py-1 text-xs font-semibold text-ink">
            {catLabel}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-6">
          <h3 id={`tour-modal-${tour.id}`} className="text-2xl font-bold text-teal-dark">
            {name}
          </h3>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand bg-white p-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink/60">{t('duration')}</p>
              <p className="text-sm font-semibold text-ink">{duration}</p>
            </div>
            <PriceDisplay
              price={tour.pricing}
              variant="inline"
              usdToVnd={activeRate}
              contactHref={wa(msg, whatsappNumber)}
            />
          </div>

          <p className="mt-4 text-justify text-sm leading-relaxed text-ink/90">{summary}</p>

          <div className="mt-6">
            <h4 className="font-serif text-lg font-bold text-ink">{t('stops')}</h4>
            <ol className="mt-3 space-y-2 border-l-2 border-teal/40 pl-4">
              {stops.map((s, idx) => (
                <li key={s} className="text-sm text-ink/90">
                  <span className="mr-2 font-semibold text-teal-dark">{idx + 1}.</span>
                  {s}
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-sand bg-white p-4">
              <h4 className="text-sm font-bold text-teal-dark">{t('included')}</h4>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink/85">
                {included.map(item => (
                  <li key={item} className="flex gap-2">
                    <span className="font-bold text-teal">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-sand bg-white p-4">
              <h4 className="text-sm font-bold text-ink">{t('excluded')}</h4>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink/85">
                {excluded.map(item => (
                  <li key={item} className="flex gap-2">
                    <span className="font-bold text-ink/50">-</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-5 space-y-2 rounded-xl border border-sand bg-sand/50 p-4 text-xs leading-relaxed text-ink/85">
            <div>
              <p className="font-bold text-ink">{t('pickup')}</p>
              <p className="mt-0.5 text-justify">{pickup}</p>
            </div>
            {priceNote && (
              <div>
                <p className="font-bold text-ink">{t('priceNoteLabel')}</p>
                <p className="mt-0.5 text-justify">{priceNote}</p>
              </div>
            )}
          </div>

          <div className="mt-auto space-y-2 pt-5 sm:space-y-2.5 sm:pt-6">
            <button
              type="button"
              onClick={() => onFullDetail(tour.slug)}
              className="block w-full rounded-full bg-teal px-4 py-2 text-center text-xs font-semibold leading-snug text-white transition hover:bg-teal-dark sm:px-5 sm:py-3 sm:text-sm"
            >
              {t('fullDetails')}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onCustomize(tour)}
                className="rounded-full bg-amber px-3 py-2 text-center text-xs font-bold leading-snug text-ink transition hover:brightness-95 sm:px-4 sm:py-2.5"
              >
                {t('customizeThisTour')}
              </button>
              <a
                href={wa(msg, whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-teal bg-white px-3 py-2 text-center text-xs font-semibold leading-snug text-teal transition hover:bg-teal hover:text-white sm:px-4 sm:py-2.5"
              >
                {t('bookWa')}
              </a>
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full px-4 py-1.5 text-center text-xs font-medium text-ink/70 hover:text-teal"
            >
              {copied ? t('linkCopied') : t('copyLink')}
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}
