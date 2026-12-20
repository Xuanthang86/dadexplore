import { useState } from 'react'
import { categories, Category, categoryLabelsVi, Tour, tours } from '../data/tours'
import TourModal from '../components/TourModal'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

interface ToursProps {
  filter: 'All' | Category
  setFilter: (c: 'All' | Category) => void
  onCustomizeTour: (tour: Tour) => void
}

export default function Tours({ filter, setFilter, onCustomizeTour }: ToursProps) {
  const { t, lang } = useI18n()
  const [active, setActive] = useState<Tour | null>(null)
  const list = filter === 'All' ? tours : tours.filter(x => x.category === filter)

  return (
    <section id="tours" className="mx-auto max-w-6xl px-4 py-16">
      <div className="max-w-2xl">
        <h2 className="text-3xl font-bold md:text-4xl">{t('tours')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/75">{t('toursSubtitle')}</p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label={t('tours')}>
        {(['All', ...categories] as const).map(c => {
          const label = c === 'All' ? t('all') : lang === 'vi' ? categoryLabelsVi[c] : c
          return (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={filter === c}
              onClick={() => setFilter(c)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                filter === c
                  ? 'border-teal bg-teal text-white'
                  : 'border-sand bg-white hover:border-teal'
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(x => {
          const name = lang === 'vi' ? x.nameVi : x.name
          const duration = lang === 'vi' ? x.durationVi : x.duration
          const catLabel = lang === 'vi' ? categoryLabelsVi[x.category] : x.category
          const isBaNa = x.id === 'bana-hills'

          return (
            <article
              key={x.id}
              id={`tour-${x.id}`}
              className="flex flex-col overflow-hidden rounded-xl border border-sand bg-white"
            >
              <div className={`flex h-32 items-end justify-between bg-gradient-to-br ${x.hue} p-4`}>
                <span className="rounded bg-ivory/90 px-2.5 py-1 text-xs font-medium text-ink">
                  {catLabel}
                </span>
                <span className="rounded-full bg-amber px-3 py-1 text-sm font-bold text-ink">
                  {x.price ?? t('quote')}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-xl font-bold text-ink">{name}</h3>
                <p className="mt-1 text-sm text-ink/70">
                  {t('duration')}: {duration}
                  {isBaNa ? (lang === 'vi' ? ' · Đã gồm vé' : ' · Ticket included') : ''}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-ink/85">
                  {x.stops.slice(0, 4).join(', ')}
                  {x.stops.length > 4 ? ` +${x.stops.length - 4}` : ''}
                </p>
                <div className="mt-auto flex gap-2 pt-5">
                  <button
                    type="button"
                    onClick={() => setActive(x)}
                    className="flex-1 rounded-full border border-teal py-2 text-sm font-semibold text-teal transition hover:bg-teal hover:text-white"
                  >
                    {t('viewItin')}
                  </button>
                  <a
                    href={wa(`Hi DAD Explore, I'd like to book: ${x.name}${x.price ? ` (${x.price})` : ''}.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 rounded-full bg-teal py-2 text-center text-sm font-semibold text-white transition hover:bg-teal-dark"
                  >
                    {t('bookWa')}
                  </a>
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {active && (
        <TourModal
          tour={active}
          onClose={() => setActive(null)}
          onCustomize={tour => {
            setActive(null)
            onCustomizeTour(tour)
          }}
        />
      )}
    </section>
  )
}
