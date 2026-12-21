import { useEffect, useState } from 'react'
import { SITE } from '../config'
import { Review } from '../data/reviews'
import { categories, Category, categoryLabelsVi } from '../data/tours'
import { useI18n } from '../lib/i18n'

interface ReviewsProps {
  reviews: Review[]
  subscribersLabel?: string
}

function StarRow({ rating = 5 }: { rating?: number }) {
  const safe = Math.min(5, Math.max(1, Math.round(rating || 5)))
  return (
    <span className="inline-flex items-center gap-0.5 text-amber" aria-label={`${safe} / 5 stars`}>
      {[1, 2, 3, 4, 5].map(n => (
        <svg
          key={n}
          className={`h-4 w-4 ${n <= safe ? 'fill-amber text-amber' : 'fill-sand text-sand'}`}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 7.1-1.01L12 2z" />
        </svg>
      ))}
    </span>
  )
}

export default function Reviews({ reviews, subscribersLabel }: ReviewsProps) {
  const { t, lang } = useI18n()
  const [f, setF] = useState<'All' | Category>('All')
  const [showOrig, setShowOrig] = useState<Record<string, boolean>>({})
  const [lightbox, setLightbox] = useState<{ src: string; caption: string } | null>(null)
  const list = f === 'All' ? reviews : reviews.filter(r => r.category === f)
  const highlights = list.filter(r => r.isHighlight)
  const regular = list.filter(r => !r.isHighlight)
  const hasSample = list.some(r => r.isSample)
  const countLabel = subscribersLabel || SITE.subscribers

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  const renderCard = (r: Review, featured = false) => {
    const enText = (r.text || '').trim()
    const viText = (r.textVi || '').trim()
    const primaryText = lang === 'vi' ? viText || enText : enText || viText
    const altText = lang === 'vi' ? enText : viText
    const hasAlt = Boolean(altText && primaryText && altText !== primaryText)
    const showingAlt = Boolean(showOrig[r.id])
    const displayCaption = `${r.name}${r.country ? `, ${r.country}` : ''}`

    if (featured) {
      return (
        <figure
          key={r.id}
          className="overflow-hidden rounded-2xl border-2 border-amber/60 bg-white shadow-md md:flex"
        >
          {r.imageUrl && (
            <button
              type="button"
              onClick={() => setLightbox({ src: r.imageUrl!, caption: displayCaption })}
              className="group relative block shrink-0 overflow-hidden bg-sand/40 md:w-2/5"
            >
              <img
                src={r.imageUrl}
                alt={displayCaption}
                loading="lazy"
                className="h-64 w-full object-cover transition duration-500 group-hover:scale-105 md:h-full md:min-h-[260px]"
              />
              <span className="absolute bottom-2.5 right-2.5 rounded-full bg-ink/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                {lang === 'vi' ? 'Nhấn để phóng to' : 'Click to enlarge'}
              </span>
            </button>
          )}
          <div className="flex flex-1 flex-col justify-between p-5 md:p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-amber px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-ink">
                  {lang === 'vi' ? 'Nổi bật' : 'Highlight'}
                </span>
                {r.channel && (
                  <span className="rounded-md bg-teal/10 px-2.5 py-0.5 text-xs font-semibold text-teal-dark">
                    {r.channel}
                  </span>
                )}
                <StarRow rating={r.rating} />
              </div>
              {primaryText && (
                <blockquote className="mt-3 text-justify text-base leading-relaxed text-ink">
                  “{showingAlt ? altText : primaryText}”
                </blockquote>
              )}
            </div>
            <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sand pt-3 text-xs font-semibold text-teal-dark">
              <span>
                {r.name}, {r.country} - {lang === 'vi' ? categoryLabelsVi[r.category] : r.category}
              </span>
              {hasAlt && (
                <button
                  type="button"
                  onClick={() => setShowOrig(prev => ({ ...prev, [r.id]: !prev[r.id] }))}
                  className="font-medium text-ink/55 underline decoration-sand underline-offset-2 transition hover:text-teal-dark"
                >
                  {showingAlt
                    ? lang === 'vi' ? 'Xem bản tiếng Việt' : 'View English'
                    : lang === 'vi' ? 'Xem bản gốc / EN' : 'View Vietnamese'}
                </button>
              )}
            </figcaption>
          </div>
        </figure>
      )
    }

    return (
      <figure key={r.id} className="flex flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-sm transition hover:shadow-md">
        {r.imageUrl && (
          <button
            type="button"
            onClick={() => setLightbox({ src: r.imageUrl!, caption: displayCaption })}
            className="group relative block overflow-hidden border-b border-sand bg-ivory"
          >
            <img
              src={r.imageUrl}
              alt={displayCaption}
              loading="lazy"
              className="aspect-[16/10] w-full object-cover object-top transition duration-500 group-hover:scale-105"
            />
          </button>
        )}
        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StarRow rating={r.rating} />
              {r.channel && (
                <span className="rounded-md bg-ivory px-2 py-0.5 text-[11px] font-semibold text-ink/70 border border-sand">
                  {r.channel}
                </span>
              )}
            </div>
            <blockquote className="mt-2.5 text-justify text-sm leading-relaxed text-ink/90">
              “{showingAlt ? altText : primaryText}”
            </blockquote>
          </div>
          <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-teal-dark">
            <span>
              {r.name}, {r.country} - {lang === 'vi' ? categoryLabelsVi[r.category] : r.category}
            </span>
            {hasAlt && (
              <button
                type="button"
                onClick={() => setShowOrig(prev => ({ ...prev, [r.id]: !prev[r.id] }))}
                className="font-medium text-ink/55 underline decoration-sand underline-offset-2 transition hover:text-teal-dark"
              >
                {showingAlt
                  ? lang === 'vi' ? 'Xem bản tiếng Việt' : 'View English'
                  : lang === 'vi' ? 'Xem bản gốc / EN' : 'View Vietnamese'}
              </button>
            )}
          </figcaption>
        </div>
      </figure>
    )
  }

  return (
    <section id="reviews" className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Cảm nhận du khách' : 'Guest Testimonials'}
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">{t('readFeel')}</h2>
        <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75">{t('reviewsIntro')}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <label htmlFor="reviews-category-select" className="text-xs font-semibold uppercase tracking-wide text-teal-dark">
          {lang === 'vi' ? 'Danh mục:' : 'Category:'}
        </label>
        <div className="relative w-full max-w-xs">
          <select
            id="reviews-category-select"
            value={f}
            onChange={e => setF(e.target.value as 'All' | Category)}
            className="w-full appearance-none rounded-xl border border-teal/25 bg-white px-4 py-2.5 pr-10 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          >
            {(['All', ...categories] as const).map(c => {
              const label = c === 'All' ? t('all') : lang === 'vi' ? categoryLabelsVi[c] : c
              const count = c === 'All' ? reviews.length : reviews.filter(r => r.category === c).length
              return (
                <option key={c} value={c}>
                  {label} ({count})
                </option>
              )
            })}
          </select>
          <svg
            className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6H6z" />
          </svg>
        </div>
      </div>

      {list.length === 0 && <p className="mt-5 text-sm text-ink/70">{t('noReviews')}</p>}

      {highlights.length > 0 && (
        <div className="mt-5 space-y-4">
          {highlights.map(r => renderCard(r, true))}
        </div>
      )}

      {regular.length > 0 && (
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3 md:gap-5">
          {regular.map(r => renderCard(r, false))}
        </div>
      )}

      {hasSample && (
        <p className="mt-4 text-justify text-xs text-ink/60">{t('sampleNotice')}</p>
      )}

      <p className="mt-5 text-sm font-semibold text-teal-dark">
        {t('newsletterSub').replace('{count}', countLabel)}
      </p>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <div
            className="max-h-[92vh] max-w-4xl overflow-hidden rounded-2xl bg-ivory shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <img
              src={lightbox.src}
              alt={lightbox.caption}
              className="max-h-[80vh] w-full bg-ink object-contain"
            />
            <div className="flex items-center justify-between gap-4 px-5 py-3">
              <p className="text-sm font-semibold text-ink">{lightbox.caption}</p>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="rounded-full border border-sand px-4 py-1 text-xs font-semibold hover:border-teal"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

