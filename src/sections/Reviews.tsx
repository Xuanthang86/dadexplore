import { useCallback, useEffect, useMemo, useState } from 'react'
import { SITE } from '../config'
import { Review } from '../data/reviews'
import { categories, Category, categoryLabelsVi } from '../data/tours'
import { DropdownIcon } from '../components/DropdownIcon'
import { PressBannerCard } from '../components/PressBannerCard'
import {
  LightboxPayload,
  ReviewLightbox,
  ReviewPhotoCard,
  ReviewTextCard,
} from '../components/ReviewParts'
import { useI18n } from '../lib/i18n'
import { isPressBanner, sortHighlightFirst } from '../lib/reviewHelpers'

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

export default function Reviews({ reviews, subscribersLabel, onViewAll }: ReviewsProps) {
  const { t, lang } = useI18n()
  const [f, setF] = useState<'All' | Category>('All')
  const [starFilter, setStarFilter] = useState<'all' | '5' | '4' | '3' | '2' | '1'>('all')
  const [lightbox, setLightbox] = useState<LightboxPayload | null>(null)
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

  return (
    <section id="reviews" className="mx-auto w-full max-w-[1440px] overflow-x-clip px-4 py-8 sm:px-6 md:py-12 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Cảm nhận du khách' : 'Guest Testimonials'}
        </p>
        <h2 className="mt-2 text-2xl font-bold text-ink md:text-4xl">{t('readFeel')}</h2>
        <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75">{t('reviewsIntro')}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
        <div className="flex min-w-0 flex-col gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2">
          <label htmlFor="reviews-category-select" className="shrink-0 truncate text-xs font-semibold uppercase tracking-wide text-teal-dark">
            {lang === 'vi' ? 'Danh mục' : 'Category'}
            <span className="hidden sm:inline">:</span>
          </label>
          <div className="relative min-w-0 w-full sm:w-56">
            <select
              id="reviews-category-select"
              value={f}
              onChange={e => setF(e.target.value as 'All' | Category)}
              className="w-full appearance-none truncate rounded-xl border border-teal/25 bg-white px-3 py-2.5 pr-9 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20 sm:px-4 sm:pr-10"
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
            <DropdownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark sm:right-3" />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5 sm:w-auto sm:flex-row sm:items-center sm:gap-2">
          <label htmlFor="reviews-star-select" className="shrink-0 truncate text-xs font-semibold uppercase tracking-wide text-teal-dark">
            {lang === 'vi' ? 'Số sao' : 'Rating'}
            <span className="hidden sm:inline">:</span>
          </label>
          <div className="relative min-w-0 w-full sm:w-44">
            <select
              id="reviews-star-select"
              value={starFilter}
              onChange={e => setStarFilter(e.target.value as typeof starFilter)}
              className="w-full appearance-none truncate rounded-xl border border-teal/25 bg-white px-3 py-2.5 pr-9 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20 sm:px-4 sm:pr-10"
            >
              <option value="all">{lang === 'vi' ? 'Tất cả sao' : 'All ratings'}</option>
              {[5, 4, 3, 2, 1].map(s => (
                <option key={s} value={String(s)}>
                  {s} {lang === 'vi' ? 'sao' : s === 1 ? 'star' : 'stars'} ({countByStar(s)})
                </option>
              ))}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark sm:right-3" />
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
              <a
                href="/reviews/photos"
                onClick={e => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
                  e.preventDefault()
                  onViewAll('photos')
                }}
                className="inline-flex items-center gap-1 rounded-full border border-teal/30 bg-white px-4 py-1.5 text-xs font-bold text-teal-dark shadow-sm transition hover:border-teal hover:bg-teal hover:text-white"
              >
                <span>{lang === 'vi' ? 'Xem tất cả' : 'View all'}</span>
                <span aria-hidden="true">→</span>
              </a>
            )}
          </div>
          {featuredPressReviews.length > 0 && (
            <div className="mb-4 space-y-4">
              {featuredPressReviews.map(r => (
                <PressBannerCard key={r.id} review={r} lang={lang} onZoom={setLightbox} />
              ))}
            </div>
          )}
          {previewImageReviews.length > 0 && (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {previewImageReviews.map(r => (
                <ReviewPhotoCard key={r.id} review={r} lang={lang} onZoom={setLightbox} />
              ))}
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
              <a
                href="/reviews/text"
                onClick={e => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
                  e.preventDefault()
                  onViewAll('text')
                }}
                className="inline-flex items-center gap-1 rounded-full border border-teal/30 bg-white px-4 py-1.5 text-xs font-bold text-teal-dark shadow-sm transition hover:border-teal hover:bg-teal hover:text-white"
              >
                <span>{lang === 'vi' ? 'Xem tất cả' : 'View all'}</span>
                <span aria-hidden="true">→</span>
              </a>
            )}
          </div>
          <div
            className={`grid gap-4 transition-opacity duration-300 md:grid-cols-3 md:gap-5 ${
              fadingText ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {visibleText.map(r => (
              <ReviewTextCard key={r.id} review={r} lang={lang} />
            ))}
          </div>
        </div>
      )}

      <p className="mt-6 text-sm font-semibold text-teal-dark">
        {t('newsletterSub').replace('{count}', countLabel)}
      </p>

      {lightbox && (
        <ReviewLightbox
          lightbox={lightbox}
          closeLabel={t('close')}
          onClose={() => setLightbox(null)}
        />
      )}
    </section>
  )
}
