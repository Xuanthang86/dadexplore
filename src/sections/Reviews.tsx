import { useState } from 'react'
import { SITE } from '../config'
import { Review } from '../data/reviews'
import { categories, Category, categoryLabelsVi } from '../data/tours'
import { useI18n } from '../lib/i18n'

interface ReviewsProps {
  reviews: Review[]
  subscribersLabel?: string
}

export default function Reviews({ reviews, subscribersLabel }: ReviewsProps) {
  const { t, lang } = useI18n()
  const [f, setF] = useState<'All' | Category>('All')
  const [showOrig, setShowOrig] = useState<Record<string, boolean>>({})
  const list = f === 'All' ? reviews : reviews.filter(r => r.category === f)
  const hasSample = list.some(r => r.isSample)
  const countLabel = subscribersLabel || SITE.subscribers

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

      <div className="mt-5 grid gap-4 md:grid-cols-2 md:gap-5">
        {list.length === 0 && <p className="text-sm text-ink/70">{t('noReviews')}</p>}
        {list.map(r => {
          const enText = (r.text || '').trim()
          const viText = (r.textVi || '').trim()
          const primaryText = lang === 'vi' ? viText || enText : enText || viText
          const altText = lang === 'vi' ? enText : viText
          const hasAlt = Boolean(altText && primaryText && altText !== primaryText)
          const showingAlt = Boolean(showOrig[r.id])

          return (
            <figure key={r.id} className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
              <blockquote className="text-justify text-sm leading-relaxed text-ink/90">
                “{showingAlt ? altText : primaryText}”
              </blockquote>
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
            </figure>
          )
        })}
      </div>

      {hasSample && (
        <p className="mt-4 text-justify text-xs text-ink/60">{t('sampleNotice')}</p>
      )}

      <p className="mt-5 text-sm font-semibold text-teal-dark">
        {t('newsletterSub').replace('{count}', countLabel)}
      </p>
    </section>
  )
}
