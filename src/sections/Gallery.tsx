import { useEffect, useState } from 'react'
import { GalleryItem, galleryItems } from '../data/destinations'
import { useI18n } from '../lib/i18n'

const REGIONS = ['All', 'Da Nang', 'Ba Na Hills', 'Hoi An', 'Hue', 'Fleet'] as const

const REGION_LABELS_VI: Record<(typeof REGIONS)[number], string> = {
  All: 'Tất cả',
  'Da Nang': 'Đà Nẵng',
  'Ba Na Hills': 'Bà Nà Hills',
  'Hoi An': 'Hội An',
  Hue: 'Huế',
  Fleet: 'Đội xe',
}

export default function Gallery() {
  const { lang, t } = useI18n()
  const [region, setRegion] = useState<(typeof REGIONS)[number]>('All')
  const [active, setActive] = useState<GalleryItem | null>(null)

  const items = region === 'All' ? galleryItems : galleryItems.filter(i => i.region === region)

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  return (
    <section id="gallery" className="bg-sand/50 py-8 md:py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
              {lang === 'vi' ? 'Góc nhìn miền Trung' : 'Central Vietnam Highlights'}
            </p>
            <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">{t('gallery')}</h2>
          </div>

          <div className="flex w-full items-center gap-2.5 sm:w-auto">
            <label htmlFor="gallery-region-select" className="shrink-0 text-xs font-semibold uppercase tracking-wide text-teal-dark">
              {lang === 'vi' ? 'Khu vực:' : 'Region:'}
            </label>
            <div className="relative flex-1 sm:w-52">
              <select
                id="gallery-region-select"
                value={region}
                onChange={e => setRegion(e.target.value as (typeof REGIONS)[number])}
                className="w-full appearance-none rounded-xl border border-teal/25 bg-white px-4 py-2 pr-9 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              >
                {REGIONS.map(r => (
                  <option key={r} value={r}>
                    {lang === 'vi' ? REGION_LABELS_VI[r] : r === 'All' ? t('all') : r}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none absolute right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6H6z" />
              </svg>
            </div>
          </div>
        </div>

        {items.length > 0 && (
          <div className="relative mt-5 overflow-hidden py-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-sand/70 to-transparent" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-sand/70 to-transparent" aria-hidden="true" />
            <div
              className={
                items.length >= 2
                  ? 'animate-marquee gap-4'
                  : 'flex gap-4'
              }
              style={items.length >= 2 ? { animationDuration: `${Math.max(28, items.length * 4.5)}s` } : undefined}
            >
              {(items.length >= 2 ? [...items, ...items] : items).map((item, idx) => (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  onClick={() => setActive(item)}
                  aria-hidden={items.length >= 2 && idx >= items.length ? true : undefined}
                  tabIndex={items.length >= 2 && idx >= items.length ? -1 : undefined}
                  className="group relative w-64 shrink-0 overflow-hidden rounded-xl border border-sand bg-white text-left shadow-sm transition hover:border-teal hover:shadow-md sm:w-72 md:w-80"
                >
                  <img
                    src={item.src}
                    alt={lang === 'vi' ? item.altVi : item.altEn}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/35 to-transparent p-3 text-xs font-medium text-ivory">
                    {lang === 'vi' ? item.captionVi : item.captionEn}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {active && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-4"
            onClick={() => setActive(null)}
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'vi' ? active.captionVi : active.captionEn}
          >
            <div className="max-w-3xl overflow-hidden rounded-2xl bg-ivory shadow-2xl" onClick={e => e.stopPropagation()}>
              <img
                src={active.src}
                alt={lang === 'vi' ? active.altVi : active.altEn}
                className="max-h-[75vh] w-full object-contain bg-ink"
              />
              <div className="flex items-center justify-between gap-4 px-5 py-3">
                <p className="text-sm font-semibold text-ink">
                  {lang === 'vi' ? active.captionVi : active.captionEn}
                </p>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="rounded-full border border-sand px-3 py-1 text-xs font-semibold hover:border-teal"
                >
                  {t('close')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
