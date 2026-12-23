export interface HeroSlide {
  src: string
  altVi: string
  altEn: string
}

export const HERO_SLIDES_SETTING_KEY = 'hero_slides_json'
export const MAX_HERO_SLIDES = 12

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    src: '/images/hero-danang.webp',
    altVi: 'Bãi biển Mỹ Khê và tượng Phật Bà chùa Linh Ứng trên bán đảo Sơn Trà, Đà Nẵng',
    altEn: 'My Khe Beach and Linh Ung Pagoda Lady Buddha statue overlooking the bay in Da Nang',
  },
  {
    src: '/images/bana-hills.webp',
    altVi: 'Cầu Vàng nổi tiếng tại Sun World Bà Nà Hills, Đà Nẵng',
    altEn: 'Golden Bridge at Sun World Ba Na Hills above the clouds in Da Nang',
  },
  {
    src: '/images/hoian-town.webp',
    altVi: 'Phố cổ Hội An rực rỡ đèn lồng bên dòng sông Hoài',
    altEn: 'Lantern-lit Hoi An Ancient Town reflecting on the river at dusk',
  },
  {
    src: '/images/hue-haivan.webp',
    altVi: 'Cung đường ven biển đèo Hải Vân nối liền Đà Nẵng và Huế',
    altEn: 'Scenic coastal curves of Hai Van Pass connecting Da Nang and Hue',
  },
  {
    src: '/images/central-hue.webp',
    altVi: 'Đại Nội Huế cổ kính trong ánh nắng miền Trung',
    altEn: 'Imperial City of Hue in Central Vietnam',
  },
]

export function isSafeBannerUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false
  const trimmed = raw.trim()
  if (!trimmed) return false
  if (
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/api/media/')
  ) {
    return !trimmed.includes('..')
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function parseHeroSlides(raw?: string | null): HeroSlide[] {
  if (!raw || !raw.trim()) return DEFAULT_HERO_SLIDES
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return DEFAULT_HERO_SLIDES
    const cleaned = parsed
      .map(item => {
        if (!item || typeof item !== 'object') return null
        const rec = item as Record<string, unknown>
        if (!isSafeBannerUrl(rec.src)) return null
        return {
          src: rec.src.trim(),
          altVi: typeof rec.altVi === 'string' ? rec.altVi.trim() : '',
          altEn: typeof rec.altEn === 'string' ? rec.altEn.trim() : '',
        }
      })
      .filter((s): s is HeroSlide => s !== null)
      .slice(0, MAX_HERO_SLIDES)
    return cleaned.length > 0 ? cleaned : DEFAULT_HERO_SLIDES
  } catch {
    return DEFAULT_HERO_SLIDES
  }
}

export function serializeHeroSlides(slides: HeroSlide[]): string {
  const cleaned = slides
    .map(s => ({
      src: s.src.trim(),
      altVi: s.altVi.trim(),
      altEn: s.altEn.trim(),
    }))
    .filter(s => isSafeBannerUrl(s.src))
    .slice(0, MAX_HERO_SLIDES)
  return JSON.stringify(cleaned)
}
