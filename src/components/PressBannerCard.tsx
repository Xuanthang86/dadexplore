import type { Review } from '../data/reviews'
import type { Lang } from '../lib/i18n'

interface PressBannerCardProps {
  review: Review
  lang: Lang
  onZoom: (payload: { src: string; caption: string; imageOnly: boolean }) => void
}

export function PressBannerCard({ review, lang, onZoom }: PressBannerCardProps) {
  const displayCaption = `${review.name}${review.country ? `, ${review.country}` : ''}`
  const isKosmo = review.id === 'press-kosmo-2025' || Boolean(review.imageUrl?.includes('ccd0fbc7'))
  const zoomSrc =
    review.id === 'press-kosmo-2025' ? '/assets/aistudio/b_o_malaysia_b04f872b.jfif' : review.imageUrl!

  return (
    <figure className="overflow-hidden rounded-2xl border-2 border-amber/70 bg-[#0A1A44] shadow-md transition hover:shadow-lg">
      <button
        type="button"
        onClick={() => onZoom({ src: zoomSrc, caption: displayCaption, imageOnly: true })}
        className="group relative block w-full cursor-zoom-in overflow-hidden bg-[#0A1A44] text-left"
        aria-label={`${displayCaption} - ${lang === 'vi' ? 'Phóng to' : 'Zoom'}`}
      >
        <span className="pointer-events-none absolute right-2 top-2 z-10 inline-flex items-center rounded bg-amber px-1.5 py-0.5 text-[8px] font-bold uppercase leading-none tracking-wide text-ink shadow-sm sm:right-3 sm:top-3 sm:rounded-md sm:px-2.5 sm:py-1 sm:text-[11px]">
          {lang === 'vi' ? 'Nổi bật' : 'Highlight'}
        </span>

        {isKosmo ? (
          <div className="w-full py-2 pl-2.5 pr-1 sm:py-3 sm:pl-3.5 sm:pr-2">
            <div className="relative aspect-[1259/471] w-full overflow-hidden bg-[#0A1A44]">
              <div className="relative h-full w-full transition-transform duration-300 group-hover:scale-[1.015]">
                <img
                  src={review.imageUrl}
                  alt={displayCaption}
                  loading="lazy"
                  className="absolute -left-[1.112%] -top-[3.609%] block h-[105.52%] w-[102.701%] max-w-none select-none"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full overflow-hidden bg-[#0A1A44]">
            <img
              src={review.imageUrl}
              alt={displayCaption}
              loading="lazy"
              className="mx-auto block h-auto max-h-[560px] w-full object-contain transition duration-300 group-hover:scale-[1.01]"
            />
          </div>
        )}

        <span className="pointer-events-none absolute bottom-2 right-2 z-10 inline-flex items-center rounded-full bg-ink/85 px-2 py-0.5 text-[9px] font-semibold leading-none text-white shadow-sm backdrop-blur-sm sm:bottom-3 sm:right-3 sm:px-2.5 sm:py-1 sm:text-[11px]">
          {lang === 'vi' ? 'Phóng to' : 'Zoom'}
        </span>
      </button>
    </figure>
  )
}
