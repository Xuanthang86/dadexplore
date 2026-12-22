import { useCallback, useEffect, useMemo, useState } from 'react'
import { SITE } from '../config'
import { Review } from '../data/reviews'
import { categories, Category, categoryLabelsVi } from '../data/tours'
import { DropdownIcon } from '../components/DropdownIcon'
import { useI18n } from '../lib/i18n'

interface ReviewsProps {
  reviews: Review[]
  subscribersLabel?: string
  onViewAll?: (tab: 'all' | 'photos' | 'text') => void
}

const TEXT_VISIBLE_COUNT = 3
const TEXT_ROTATE_INTERVAL_MS = 10000

function pickNextReviews(all: Review[], prevIds: string[]): Review[] {
  if (all.length <= TEXT_VISIBLE_COUNT) return all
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
  return [...unseen, ...seen].slice(0, TEXT_VISIBLE_COUNT)
}

function StarRow({ rating = 5, compact = false }: { rating?: number; compact?: boolean }) {
  const safe = Math.min(5, Math.max(1, Math.round(rating || 5)))
  const sz = compact ? 'h-3.5 w-3.5' : 'h-4 w-4'
  return (
    <span className="inline-flex items-center gap-0.5 text-amber" aria-label={`${safe} / 5 stars`}>
      {[1, 2, 3, 4, 5].map(n => (
        <svg
          key={n}
          className={`${sz} ${n <= safe ? 'fill-amber text-amber' : 'fill-sand text-sand'}`}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 7.1-1.01L12 2z" />
        </svg>
      ))}
    </span>
  )
}

