import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DestinationRegion, destinations as defaultDestinations } from '../data/destinations'
import { useI18n } from '../lib/i18n'
import { useViewportActive } from '../lib/useViewportActive'

interface CentralRegionsProps {
  onOpenTourSlug: (slug: string) => void
  destinations?: DestinationRegion[]
}

const VISIBLE_COUNT = 4
const ROTATE_INTERVAL_MS = 25000

function pickNextFour(all: DestinationRegion[], prevIds: string[]): DestinationRegion[] {
  if (all.length <= VISIBLE_COUNT) return all
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
  }

  const prevSet = new Set(prevIds)
  const unseen = shuffle(all.filter(item => !prevSet.has(item.id)))
  const seen = shuffle(all.filter(item => prevSet.has(item.id)))
  return [...unseen, ...seen].slice(0, VISIBLE_COUNT)
}

export default function CentralRegions({ onOpenTourSlug, destinations }: CentralRegionsProps) {
  const { lang } = useI18n()
  const list = useMemo(
    () => (destinations && destinations.length > 0 ? destinations : defaultDestinations),
    [destinations]
  )

  const sectionRef = useRef<HTMLElement>(null)
  const isActiveInView = useViewportActive(sectionRef)
  const [visible, setVisible] = useState<DestinationRegion[]>(() => pickNextFour(list, []))
  const [fading, setFading] = useState(false)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    setVisible(pickNextFour(list, []))
  }, [list])

  const rotateNow = useCallback(() => {
    if (list.length <= VISIBLE_COUNT) return
    setFading(true)
    window.setTimeout(() => {
      setVisible(prev => pickNextFour(list, prev.map(x => x.id)))
      setFading(false)
    }, 240)
  }, [list])

  useEffect(() => {
    if (list.length <= VISIBLE_COUNT || paused || !isActiveInView) return
    const timer = window.setInterval(rotateNow, ROTATE_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [list.length, paused, rotateNow, isActiveInView])

  return (
    <section
      ref={sectionRef}
      id="regions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="mx-auto w-full max-w-[1440px] overflow-x-clip px-4 py-8 sm:px-6 md:py-12 lg:px-8"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Điểm đến cốt lõi' : 'Explore Central Vietnam'}
        </p>
        <h2 className="mt-2 text-2xl font-bold text-ink md:text-4xl">
          {lang === 'vi' ? 'Miền Trung Việt Nam' : 'Central Regions of Vietnam'}
        </h2>
        <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75 md:text-[15px]">
          {lang === 'vi'
            ? 'Các vùng di sản, biển xanh và cung đường đèo đặc sắc - dễ dàng kết nối linh hoạt trong 1 đến 5 ngày.'
            : 'Heritage hubs, coastlines, and scenic mountain passes - effortlessly linked across one to five private travel days.'}
        </p>
      </div>

      <div
        className={`mt-5 grid gap-4 transition-opacity duration-300 md:grid-cols-2 md:gap-5 ${
          fading ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {visible.map(dest => (
          <article
            key={dest.id}
            className="group flex h-full overflow-hidden rounded-2xl border border-sand bg-white shadow-sm transition hover:shadow-md"
          >
            <div className="grid w-full sm:grid-cols-12">
              <div className="relative aspect-[4/3] overflow-hidden bg-sand sm:col-span-5 sm:aspect-auto sm:min-h-[210px]">
                <img
                  src={dest.image}
                  alt={lang === 'vi' ? dest.imageAltVi : dest.imageAlt}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-col p-5 sm:col-span-7">
                <h3 className="font-serif text-xl font-bold text-teal-dark">
                  {lang === 'vi' ? dest.nameVi : dest.nameEn}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs font-semibold text-amber">
                  {lang === 'vi' ? dest.subtitleVi : dest.subtitleEn}
                </p>
                <p className="mt-2.5 line-clamp-3 text-justify text-sm leading-relaxed text-ink/80">
                  {lang === 'vi' ? dest.descriptionVi : dest.descriptionEn}
                </p>
                <div className="mt-auto pt-4">
                  <button
                    type="button"
                    onClick={() => onOpenTourSlug(dest.relatedTourSlug)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-teal/30 bg-teal/5 px-3.5 py-1.5 text-xs font-bold text-teal-dark transition hover:border-teal hover:bg-teal hover:text-white"
                  >
                    <span>{lang === 'vi' ? 'Xem lịch trình liên quan' : 'View related tour'}</span>
                    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14" />
                      <path d="M12 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
