import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

export default function FinalCta() {
  const { lang, t } = useI18n()

  return (
    <section className="bg-teal-dark py-16 text-ivory">
      <div className="mx-auto flex max-w-5xl flex-col items-center px-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-soft">
          DAD Explore · {lang === 'vi' ? 'Đà Nẵng - Hội An - Huế' : 'Da Nang - Hoi An - Hue'}
        </p>
        <h2 className="mt-3 max-w-2xl text-3xl font-bold leading-tight md:text-5xl">
          {lang === 'vi'
            ? 'Sẵn sàng khám phá miền Trung như người bản địa?'
            : 'Ready to Explore Central Vietnam Like a Local?'}
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-ivory/85 md:text-base">
          {lang === 'vi'
            ? 'Gửi ngày đi và số khách - đội ngũ gia đình chúng tôi sẽ tư vấn lịch trình riêng và báo giá rõ ràng.'
            : 'Share your dates and group size - our family-run team replies quickly with a clear private route and honest quote.'}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href="#booking"
            className="rounded-full bg-amber px-7 py-3 text-sm font-bold text-ink transition hover:brightness-95"
          >
            {t('bookNow')}
          </a>
          <a
            href={wa('Hi DAD Explore, I would like help planning my Central Vietnam trip.')}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-ivory/60 px-7 py-3 text-sm font-semibold text-ivory transition hover:bg-ivory/15"
          >
            {t('chat')}
          </a>
        </div>
      </div>
    </section>
  )
}
