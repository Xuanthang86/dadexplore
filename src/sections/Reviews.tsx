import { useState } from 'react'
import { reviews } from '../data/reviews'
import { categories, Category, categoryLabelsVi } from '../data/tours'
import { SITE } from '../config'
import { useI18n } from '../lib/i18n'

export default function Reviews() {
  const { t, lang } = useI18n()
  const [f, setF] = useState<'All' | Category>('All')
  const list = f === 'All' ? reviews : reviews.filter(r => r.category === f)
  const hasSample = list.some(r => r.isSample)

  return (
    <section id="reviews" className="mx-auto max-w-6xl px-4 py-16">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-bold md:text-4xl">{t('readFeel')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/75">{t('reviewsIntro')}</p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(['All', ...categories] as const).map(c => (
          <button
            key={c}
            type="button"
            onClick={() => setF(c)}
            aria-pressed={f === c}
            className={`rounded-full border px-3.5 py-1 text-sm transition ${
              f === c
                ? 'border-teal bg-teal text-white'
                : 'border-sand bg-white hover:border-teal'
            }`}
          >
            {c === 'All' ? t('all') : lang === 'vi' ? categoryLabelsVi[c] : c}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {list.length === 0 && (
          <p className="text-sm text-ink/70">{t('noReviews')}</p>
        )}
        {list.map(r => (
          <figure key={r.id} className="rounded-xl border border-sand bg-white p-5">
            <blockquote className="text-sm leading-relaxed text-ink/90">
              “{lang === 'vi' ? r.textVi : r.text}”
            </blockquote>
            <figcaption className="mt-3 text-xs font-medium text-ink/70">
              {r.name}, {r.country} · {lang === 'vi' ? categoryLabelsVi[r.category] : r.category}
            </figcaption>
          </figure>
        ))}
      </div>

      {hasSample && (
        <p className="mt-4 text-xs text-ink/60">{t('sampleNotice')}</p>
      )}

      <p className="mt-8 text-sm font-semibold text-teal-dark">
        {t('newsletterSub').replace('{count}', SITE.subscribers)}
      </p>
    </section>
  )
}
