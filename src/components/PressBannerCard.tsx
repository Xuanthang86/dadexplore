import type { Review } from '../data/reviews'
import type { Lang } from '../lib/i18n'
import { isCanonicalKosmo } from '../lib/reviewHelpers'

interface PressBannerCardProps {
  review: Review
  lang: Lang
  onZoom: (payload: { src: string; caption: string; imageOnly: boolean }) => void
}

const KOSMO_SCAN_URL = '/assets/aistudio/b_o_malaysia_b04f872b.jfif'

interface ParsedPressContent {
  subtitle: string
  bullets: string[]
}

/**
 * Normalizes press text (whether admin enters newline-separated lines or a single paragraph)
 * into a crisp subtitle line and bullet list. Also replaces long dashes with short hyphens.
 */
function parsePressBody(raw: string): ParsedPressContent {
  const clean = (raw || '').replace(/[\u2013\u2014]/g, '-').trim()
  if (!clean) return { subtitle: '', bullets: [] }

  const lines = clean
    .split(/\r?\n/)
    .map(line => line.replace(/^\s*[-*•]\s*/, '').trim())
    .filter(Boolean)

  if (lines.length >= 2) {
    return {
      subtitle: lines[0],
      bullets: lines.slice(1),
    }
  }

  // Fallback for legacy single-paragraph press entries
  const firstDotIdx = clean.indexOf('. ')
  if (firstDotIdx > 0 && firstDotIdx < clean.length - 3) {
    const subtitle = clean.slice(0, firstDotIdx).replace(/\.$/, '').trim()
    const rest = clean.slice(firstDotIdx + 2).trim()
    const sentences = rest
      .split(/\.(?:\s+|$)/)
      .map(s => s.trim())
      .filter(Boolean)

    if (sentences.length >= 2) {
      return {
        subtitle,
        bullets: sentences.map(s => (s.endsWith('.') ? s : `${s}.`)),
      }
    }

    // Split a single long summary sentence by ", " into concise bullets if needed
    const parts = rest
      .replace(/\.$/, '')
      .split(/,\s+(?=(?:và\s|and\s|một\s|xe\s|a\s|chỉ\s|pay\s|giao\s|smooth\s))/i)
      .map(s => s.trim())
      .filter(Boolean)

    return {
      subtitle,
      bullets: (parts.length > 0 ? parts : [rest]).map(s => {
        const cleaned = s.replace(/^(?:và|and)\s+/i, '').trim()
        const cap = cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
        return cap.endsWith('.') ? cap : `${cap}.`
      }),
    }
  }

  return { subtitle: '', bullets: [clean] }
}

function localizeKosmoHeadline(name: string, lang: Lang): string {
  const normalized = name.replace(/[\u2013\u2014]/g, '-').trim()
  if (lang === 'vi') {
    return normalized.replace(/5 hari di Da Nang,\s*Vietnam/i, '5 hari di Đà Nẵng, Việt Nam')
  }
  return normalized.replace(/5 hari di Đà Nẵng,\s*Việt Nam/i, '5 hari di Da Nang, Vietnam')
}

export function PressBannerCard({ review, lang, onZoom }: PressBannerCardProps) {
  const isKosmo = isCanonicalKosmo(review) || Boolean(review.imageUrl?.includes('ccd0fbc7'))
  const scanSrc = isKosmo ? KOSMO_SCAN_URL : review.imageUrl!

  const rawBody =
    lang === 'vi'
      ? (review.textVi || review.text || '').trim()
      : (review.text || review.textVi || '').trim()

  const { subtitle, bullets } = parsePressBody(rawBody)
  const headline = isKosmo
    ? localizeKosmoHeadline(review.name, lang)
    : review.name.replace(/[\u2013\u2014]/g, '-').trim()
  const displayCaption = `${headline}${review.country ? `, ${review.country}` : ''}`
  const pressBadge =
    lang === 'vi' ? 'Được đăng tải trên báo chí' : 'Featured in the press'

  return (
    <figure className="relative overflow-hidden rounded-2xl border-2 border-amber/70 bg-[#0A1A44] shadow-md transition hover:shadow-lg">
      <span className="pointer-events-none absolute right-2.5 top-2.5 z-10 inline-flex items-center rounded-md bg-amber px-2 py-0.5 text-[10px] font-bold uppercase leading-none tracking-wide text-ink shadow-sm sm:right-3.5 sm:top-3.5 sm:px-2.5 sm:py-1 sm:text-[11px]">
        {lang === 'vi' ? 'Nổi bật' : 'Highlight'}
      </span>

      <div className="flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center md:gap-6 lg:gap-8 lg:p-6">
        <button
          type="button"
          onClick={() => onZoom({ src: scanSrc, caption: displayCaption, imageOnly: true })}
          className="group relative mx-auto block w-full shrink-0 cursor-zoom-in overflow-hidden rounded-lg border border-white/15 bg-white/5 shadow-sm md:mx-0 md:w-[240px] lg:w-[280px]"
          aria-label={`${displayCaption} - ${lang === 'vi' ? 'Phóng to bài báo' : 'Zoom press clipping'}`}
        >
          <img
            src={scanSrc}
            alt={displayCaption}
            loading="lazy"
            decoding="async"
            className="block aspect-[3/4] w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03] md:aspect-[4/5]"
          />
          <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-semibold leading-none text-white shadow-sm sm:text-[11px]">
            {lang === 'vi' ? 'Phóng to' : 'Zoom'}
          </span>
        </button>

        <div className="min-w-0 flex-1 pr-0 md:pr-14">
          <span className="inline-flex items-center rounded-full bg-amber px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-ink shadow-sm">
            {pressBadge}
          </span>

          <h4 className="mt-3 font-sans text-lg font-bold leading-snug text-amber sm:text-xl lg:text-2xl">
            {headline}
          </h4>

          {subtitle && (
            <p className="mt-1.5 text-xs font-medium text-sky-200/85 sm:text-sm">
              {subtitle}
            </p>
          )}

          {bullets.length > 0 && (
            <ul className="mt-3.5 space-y-2 text-sm leading-relaxed text-white/95 sm:text-[15px]">
              {bullets.map((line, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-white"
                    aria-hidden="true"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onZoom({ src: scanSrc, caption: displayCaption, imageOnly: true })}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-amber hover:bg-amber hover:text-ink"
            >
              <span>{lang === 'vi' ? 'Xem ảnh bài báo gốc' : 'View original clipping'}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
    </figure>
  )
}
