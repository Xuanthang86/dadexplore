import { useCallback, useEffect, useMemo, useState } from 'react'
import { SITE } from '../config'
import { Review } from '../data/reviews'
import { categories, Category, categoryLabelsVi } from '../data/tours'
import { useI18n } from '../lib/i18n'

interface ReviewsProps {
  reviews: Review[]
  subscribersLabel?: string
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

export default function Reviews({ reviews, subscribersLabel }: ReviewsProps) {
  const { t, lang } = useI18n()
  const [f, setF] = useState<'All' | Category>('All')
  const [lightbox, setLightbox] = useState<{ src: string; caption: string } | null>(null)
  const [fadingText, setFadingText] = useState(false)
  const [pausedText, setPausedText] = useState(false)

  const list = useMemo(
    () => (f === 'All' ? reviews : reviews.filter(r => r.category === f)),
    [f, reviews]
  )

  const sortHighlightFirst = (items: Review[]) =>
    [...items].sort((a, b) => Number(Boolean(b.isHighlight)) - Number(Boolean(a.isHighlight)))

  const imageReviews = useMemo(
    () => sortHighlightFirst(list.filter(r => Boolean(r.imageUrl))),
    [list]
  )
  const textReviews = useMemo(
    () => sortHighlightFirst(list.filter(r => !r.imageUrl)),
    [list]
  )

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

  return (
    <section id="reviews" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 md:py-12 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Cảm nhận du khách' : 'Guest Testimonials'}
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">{t('readFeel')}</h2>
        <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75">{t('reviewsIntro')}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <label htmlFor="reviews-category-select" className="text-xs font-semibold uppercase tracking-wide text-teal-dark">
          {lang === 'vi' ? 'Danh mục:' : 'Category:'}
        </label>
        <div className="relative w-full max-w-xs">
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
          <svg
            className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6H6z" />
          </svg>
        </div>
      </div>

      {list.length === 0 && <p className="mt-5 text-sm text-ink/70">{t('noReviews')}</p>}

      {imageReviews.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-3 font-serif text-lg font-bold text-ink">
            {lang === 'vi' ? 'Hình ảnh & Báo chí thực tế' : 'Guest Photos & Press'}
          </h3>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {imageReviews.map(renderImageCard)}
          </div>
        </div>
      )}

      {textReviews.length > 0 && (
        <div
          className={imageReviews.length > 0 ? 'mt-8' : 'mt-6'}
          onMouseEnter={() => setPausedText(true)}
          onMouseLeave={() => setPausedText(false)}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            {imageReviews.length > 0 ? (
              <h3 className="font-serif text-lg font-bold text-ink">
                {lang === 'vi' ? 'Nhận xét từ khách hàng' : 'Guest Reviews'}
              </h3>
            ) : <span />}
            {textReviews.length > TEXT_VISIBLE_COUNT && (
              <button
                type="button"
                onClick={rotateText}
                className="inline-flex items-center gap-1.5 rounded-full border border-teal/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-teal-dark shadow-sm transition hover:border-teal hover:bg-teal hover:text-white"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5M20 20v-5h-5M5.64 18.36A9 9 0 0019.07 9.93M18.36 5.64A9 9 0 004.93 14.07" />
                </svg>
                {lang === 'vi' ? 'Đổi nhận xét khác' : 'Show more reviews'}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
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
        </div>
      )}
    </section>
  )
}
