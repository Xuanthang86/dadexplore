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
  const list = f === 'All' ? reviews : reviews.filter(r => r.category === f)
  const hasSample = list.some(r => r.isSample)
  const countLabel = subscribersLabel || SITE.subscribers

  return (
    <section id="reviews" className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Cảm nhận du khách' : 'Guest Testimonials'}
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">{t('readFeel')}</h2>
        <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75">{t('reviewsIntro')}</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {(['All', ...categories] as const).map(c => (
          <button
            key={c}
            type="button"
            onClick={() => setF(c)}
            aria-pressed={f === c}
            className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
              f === c ? 'border-teal bg-teal text-white' : 'border-sand bg-white hover:border-teal'
            }`}
          >
            {c === 'All' ? t('all') : lang === 'vi' ? categoryLabelsVi[c] : c}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 md:gap-5">
        {list.length === 0 && <p className="text-sm text-ink/70">{t('noReviews')}</p>}
        {list.map(r => (
          <figure key={r.id} className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
            <blockquote className="text-justify text-sm leading-relaxed text-ink/90">
              “{lang === 'vi' ? r.textVi : r.text}”
            </blockquote>
            <figcaption className="mt-3 text-xs font-semibold text-teal-dark">
              {r.name}, {r.country} · {lang === 'vi' ? categoryLabelsVi[r.category] : r.category}
            </figcaption>
          </figure>
        ))}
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
