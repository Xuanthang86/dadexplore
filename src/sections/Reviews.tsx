import { useState } from 'react'
import { reviews } from '../data/reviews'
import { categories, Category } from '../data/tours'
import { SITE } from '../config'
import { useI18n } from '../lib/i18n'
export default function Reviews() {
  const { t } = useI18n()
  const [f, setF] = useState<'All' | Category>('All')
  const list = f === 'All' ? reviews : reviews.filter(r => r.category === f)
  return (
    <section id="reviews" className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-3xl font-bold md:text-4xl">{t('readFeel')}</h2>
      <div className="mt-6 flex flex-wrap gap-2">
        {(['All', ...categories] as const).map(c => <button key={c} onClick={() => setF(c)} aria-pressed={f === c} className={`rounded-full border px-3 py-1 text-sm ${f === c ? 'border-teal bg-teal text-white' : 'border-sand bg-white'}`}>{c === 'All' ? t('all') : c}</button>)}
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {list.length === 0 && <p className="text-ink/70">No reviews for this group yet. Send us a message and be the first.</p>}
        {list.map(r => (
          <figure key={r.name} className="rounded-xl border border-sand bg-white p-5">
            <blockquote className="leading-relaxed">{r.text}</blockquote>
            <figcaption className="mt-3 text-sm text-ink/70">{r.name}, {r.country} · {r.category}</figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-8 text-sm font-medium text-teal-dark">Join {SITE.subscribers} subscribers who get our Central Vietnam travel notes.</p>
    </section>
  )
}
