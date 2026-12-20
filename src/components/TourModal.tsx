import { useEffect, useState } from 'react'
import { categoryLabelsVi, Tour } from '../data/tours'
import { useI18n } from '../lib/i18n'
import { shareUrl, wa } from '../lib/share'

interface TourModalProps {
  tour: Tour
  onClose: () => void
  onCustomize: (tour: Tour) => void
}

export default function TourModal({ tour, onClose, onCustomize }: TourModalProps) {
  const { t, lang } = useI18n()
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

  const name = lang === 'vi' ? tour.nameVi : tour.name
  const duration = lang === 'vi' ? tour.durationVi : tour.duration
  const summary = lang === 'vi' ? tour.summaryVi : tour.summary
  const pickup = lang === 'vi' ? tour.pickupVi : tour.pickup
  const priceNote = lang === 'vi' ? tour.priceNoteVi : tour.priceNote
  const included = lang === 'vi' ? tour.includedVi : tour.included
  const excluded = lang === 'vi' ? tour.excludedVi : tour.excluded
  const catLabel = lang === 'vi' ? categoryLabelsVi[tour.category] : tour.category

  const msg = `Hi DAD Explore, I'd like to book: ${tour.name}${tour.price ? ` (${tour.price})` : ''}.`

  const handleCopyLink = async () => {
    const clean = shareUrl(`/#tour-${tour.id}`)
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
        className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-ivory p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded bg-sand px-2.5 py-1 text-xs font-semibold text-ink">
              {catLabel}
            </span>
            <h3 id={`tour-modal-${tour.id}`} className="mt-2 text-2xl font-bold text-teal-dark">
              {name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-sand bg-white px-3 py-1 text-xl leading-none hover:border-teal"
            aria-label={t('close')}
          >
            ×
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-sand bg-white p-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink/60">{t('duration')}</p>
            <p className="text-sm font-semibold text-ink">{duration}</p>
          </div>
          <div className="ml-auto text-right">
            <span className="inline-block rounded-full bg-amber px-3.5 py-1 text-sm font-bold text-ink">
              {tour.price ?? t('quote')}
            </span>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-ink/90">{summary}</p>

        <div className="mt-6">
          <h4 className="font-serif text-lg font-bold text-ink">{t('stops')}</h4>
          <ol className="mt-3 space-y-2 border-l-2 border-teal/40 pl-4">
            {tour.stops.map((s, idx) => (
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
                  <span className="text-teal font-bold">✓</span>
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
                  <span className="text-ink/50 font-bold">–</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-5 space-y-3 rounded-xl border border-sand bg-sand/50 p-4 text-xs leading-relaxed text-ink/85">
          <div>
            <p className="font-bold text-ink">{t('pickup')}</p>
            <p className="mt-0.5">{pickup}</p>
          </div>
          <div>
            <p className="font-bold text-ink">{t('priceNoteLabel')}</p>
            <p className="mt-0.5">{priceNote}</p>
          </div>
        </div>

        <div className="mt-auto space-y-2.5 pt-6">
          <a
            href={wa(msg)}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-full bg-teal py-3 text-center text-sm font-semibold text-white transition hover:bg-teal-dark"
          >
            {t('bookWa')}
          </a>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onCustomize(tour)}
              className="rounded-full border border-teal bg-white py-2.5 text-xs font-semibold text-teal transition hover:bg-teal hover:text-white"
            >
              {t('customizeThisTour')}
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="rounded-full border border-sand bg-white py-2.5 text-xs font-semibold text-ink transition hover:border-teal"
            >
              {copied ? t('linkCopied') : t('copyLink')}
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}
