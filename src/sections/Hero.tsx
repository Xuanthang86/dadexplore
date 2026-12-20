import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

export default function Hero() {
  const { t, lang } = useI18n()
  return (
    <section id="top" className="relative overflow-hidden bg-ink text-ivory">
      <img
        src="/images/hero-danang.webp"
        alt={
          lang === 'vi'
            ? 'Bãi biển Mỹ Khê và tượng Phật Bà chùa Linh Ứng trên bán đảo Sơn Trà, Đà Nẵng'
            : 'My Khe Beach and Linh Ung Pagoda Lady Buddha statue overlooking the bay in Da Nang'
        }
        className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
        fetchPriority="high"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/65 to-ink/30"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-14 md:pb-14 md:pt-20">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-soft">
          {t('heroEyebrow')}
        </p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-[1.08] text-ivory sm:text-5xl md:text-7xl">
          {t('heroTitle')}
        </h1>
        <p className="mt-4 max-w-2xl text-justify text-base leading-relaxed text-ivory/90 sm:text-lg">
          {t('heroSub')}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="#tours"
            className="rounded-full bg-amber px-6 py-3 text-center text-sm font-bold leading-snug text-ink shadow-sm transition hover:brightness-95"
          >
            {t('viewTours')}
          </a>
          <a
            href="#booking"
            className="rounded-full bg-teal px-6 py-3 text-center text-sm font-semibold leading-snug text-white shadow-sm transition hover:bg-teal-dark"
          >
            {t('bookNow')}
          </a>
          <a
            href={wa(
              lang === 'vi'
                ? 'Xin chào DAD Explore, tôi cần tư vấn tour / xe riêng.'
                : 'Hi DAD Explore, I need a private car / tour advice.'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-ivory/60 bg-ivory/10 px-6 py-3 text-center text-sm font-semibold leading-snug text-ivory backdrop-blur-sm transition hover:bg-ivory/20"
          >
            {t('chat')}
          </a>
        </div>
        <ul className="mt-8 grid gap-3 border-t border-ivory/20 pt-5 text-sm font-medium text-ivory/95 sm:grid-cols-3">
          {(['private', 'guides', 'prices'] as const).map(k => (
            <li key={k} className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber" aria-hidden="true" />
              <span>{t(k)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
