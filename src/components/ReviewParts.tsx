import { createPortal } from 'react-dom'
import type { Review } from '../data/reviews'
import { categoryLabelsVi } from '../data/tours'
import type { Lang } from '../lib/i18n'
import { cleanReviewText, formatReviewAuthor } from '../lib/reviewHelpers'

export interface LightboxPayload {
  src: string
  caption: string
  imageOnly?: boolean
}

export function StarRow({ rating = 5, compact = false }: { rating?: number; compact?: boolean }) {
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

export function ReviewPhotoCard({
  review,
  lang,
  onZoom,
}: {
  review: Review
  lang: Lang
  onZoom: (payload: LightboxPayload) => void
}) {
  const enText = cleanReviewText(review.text || '', 'en')
  const viText = cleanReviewText(review.textVi || '', 'vi')
  const primaryText = lang === 'vi' ? viText || enText : enText || viText
  const authorLabel = formatReviewAuthor(review, lang)
  const displayCaption = authorLabel

  return (
    <figure
      className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md ${
        review.isHighlight ? 'border-2 border-amber/70 ring-1 ring-amber/20' : 'border border-sand'
      }`}
    >
      <button
        type="button"
        onClick={() => onZoom({ src: review.imageUrl!, caption: displayCaption })}
        className="group relative block overflow-hidden border-b border-sand bg-sand/30"
      >
        <img
          src={review.imageUrl}
          alt={displayCaption}
          loading="lazy"
          className="h-60 w-full object-cover object-top transition duration-500 group-hover:scale-105 sm:h-64"
        />
        {review.isHighlight && (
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
            <StarRow rating={review.rating} compact />
            {review.channel && (
              <span className="rounded-md border border-sand bg-ivory px-2 py-0.5 text-[11px] font-semibold text-teal-dark">
                {review.channel}
              </span>
            )}
          </div>
          {primaryText && (
            <p className="mt-2 line-clamp-2 text-justify text-xs leading-relaxed text-ink/80">
              “{primaryText}”
            </p>
          )}
        </div>
        <p className="text-xs font-semibold text-teal-dark">
          {authorLabel} - {lang === 'vi' ? categoryLabelsVi[review.category] : review.category}
        </p>
      </figcaption>
    </figure>
  )
}

export function ReviewTextCard({ review, lang }: { review: Review; lang: Lang }) {
  const enText = cleanReviewText(review.text || '', 'en')
  const viText = cleanReviewText(review.textVi || '', 'vi')
  const primaryText = lang === 'vi' ? viText || enText : enText || viText
  const authorLabel = formatReviewAuthor(review, lang)

  return (
    <figure
      className={`flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md ${
        review.isHighlight ? 'border-2 border-amber/70 ring-1 ring-amber/20' : 'border border-sand'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {review.isHighlight && (
              <span className="rounded-md bg-amber px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink">
                {lang === 'vi' ? 'Nổi bật' : 'Highlight'}
              </span>
            )}
            <StarRow rating={review.rating} />
          </div>
          {review.channel && (
            <span className="rounded-md border border-sand bg-ivory px-2 py-0.5 text-[11px] font-semibold text-ink/70">
              {review.channel}
            </span>
          )}
        </div>
        <blockquote className="mt-3 whitespace-pre-line text-justify text-sm leading-relaxed text-ink/90">
          “{primaryText}”
        </blockquote>
      </div>
      <figcaption className="mt-4 border-t border-sand/80 pt-3 text-xs font-semibold text-teal-dark">
        {authorLabel} - {lang === 'vi' ? categoryLabelsVi[review.category] : review.category}
      </figcaption>
    </figure>
  )
}

export function ReviewLightbox({
  lightbox,
  closeLabel,
  onClose,
}: {
  lightbox: LightboxPayload
  closeLabel: string
  onClose: () => void
}) {
  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/90 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={lightbox.caption}
      onClick={onClose}
    >
      {lightbox.imageOnly ? (
        <div className="relative flex max-h-[94vh] max-w-[94vw] items-center justify-center">
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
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
              onClick={onClose}
              className="rounded-full border border-sand px-4 py-1 text-xs font-semibold hover:border-teal"
            >
              {closeLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content
}
