import { useEffect, useState } from 'react'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

const HERO_SLIDES = [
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

export default function Hero() {
  const { t, lang } = useI18n()
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const timer = window.setInterval(() => {
      setActiveIndex(prev => (prev + 1) % HERO_SLIDES.length)
    }, 5500)
    return () => window.clearInterval(timer)
  }, [])

  const goPrev = () => setActiveIndex(prev => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
  const goNext = () => setActiveIndex(prev => (prev + 1) % HERO_SLIDES.length)

  return (
    <section id="top" className="relative w-full overflow-hidden bg-ink text-ivory">
      {/* Rotating background slideshow */}
      <div className="absolute inset-0">
        {HERO_SLIDES.map((slide, idx) => {
          const isCurrent = idx === activeIndex
          return (
            <img
              key={slide.src}
              src={slide.src}
              alt={lang === 'vi' ? slide.altVi : slide.altEn}
              aria-hidden={!isCurrent}
              {...({ fetchpriority: idx === 0 ? 'high' : 'auto' } as Record<string, string>)}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding={idx === 0 ? 'sync' : 'async'}
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-1000 ease-in-out ${
                isCurrent ? 'opacity-70' : 'opacity-0'
              }`}
            />
          )
        })}
      </div>

      <div
        className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/65 to-ink/30"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pb-10 pt-14 md:pb-14 md:pt-20">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-soft">
          {t('heroEyebrow')}
        </p>
        <h1 className="mt-2.5 max-w-5xl text-[1.65rem] font-bold leading-[1.15] text-ivory sm:mt-3 sm:text-5xl lg:whitespace-nowrap lg:text-[3.5rem] xl:text-6xl">
          {t('heroTitle')}
        </h1>
        <p className="mt-3 max-w-2xl text-justify text-sm leading-relaxed text-ivory/90 sm:mt-4 sm:text-lg">
          {t('heroSub')}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:mt-6 sm:flex sm:flex-wrap sm:gap-3">
          <button
            type="button"
            onClick={() => document.getElementById('tours')?.scrollIntoView({ behavior: 'smooth' })}
            className="rounded-full bg-amber px-3.5 py-2 text-center text-xs font-bold leading-snug text-ink shadow-sm transition hover:brightness-95 sm:px-6 sm:py-3 sm:text-sm"
          >
            {t('viewTours')}
          </button>
          <button
            type="button"
            onClick={() => document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })}
            className="rounded-full bg-teal px-3.5 py-2 text-center text-xs font-semibold leading-snug text-white shadow-sm transition hover:bg-teal-dark sm:px-6 sm:py-3 sm:text-sm"
          >
            {t('bookNow')}
          </button>
          <a
            href={wa(
              lang === 'vi'
                ? 'Xin chào DAD Explore, tôi cần tư vấn tour / xe riêng.'
                : 'Hi DAD Explore, I need a private car / tour advice.'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="col-span-2 rounded-full border border-ivory/60 bg-ivory/10 px-4 py-2 text-center text-xs font-semibold leading-snug text-ivory backdrop-blur-sm transition hover:bg-ivory/20 sm:px-6 sm:py-3 sm:text-sm"
          >
            {t('chat')}
          </a>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-ivory/20 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <ul className="grid flex-1 gap-3 text-sm font-medium text-ivory/95 sm:grid-cols-3">
            {(['private', 'guides', 'prices'] as const).map(k => (
              <li key={k} className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber" aria-hidden="true" />
                <span>{t(k)}</span>
              </li>
            ))}
          </ul>

          {/* Slideshow controls */}
          <div className="flex shrink-0 items-center gap-2" aria-label={lang === 'vi' ? 'Điều khiển ảnh nền' : 'Background slides'}>
            <button
              type="button"
              onClick={goPrev}
              aria-label={lang === 'vi' ? 'Ảnh trước' : 'Previous photo'}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-ivory/35 bg-ink/35 text-xs text-ivory backdrop-blur-sm transition hover:border-amber hover:text-amber"
            >
              ‹
            </button>
            <div className="flex items-center gap-1.5">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.src}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`${lang === 'vi' ? 'Xem ảnh' : 'View slide'} ${idx + 1}`}
                  aria-current={idx === activeIndex ? 'true' : undefined}
                  className={`h-2 rounded-full transition-all ${
                    idx === activeIndex ? 'w-6 bg-amber' : 'w-2 bg-ivory/45 hover:bg-ivory/75'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={goNext}
              aria-label={lang === 'vi' ? 'Ảnh tiếp theo' : 'Next photo'}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-ivory/35 bg-ink/35 text-xs text-ivory backdrop-blur-sm transition hover:border-amber hover:text-amber"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