export default function Reviews({ reviews, subscribersLabel, onViewAll }: ReviewsProps) {
  const { t, lang } = useI18n()
  const [f, setF] = useState<'All' | Category>('All')
  const [starFilter, setStarFilter] = useState<'all' | '5' | '4' | '3' | '2' | '1'>('all')
  const [lightbox, setLightbox] = useState<{ src: string; caption: string; imageOnly?: boolean } | null>(null)
  const [fadingText, setFadingText] = useState(false)
  const [pausedText, setPausedText] = useState(false)

  const list = useMemo(
    () =>
      reviews.filter(r => {
        if (f !== 'All' && r.category !== f) return false
        if (starFilter !== 'all') {
          const rating = Math.min(5, Math.max(1, Math.round(r.rating || 5)))
          if (rating !== Number(starFilter)) return false
        }
        return true
      }),
    [f, starFilter, reviews]
  )

  const sortHighlightFirst = (items: Review[]) =>
    [...items].sort((a, b) => Number(Boolean(b.isHighlight)) - Number(Boolean(a.isHighlight)))

  const isPressBanner = (r: Review) =>
    Boolean(r.imageUrl) &&
    Boolean(r.isHighlight) &&
    (r.imageUrl!.includes('ccd0fbc7') || Boolean(r.channel?.toLowerCase().includes('press')))

  const imageReviews = useMemo(
    () => sortHighlightFirst(list.filter(r => Boolean(r.imageUrl))),
    [list]
  )
  const featuredPressReviews = useMemo(
    () => imageReviews.filter(isPressBanner),
    [imageReviews]
  )
  const previewImageReviews = useMemo(
    () => imageReviews.filter(r => !isPressBanner(r)).slice(0, 4),
    [imageReviews]
  )
  const textReviews = useMemo(
    () => sortHighlightFirst(list.filter(r => !r.imageUrl)),
    [list]
  )

  const countByStar = (stars: number) =>
    reviews.filter(r => {
      if (f !== 'All' && r.category !== f) return false
      return Math.min(5, Math.max(1, Math.round(r.rating || 5))) === stars
    }).length

  const [visibleText, setVisibleText] = useState<Review[]>(() => pickNextReviews(textReviews, []))

  useEffect(() => {
    setVisibleText(pickNextReviews(textReviews, []))
  }, [textReviews])

  const rotateText = useCallback(() => {
    if (textReviews.length <= TEXT_VISIBLE_COUNT) return
    setFadingText(true)
    window.setTimeout(() => {
      setVisibleText(prev => pickNextReviews(textReviews, prev.map(x => x.id)))
      setFadingText(false)
    }, 220)
  }, [textReviews])

  useEffect(() => {
    if (textReviews.length <= TEXT_VISIBLE_COUNT || pausedText) return
    const timer = window.setInterval(rotateText, TEXT_ROTATE_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [textReviews.length, pausedText, rotateText])

  const countLabel = subscribersLabel || SITE.subscribers

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  const renderImageCard = (r: Review) => {
    const enText = (r.text || '').trim()
    const viText = (r.textVi || '').trim()
    const primaryText = lang === 'vi' ? viText || enText : enText || viText
    const displayCaption = `${r.name}${r.country ? `, ${r.country}` : ''}`

    return (
      <figure
        key={r.id}
        className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md ${
          r.isHighlight ? 'border-2 border-amber/70 ring-1 ring-amber/20' : 'border border-sand'
        }`}
      >
        <button
          type="button"
          onClick={() => setLightbox({ src: r.imageUrl!, caption: displayCaption })}
          className="group relative block overflow-hidden border-b border-sand bg-sand/30"
        >
          <img
            src={r.imageUrl}
            alt={displayCaption}
            loading="lazy"
            className="h-60 w-full object-cover object-top transition duration-500 group-hover:scale-105 sm:h-64"
          />
          {r.isHighlight && (
            <span className="absolute left-2.5 top-2.5 rounded-md bg-amber px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink shadow-sm">
              {lang === 'vi' ? 'Nổi bật' : 'Highlight'}
            </span>
          )}
          <span className="absolute bottom-2 right-2 rounded-full bg-ink/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            {lang === 'vi' ? 'Phóng to' : 'Zoom'}
          </span>
        </button>

        <figcaption className="flex flex-1 flex-col justify-between gap-2 p-3.5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <StarRow rating={r.rating} compact />
              {r.channel && (
                <span className="rounded-md border border-sand bg-ivory px-2 py-0.5 text-[11px] font-semibold text-teal-dark">
                  {r.channel}
                </span>
              )}
            </div>
            {primaryText && (
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink/80">
                “{primaryText}”
              </p>
            )}
          </div>
          <p className="text-xs font-semibold text-teal-dark">
            {r.name}{r.country ? `, ${r.country}` : ''} - {lang === 'vi' ? categoryLabelsVi[r.category] : r.category}
          </p>
        </figcaption>
      </figure>
    )
  }

  const renderTextCard = (r: Review) => {
    const enText = (r.text || '').trim()
    const viText = (r.textVi || '').trim()
    const primaryText = lang === 'vi' ? viText || enText : enText || viText

    return (
      <figure
        key={r.id}
        className={`flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md ${
          r.isHighlight ? 'border-2 border-amber/70 ring-1 ring-amber/20' : 'border border-sand'
        }`}
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {r.isHighlight && (
                <span className="rounded-md bg-amber px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink">
                  {lang === 'vi' ? 'Nổi bật' : 'Highlight'}
                </span>
              )}
              <StarRow rating={r.rating} />
            </div>
            {r.channel && (
              <span className="rounded-md border border-sand bg-ivory px-2 py-0.5 text-[11px] font-semibold text-ink/70">
                {r.channel}
              </span>
            )}
          </div>
          <blockquote className="mt-3 text-justify text-sm leading-relaxed text-ink/90">
            “{primaryText}”
          </blockquote>
        </div>
        <figcaption className="mt-4 border-t border-sand/80 pt-3 text-xs font-semibold text-teal-dark">
          {r.name}{r.country ? `, ${r.country}` : ''} - {lang === 'vi' ? categoryLabelsVi[r.category] : r.category}
        </figcaption>
      </figure>
    )
  }

  const renderPressBanner = (r: Review) => {
    const displayCaption = `${r.name}${r.country ? `, ${r.country}` : ''}`
    const zoomSrc = r.id === 'press-kosmo-2025' ? '/assets/aistudio/b_o_malaysia_b04f872b.jfif' : r.imageUrl!
    return (
      <figure
        key={r.id}
        className="overflow-hidden rounded-2xl border-2 border-amber/70 bg-[#0b1f3f] shadow-md transition hover:shadow-lg"
      >
        <button
          type="button"
          onClick={() => setLightbox({ src: zoomSrc, caption: displayCaption, imageOnly: true })}
          className="group block w-full cursor-zoom-in overflow-hidden bg-[#0b1f3f] text-left"
        >
          <div className="flex justify-end px-3 pb-1 pt-2.5 sm:px-4 sm:pt-3">
            <span className="inline-flex items-center rounded-md bg-amber px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink shadow-sm sm:text-[11px]">
              {lang === 'vi' ? 'Nổi bật' : 'Highlight'}
            </span>
          </div>
          <img
            src={r.imageUrl}
            alt={displayCaption}
            loading="lazy"
            className="mx-auto block h-auto max-h-[420px] w-full object-contain transition duration-300 group-hover:scale-[1.01]"
          />
          <div className="flex justify-end px-3 pb-2.5 pt-1 sm:px-4 sm:pb-3">
            <span className="inline-flex items-center rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              {lang === 'vi' ? 'Phóng to' : 'Zoom'}
            </span>
          </div>
        </button>
      </figure>
    )
  }

  return (
    <section id="reviews" className="mx-auto w-full max-w-[1440px] overflow-x-clip px-4 py-8 sm:px-6 md:py-12 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Cảm nhận du khách' : 'Guest Testimonials'}
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">{t('readFeel')}</h2>
        <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75">{t('reviewsIntro')}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label htmlFor="reviews-category-select" className="shrink-0 text-xs font-semibold uppercase tracking-wide text-teal-dark">
            {lang === 'vi' ? 'Danh mục:' : 'Category:'}
          </label>
          <div className="relative flex-1 sm:w-56">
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
            <DropdownIcon className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
          </div>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label htmlFor="reviews-star-select" className="shrink-0 text-xs font-semibold uppercase tracking-wide text-teal-dark">
            {lang === 'vi' ? 'Số sao:' : 'Rating:'}
          </label>
          <div className="relative flex-1 sm:w-44">
            <select
              id="reviews-star-select"
              value={starFilter}
              onChange={e => setStarFilter(e.target.value as typeof starFilter)}
              className="w-full appearance-none rounded-xl border border-teal/25 bg-white px-4 py-2.5 pr-10 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              <option value="all">{lang === 'vi' ? 'Tất cả sao' : 'All ratings'}</option>
              {[5, 4, 3, 2, 1].map(s => (
                <option key={s} value={String(s)}>
                  {s} {lang === 'vi' ? 'sao' : s === 1 ? 'star' : 'stars'} ({countByStar(s)})
                </option>
              ))}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
          </div>
        </div>
      </div>

      {list.length === 0 && <p className="mt-5 text-sm text-ink/70">{t('noReviews')}</p>}

      {(featuredPressReviews.length > 0 || previewImageReviews.length > 0) && (
        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-lg font-bold text-ink">
              {lang === 'vi' ? 'Hình ảnh & Báo chí thực tế' : 'Guest Photos & Press'}
            </h3>
            {onViewAll && (
              <button
                type="button"
                onClick={() => onViewAll('photos')}
                className="inline-flex items-center gap-1 rounded-full border border-teal/30 bg-white px-4 py-1.5 text-xs font-bold text-teal-dark shadow-sm transition hover:border-teal hover:bg-teal hover:text-white"
              >
                <span>{lang === 'vi' ? 'Xem tất cả' : 'View all'}</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
          {featuredPressReviews.length > 0 && (
            <div className="mb-4 space-y-4">
              {featuredPressReviews.map(renderPressBanner)}
            </div>
          )}
          {previewImageReviews.length > 0 && (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {previewImageReviews.map(renderImageCard)}
            </div>
          )}
        </div>
      )}

      {textReviews.length > 0 && (
        <div
          className={featuredPressReviews.length > 0 || previewImageReviews.length > 0 ? 'mt-8' : 'mt-6'}
          onMouseEnter={() => setPausedText(true)}
          onMouseLeave={() => setPausedText(false)}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-lg font-bold text-ink">
              {lang === 'vi' ? 'Nhận xét từ khách hàng' : 'Guest Reviews'}
            </h3>
            {onViewAll && (
              <button
                type="button"
                onClick={() => onViewAll('text')}
                className="inline-flex items-center gap-1 rounded-full border border-teal/30 bg-white px-4 py-1.5 text-xs font-bold text-teal-dark shadow-sm transition hover:border-teal hover:bg-teal hover:text-white"
              >
                <span>{lang === 'vi' ? 'Xem tất cả' : 'View all'}</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
          <div
            className={`grid gap-4 transition-opacity duration-300 md:grid-cols-3 md:gap-5 ${
              fadingText ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {visibleText.map(renderTextCard)}
          </div>
        </div>
      )}

      <p className="mt-6 text-sm font-semibold text-teal-dark">
        {t('newsletterSub').replace('{count}', countLabel)}
      </p>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.caption}
          onClick={() => setLightbox(null)}
        >
          {lightbox.imageOnly ? (
            <div className="relative flex max-h-[94vh] max-w-[94vw] items-center justify-center">
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label={t('close')}
                className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-ink/75 text-lg font-bold text-white shadow-lg backdrop-blur-sm transition hover:bg-ink"
              >
                ×
              </button>
              <img
                src={lightbox.src}
                alt={lightbox.caption}
                onClick={e => e.stopPropagation()}
                className="max-h-[92vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
              />
            </div>
          ) : (
            <div
              className="max-h-[92vh] max-w-4xl overflow-hidden rounded-2xl bg-ivory shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <img
                src={lightbox.src}
                alt={lightbox.caption}
                className="max-h-[80vh] w-full bg-ink object-contain"
              />
              <div className="flex items-center justify-between gap-4 px-5 py-3">
                <p className="text-sm font-semibold text-ink">{lightbox.caption}</p>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="rounded-full border border-sand px-4 py-1 text-xs font-semibold hover:border-teal"
                >
                  {t('close')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
