import { useState } from 'react'
import PriceDisplay from '../components/PriceDisplay'
import TourModal from '../components/TourModal'
import { categories, Category, categoryLabelsVi, Tour } from '../data/tours'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

interface ToursProps {
  tours: Tour[]
  filter: 'All' | Category
  setFilter: (c: 'All' | Category) => void
  onOpenDetail: (slug: string) => void
  onCustomizeTour: (tour: Tour) => void
}

export default function Tours({ tours, filter, setFilter, onOpenDetail, onCustomizeTour }: ToursProps) {
  const { t, lang } = useI18n()
  const [active, setActive] = useState<Tour | null>(null)
  const list = filter === 'All' ? tours : tours.filter(x => x.category === filter)

  return (
    <section id="tours" className="mx-auto max-w-6xl px-4 py-16 md:py-20">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Lịch trình nổi bật' : 'Combo Tours & Private Routes'}
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">{t('tours')}</h2>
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
              className="group flex flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-sm transition hover:shadow-md"
            >
              <a
                href={`/tours/${x.slug}`}
                onClick={e => {
                  e.preventDefault()
                  onOpenDetail(x.slug)
                }}
                className="relative block aspect-[4/3] overflow-hidden bg-sand"
              >
                <img
                  src={x.image}
                  alt={lang === 'vi' ? x.imageAltVi : x.imageAlt}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-ink/65 via-ink/20 to-transparent p-3.5">
                  <span className="rounded bg-ivory/95 px-2.5 py-1 text-xs font-semibold text-ink">
                    {catLabel}
                  </span>
                  <PriceDisplay price={x.pricing} variant="badge" />
                </div>
              </a>

              <div className="flex flex-1 flex-col p-5">
                <a
                  href={`/tours/${x.slug}`}
                  onClick={e => {
                    e.preventDefault()
                    onOpenDetail(x.slug)
                  }}
                  className="text-xl font-bold text-ink transition hover:text-teal-dark"
                >
                  {name}
                </a>
                <p className="mt-1 text-xs font-medium text-ink/65">
                  {t('duration')}: {duration}
                  {isBaNa ? (lang === 'vi' ? ' · Đã gồm vé cáp treo' : ' · Ticket included') : ''}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-ink/85">
                  {x.stops.slice(0, 4).join(', ')}
                  {x.stops.length > 4 ? ` +${x.stops.length - 4}` : ''}
                </p>
                <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
                  <a
                    href={`/tours/${x.slug}`}
                    onClick={e => {
                      e.preventDefault()
                      onOpenDetail(x.slug)
                    }}
                    className="rounded-full bg-teal px-3 py-2 text-center text-xs font-semibold leading-snug text-white transition hover:bg-teal-dark"
                  >
                    {t('fullDetails')}
                  </a>
                  <button
                    type="button"
                    onClick={() => setActive(x)}
                    className="rounded-full border border-teal px-3 py-2 text-center text-xs font-semibold leading-snug text-teal transition hover:bg-teal hover:text-white"
                  >
                    {t('viewItin')}
                  </button>
                </div>
                <a
                  href={wa(`Hi DAD Explore, I'd like to inquire about: ${x.name}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block text-center text-xs font-medium text-teal-dark underline-offset-2 hover:underline"
                >
                  {t('bookWa')} →
                </a>
              </div>
            </article>
          )
        })}
      </div>

      {active && (
        <TourModal
          tour={active}
          onClose={() => setActive(null)}
          onFullDetail={slug => {
            setActive(null)
            onOpenDetail(slug)
          }}
          onCustomize={tour => {
            setActive(null)
            onCustomizeTour(tour)
          }}
        />
      )}
    </section>
  )
}
