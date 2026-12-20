import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

export default function Hero() {
  const { t } = useI18n()
  return (
    <section id="top" className="bg-gradient-to-b from-sand to-ivory">
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-14 md:pt-24">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {t('heroEyebrow')}
        </p>
        <h1 className="mt-3 max-w-3xl text-5xl font-bold leading-tight text-teal-dark md:text-7xl">
          {t('heroTitle')}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/80">
          {t('heroSub')}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href="#tours"
            className="rounded-full bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-dark"
          >
            {t('viewTours')}
          </a>
          <a
            href={wa('Hi DAD Explore, I need a private car / tour advice.')}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-amber px-6 py-3 font-semibold text-ink hover:brightness-95"
          >
            {t('chat')}
          </a>
        </div>
        <ul className="mt-12 grid gap-3 border-t border-sand pt-6 text-sm font-medium sm:grid-cols-3">
          {(['private', 'guides', 'prices'] as const).map(k => (
            <li key={k} className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber" aria-hidden="true" />
              {t(k)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
