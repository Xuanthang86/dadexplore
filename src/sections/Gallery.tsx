import { PointerEvent, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { GalleryItem, galleryItems } from '../data/destinations'
import { SelectField } from '../components/DropdownIcon'
import { useI18n } from '../lib/i18n'
import { useViewportActive } from '../lib/useViewportActive'

const REGIONS = ['All', 'Da Nang', 'Ba Na Hills', 'Hoi An', 'Hue', 'Fleet'] as const

const REGION_LABELS_VI: Record<(typeof REGIONS)[number], string> = {
  All: 'Tất cả',
  'Da Nang': 'Đà Nẵng',
  'Ba Na Hills': 'Bà Nà Hills',
  'Hoi An': 'Hội An',
  Hue: 'Huế',
  Fleet: 'Đội xe',
}

const AUTO_SCROLL_PX_PER_SEC = 40
const DRAG_THRESHOLD_PX = 6

export default function Gallery({ onViewAll }: { onViewAll?: () => void }) {
  const { lang, t } = useI18n()
  const [region, setRegion] = useState<(typeof REGIONS)[number]>('All')
  const [active, setActive] = useState<GalleryItem | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const sectionRef = useRef<HTMLElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const pausedRef = useRef(false)
  const isActiveInView = useViewportActive(sectionRef)
  const dragStateRef = useRef<{ active: boolean; startX: number; startScrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  })
  const suppressClickRef = useRef(false)

  const items = region === 'All' ? galleryItems : galleryItems.filter(i => i.region === region)
  const loopable = items.length >= 2
  const displayItems = loopable ? [...items, ...items] : items

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  // Track floating-point scroll offset so subpixel increments never get truncated back to 0
  const virtualScrollRef = useRef(0)

  // Reset scroll position when switching region filter
  useEffect(() => {
    virtualScrollRef.current = 0
    if (scrollerRef.current) {
      scrollerRef.current.scrollLeft = 0
    }
  }, [region])

  // Seamless auto-scrolling loop that only runs when visible in viewport and tab is active
  useEffect(() => {
    if (!loopable || !isActiveInView) return
    const el = scrollerRef.current
    if (!el) return
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    let rafId = 0
    let lastTime = performance.now()
    virtualScrollRef.current = el.scrollLeft

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now

      if (!pausedRef.current && !dragStateRef.current.active) {
        const half = el.scrollWidth / 2
        if (half > 0) {
          virtualScrollRef.current += AUTO_SCROLL_PX_PER_SEC * dt
          if (virtualScrollRef.current >= half) virtualScrollRef.current -= half
          el.scrollLeft = virtualScrollRef.current
        }
      } else {
        virtualScrollRef.current = el.scrollLeft
      }
      rafId = requestAnimationFrame(step)
    }

    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [loopable, region, isActiveInView])

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const el = scrollerRef.current
    if (!el) return
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    }
    suppressClickRef.current = false
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    const el = scrollerRef.current
    if (!state.active || !el) return
    const dx = e.clientX - state.startX
    if (!state.moved && Math.abs(dx) > DRAG_THRESHOLD_PX) {
      state.moved = true
      setIsDragging(true)
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        // Ignore pointer capture errors on unsupported devices
      }
    }
    if (!state.moved) return
    let next = state.startScrollLeft - dx
    if (loopable) {
      const half = el.scrollWidth / 2
      if (half > 0) {
        if (next < 0) {
          next += half
          state.startScrollLeft += half
        } else if (next >= half) {
          next -= half
          state.startScrollLeft -= half
        }
      }
    }
    el.scrollLeft = next
  }

  const handlePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    if (!state.active) return
    suppressClickRef.current = state.moved
    state.active = false
    setIsDragging(false)
    try {
      scrollerRef.current?.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore release errors
    }
  }

  return (
    <section ref={sectionRef} id="gallery" className="w-full overflow-x-clip bg-sand/50 py-8 md:py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
            {lang === 'vi' ? 'Góc nhìn miền Trung' : 'Central Vietnam Highlights'}
          </p>
          <h2 className="mt-2 text-2xl font-bold text-ink md:text-4xl">{t('gallery')}</h2>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="min-w-0 flex-1 text-justify text-sm leading-relaxed text-ink/75">{t('gallerySubtitle')}</p>

            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:shrink-0">
              <label htmlFor="gallery-region-select" className="shrink-0 text-xs font-semibold uppercase tracking-wide text-teal-dark">
                {lang === 'vi' ? 'Khu vực:' : 'Region:'}
              </label>
              <SelectField
                id="gallery-region-select"
                wrapperClassName="flex-1 sm:w-52"
                iconClassName="right-2.5 h-5 w-5 text-teal-dark"
                value={region}
                onChange={e => setRegion(e.target.value as (typeof REGIONS)[number])}
                className="w-full rounded-xl border border-teal/25 bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              >
                {REGIONS.map(r => (
                  <option key={r} value={r}>
                    {lang === 'vi' ? REGION_LABELS_VI[r] : r === 'All' ? t('all') : r}
                  </option>
                ))}
              </SelectField>
              {onViewAll && (
                <a
                  href="/gallery"
                  onClick={e => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
                    e.preventDefault()
                    onViewAll()
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-teal/30 bg-white px-4 py-2 text-xs font-bold text-teal-dark shadow-sm transition hover:border-teal hover:bg-teal hover:text-white"
                >
                  <span>{lang === 'vi' ? 'Xem tất cả' : 'View all'}</span>
                  <span aria-hidden="true">→</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {items.length > 0 && (
          <div className="relative mt-5 max-w-full overflow-hidden">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-sand/70 to-transparent" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-sand/70 to-transparent" aria-hidden="true" />
            <div
              ref={scrollerRef}
              onMouseEnter={() => { pausedRef.current = true }}
              onMouseLeave={() => { pausedRef.current = false }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className={`flex gap-4 overflow-x-auto scroll-auto py-1 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{ touchAction: 'pan-y' }}
            >
              {displayItems.map((item, idx) => (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  draggable={false}
                  onClick={() => {
                    if (suppressClickRef.current) {
                      suppressClickRef.current = false
                      return
                    }
                    setActive(item)
                  }}
                  aria-hidden={loopable && idx >= items.length ? true : undefined}
                  tabIndex={loopable && idx >= items.length ? -1 : undefined}
                  className="group relative w-64 shrink-0 overflow-hidden rounded-xl border border-sand bg-white text-left shadow-sm transition hover:border-teal hover:shadow-md sm:w-72 md:w-80"
                >
                  <img
                    src={item.src}
                    alt={lang === 'vi' ? item.altVi : item.altEn}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="pointer-events-none aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/35 to-transparent p-3 text-xs font-medium text-ivory">
                    {lang === 'vi' ? item.captionVi : item.captionEn}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {active &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/90 p-4"
              onClick={() => setActive(null)}
              role="dialog"
              aria-modal="true"
              aria-label={lang === 'vi' ? active.captionVi : active.captionEn}
            >
              <div className="max-w-3xl overflow-hidden rounded-2xl bg-ivory shadow-2xl" onClick={e => e.stopPropagation()}>
                <img
                  src={active.src}
                  alt={lang === 'vi' ? active.altVi : active.altEn}
                  className="max-h-[75vh] w-full bg-ink object-contain"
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
            </div>,
            document.body
          )}
      </div>
    </section>
  )
}
