import { useEffect, useMemo, useState } from 'react'
import PriceDisplay from '../components/PriceDisplay'
import TourModal from '../components/TourModal'
import { categories, Category, categoryLabelsVi, getLocalizedStops, Tour } from '../data/tours'
import { useI18n } from '../lib/i18n'
import { DropdownIcon } from '../components/DropdownIcon'
import { wa } from '../lib/share'

const FAVORITES_KEY = 'dad_explore_favorite_tours'
const ROTATE_INTERVAL_MS = 20_000

const WHATSAPP_LIST = [
  { display: '+84 905 770 120', digits: '84905770120' },
  { display: '+84 905 875 052', digits: '84905875052' },
  { display: '+84 898 669 468', digits: '84898669468' },
]

function getResponsiveTourLimit(): number {
  if (typeof window === 'undefined') return 6
  if (window.matchMedia('(min-width: 1024px)').matches) return 6
  if (window.matchMedia('(min-width: 640px)').matches) return 4
  return 3
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function rotateWithFreshItem(allIds: string[], prevVisibleIds: string[], limit: number): string[] {
  if (allIds.length <= limit) return allIds
  const prevSet = new Set(prevVisibleIds)
  const hidden = allIds.filter(id => !prevSet.has(id))
  const shown = allIds.filter(id => prevSet.has(id))
  // Guarantee at least one previously hidden tour rotates into view each tick
  const pickedHidden = shuffleArray(hidden).slice(0, Math.min(hidden.length, Math.max(1, Math.min(limit, hidden.length))))
  const remainingCount = Math.max(0, limit - pickedHidden.length)
  const pickedShown = shuffleArray(shown).slice(0, remainingCount)
  return shuffleArray([...pickedHidden, ...pickedShown])
}

interface ToursProps {
  tours: Tour[]
  filter: 'All' | Category
  setFilter: (c: 'All' | Category) => void
  onOpenDetail: (slug: string) => void
  onCustomizeTour: (tour: Tour) => void
  onViewAll?: () => void
  usdToVnd?: number
  whatsappNumber?: string
}

export default function Tours({
  tours,
  filter,
  setFilter,
  onOpenDetail,
  onCustomizeTour,
  onViewAll,
  usdToVnd,
  whatsappNumber,
}: ToursProps) {
  const { t, lang } = useI18n()
  const [active, setActive] = useState<Tour | null>(null)
  const [search, setSearch] = useState('')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [maxVisible, setMaxVisible] = useState<number>(() => getResponsiveTourLimit())
  const [visibleIds, setVisibleIds] = useState<string[]>([])
  const [showAllInline, setShowAllInline] = useState(false)
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_KEY)
      return raw ? (JSON.parse(raw) as string[]) : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites))
    } catch {
      // ignore storage errors
    }
  }, [favorites])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const lg = window.matchMedia('(min-width: 1024px)')
    const sm = window.matchMedia('(min-width: 640px)')
    const update = () => setMaxVisible(getResponsiveTourLimit())
    update()
    lg.addEventListener('change', update)
    sm.addEventListener('change', update)
    return () => {
      lg.removeEventListener('change', update)
      sm.removeEventListener('change', update)
    }
  }, [])

  const toggleFavorite = (id: string) => {
    setFavorites(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))
  }

  const list = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tours.filter(x => {
      if (filter !== 'All' && x.category !== filter) return false
      if (onlyFavorites && !favorites.includes(x.id)) return false
      if (!q) return true
      const locStops = getLocalizedStops(x, lang)
      return (
        x.name.toLowerCase().includes(q) ||
        x.nameVi.toLowerCase().includes(q) ||
        x.summary.toLowerCase().includes(q) ||
        x.summaryVi.toLowerCase().includes(q) ||
        locStops.some(s => s.toLowerCase().includes(q)) ||
        x.stops.some(s => s.toLowerCase().includes(q))
      )
    })
  }, [tours, filter, search, onlyFavorites, favorites, lang])

  const shouldCap = !search.trim() && !onlyFavorites && !showAllInline && list.length > maxVisible

  // Reset initial visible subset when filtered list or breakpoint changes
  useEffect(() => {
    if (!shouldCap) {
      setVisibleIds(list.map(item => item.id))
      return
    }
    setVisibleIds(shuffleArray(list.map(item => item.id)).slice(0, maxVisible))
  }, [list, maxVisible, shouldCap])

  // Randomly rotate tours every 20 seconds when capped and no modal is open
  useEffect(() => {
    if (!shouldCap || active) return
    const allIds = list.map(item => item.id)
    const timer = window.setInterval(() => {
      setVisibleIds(prev => rotateWithFreshItem(allIds, prev, maxVisible))
    }, ROTATE_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [shouldCap, active, list, maxVisible])

  const displayedTours = useMemo(() => {
    if (!shouldCap) return list
    const map = new Map(list.map(item => [item.id, item]))
    const picked = visibleIds.map(id => map.get(id)).filter((item): item is Tour => Boolean(item))
    if (picked.length === Math.min(maxVisible, list.length)) return picked
    return list.slice(0, maxVisible)
  }, [shouldCap, list, visibleIds, maxVisible])

  const waHref = (tour: Tour) => {
    const msg =
      lang === 'vi'
        ? `Xin chào DAD Explore, tôi muốn hỏi thông tin về: ${tour.nameVi}.`
        : `Hi DAD Explore, I'd like to inquire about: ${tour.name}.`
    return whatsappNumber ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}` : wa(msg)
  }

  const multiDayMsg =
    lang === 'vi'
      ? 'Xin chào DAD Explore, tôi muốn tư vấn lịch trình tour nhiều ngày khám phá miền Trung Việt Nam.'
      : 'Hi DAD Explore, I would like advice on a custom multi-day Central Vietnam itinerary.'

  return (
    <section id="tours" className="mx-auto w-full max-w-[1440px] overflow-x-clip px-4 py-8 sm:px-6 md:py-12 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
            {lang === 'vi' ? 'Lịch trình nổi bật' : 'Combo Tours & Private Routes'}
          </p>
          <h2 className="mt-2 text-2xl font-bold text-ink md:text-4xl">{t('tours')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/75 md:text-[15px]">{t('toursSubtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('searchToursPlaceholder')}
            aria-label={t('searchToursPlaceholder')}
            className="w-full rounded-full border border-sand bg-white px-4 py-2 text-sm text-ink focus:border-teal focus:outline-none sm:w-56"
          />
          <button
            type="button"
            onClick={() => setOnlyFavorites(v => !v)}
            className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
              onlyFavorites ? 'border-amber bg-amber text-ink' : 'border-sand bg-white text-ink/80 hover:border-teal'
            }`}
          >
            {onlyFavorites ? '♥ ' : '♡ '}
            {t('savedLabel')} ({favorites.length})
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="tours-category-select" className="text-xs font-semibold uppercase tracking-wide text-teal-dark">
            {lang === 'vi' ? 'Danh mục tour:' : 'Category:'}
          </label>
          <div className="relative w-full max-w-xs sm:w-64">
            <select
              id="tours-category-select"
              value={filter}
              onChange={e => {
                setShowAllInline(false)
                setFilter(e.target.value as 'All' | Category)
              }}
              className="w-full appearance-none rounded-xl border border-teal/25 bg-white px-4 py-2.5 pr-10 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              {(['All', ...categories] as const).map(c => {
                const label = c === 'All' ? t('all') : lang === 'vi' ? categoryLabelsVi[c] : c
                const count = c === 'All' ? tours.length : tours.filter(item => item.category === c).length
                return (
                  <option key={c} value={c}>
                    {label} ({count})
                  </option>
                )
              })}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
          </div>
        </div>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-teal/30 bg-white px-4 py-2 text-xs font-bold text-teal-dark shadow-sm transition hover:border-teal hover:bg-teal hover:text-white"
          >
            <span>{lang === 'vi' ? `Xem tất cả (${tours.length})` : `View all (${tours.length})`}</span>
            <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M12 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>

      {displayedTours.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-sand bg-white p-8 text-center text-sm text-ink/70">
          {lang === 'vi'
            ? 'Không tìm thấy tour phù hợp. Thử xóa bộ lọc hoặc tìm kiếm khác.'
            : 'No tours match your filter. Try clearing the search or category filter.'}
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
            {displayedTours.map(x => {
              const name = lang === 'vi' ? x.nameVi : x.name
              const duration = lang === 'vi' ? x.durationVi : x.duration
              const catLabel = lang === 'vi' ? categoryLabelsVi[x.category] : x.category
              const locStops = getLocalizedStops(x, lang)
              const isBaNa = x.id === 'bana-hills'
              const isSaved = favorites.includes(x.id)

              return (
                <article
                  key={x.id}
                  id={`tour-${x.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="relative block aspect-[4/3] overflow-hidden bg-sand">
                    <a
                      href={`/tours/${x.slug}`}
                      onClick={e => {
                        e.preventDefault()
                        onOpenDetail(x.slug)
                      }}
                      className="block h-full w-full"
                    >
                      <img
                        src={x.image}
                        alt={lang === 'vi' ? x.imageAltVi : x.imageAlt}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </a>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(x.id)}
                      aria-label={isSaved ? (lang === 'vi' ? 'Bỏ yêu thích' : 'Remove from saved') : (lang === 'vi' ? 'Lưu yêu thích' : 'Save tour')}
                      className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full shadow-sm transition ${
                        isSaved ? 'bg-amber text-ink' : 'bg-ivory/90 text-ink/75 hover:bg-white'
                      }`}
                    >
                      {isSaved ? '♥' : '♡'}
                    </button>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-ink/65 via-ink/20 to-transparent p-3.5">
                      <span className="rounded bg-ivory/95 px-2.5 py-1 text-xs font-semibold text-ink">
                        {catLabel}
                      </span>
                      <PriceDisplay price={x.pricing} variant="badge" usdToVnd={usdToVnd} />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <a
                      href={`/tours/${x.slug}`}
                      onClick={e => {
                        e.preventDefault()
                        onOpenDetail(x.slug)
                      }}
                      className="text-lg font-bold text-ink transition hover:text-teal-dark sm:text-xl"
                    >
                      {name}
                    </a>
                    <p className="mt-1 text-xs font-medium text-ink/65">
                      {t('duration')}: {duration}
                      {isBaNa ? (lang === 'vi' ? ' - Đã gồm vé cáp treo' : ' - Ticket included') : ''}
                    </p>
                    <p className="mt-2.5 text-justify text-sm leading-relaxed text-ink/85">
                      {locStops.slice(0, 4).join(', ')}
                      {locStops.length > 4 ? ` +${locStops.length - 4}` : ''}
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
                      href={waHref(x)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-emerald-600/30 bg-emerald-50/75 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:border-emerald-600 hover:bg-emerald-600 hover:text-white"
                    >
                      <span>{t('bookWa')}</span>
                      <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12h14" />
                        <path d="M12 5l7 7-7 7" />
                      </svg>
                    </a>
                  </div>
                </article>
              )
            })}
          </div>

          {(list.length > maxVisible || onViewAll) && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {onViewAll ? (
                <button
                  type="button"
                  onClick={onViewAll}
                  className="inline-flex items-center gap-2 rounded-full border border-teal bg-white px-5 py-2 text-xs font-bold text-teal-dark shadow-sm transition hover:bg-teal hover:text-white sm:px-6 sm:py-2.5 sm:text-sm"
                >
                  <span>
                    {lang === 'vi'
                      ? `Xem tất cả ${tours.length} tour`
                      : `View all ${tours.length} tours`}
                  </span>
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                    <path d="M12 5l7 7-7 7" />
                  </svg>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAllInline(v => !v)}
                  className="inline-flex items-center gap-2 rounded-full border border-teal bg-white px-5 py-2 text-xs font-bold text-teal-dark shadow-sm transition hover:bg-teal hover:text-white sm:px-6 sm:py-2.5 sm:text-sm"
                >
                  <span>
                    {showAllInline
                      ? lang === 'vi'
                        ? 'Thu gọn'
                        : 'Show less'
                      : lang === 'vi'
                        ? `Xem tất cả ${list.length} tour`
                        : `View all ${list.length} tours`}
                  </span>
                </button>
              )}
            </div>
          )}
        </>
      )}

      <div className="mt-7 flex flex-col gap-4 rounded-2xl border border-teal/25 bg-gradient-to-r from-white via-white to-ivory p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-6">
        <div className="min-w-0 flex-1">
          <p className="text-pretty text-[13px] font-semibold leading-relaxed text-ink sm:text-[15px]">
            {lang === 'vi'
              ? 'Đối với các tour nhiều ngày khám phá miền Trung Việt Nam, hãy nhắn tin cho chúng tôi qua WhatsApp để được tư vấn lịch trình tùy chỉnh và giá tốt nhất.'
              : 'For multi-day tours exploring Central Vietnam, message us on WhatsApp for a custom itinerary and the best price.'}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-teal-dark">
            <span className="font-semibold text-ink/70">WhatsApp:</span>
            {WHATSAPP_LIST.map((num, idx) => (
              <span key={num.digits} className="inline-flex items-center gap-2">
                {idx > 0 && <span className="text-teal/35">·</span>}
                <a
                  href={`https://wa.me/${num.digits}?text=${encodeURIComponent(multiDayMsg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whitespace-nowrap hover:text-teal hover:underline"
                >
                  {num.display}
                </a>
              </span>
            ))}
          </p>
        </div>
        <a
          href={
            whatsappNumber
              ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(multiDayMsg)}`
              : wa(multiDayMsg)
          }
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-amber px-5 py-2.5 text-xs font-bold text-ink shadow-sm transition hover:brightness-95 sm:w-auto sm:text-sm"
        >
          <span>{t('chat')}</span>
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="M12 5l7 7-7 7" />
          </svg>
        </a>
      </div>

      {active && (
        <TourModal
          tour={active}
          usdToVnd={usdToVnd}
          whatsappNumber={whatsappNumber}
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
