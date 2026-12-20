import { useI18n } from '../lib/i18n'

export default function About() {
  const { t } = useI18n()
  return (
    <section id="about" className="bg-sand py-16">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold md:text-4xl">{t('about')}</h2>
          <p className="mt-4 leading-relaxed text-ink/90">{t('aboutIntro')}</p>
          <ul className="mt-6 space-y-2.5 text-sm text-ink/90">
            <li className="flex gap-2">
              <span className="font-bold text-teal-dark">•</span>
              <span>{t('aboutPoint1')}</span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-teal-dark">•</span>
              <span>{t('aboutPoint2')}</span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold text-teal-dark">•</span>
              <span>{t('aboutPoint3')}</span>
            </li>
          </ul>
        </div>
        <figure className="self-center border-l-4 border-amber pl-6">
          <blockquote className="font-serif text-2xl leading-snug text-ink">
            {t('founderQuote')}
          </blockquote>
          <figcaption className="mt-4 text-sm font-semibold text-teal-dark">
            {t('founderAttribution')}
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
