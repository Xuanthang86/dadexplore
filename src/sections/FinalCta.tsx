import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

interface FinalCtaProps {
  whatsappNumber?: string
  onBook?: () => void
}

export default function FinalCta({ whatsappNumber, onBook }: FinalCtaProps) {
  const { lang, t } = useI18n()
  const waMsg =
    lang === 'vi'
      ? 'Xin chào DAD Explore, tôi muốn được tư vấn lịch trình du lịch miền Trung.'
      : 'Hi DAD Explore, I would like help planning my Central Vietnam trip.'

  return (
    <section className="w-full overflow-x-clip bg-teal-dark py-8 text-ivory md:py-10">
      <div className="mx-auto flex max-w-[1280px] flex-col items-center px-4 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-soft">
          DAD Explore - {lang === 'vi' ? 'Đà Nẵng - Hội An - Huế' : 'Da Nang - Hoi An - Hue'}
        </p>
        <h2 className="mt-2.5 max-w-4xl text-2xl font-bold leading-tight sm:text-4xl lg:text-5xl">
          {lang === 'vi' ? (
            <>
              <span className="block sm:whitespace-nowrap">Sẵn sàng khám phá miền Trung</span>
              <span className="block">như người bản địa?</span>
            </>
          ) : (
            'Ready to Explore Central Vietnam Like a Local?'
          )}
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-ivory/85 md:text-base">
          {lang === 'vi'
            ? 'Gửi ngày đi và số khách - đội ngũ gia đình chúng tôi sẽ tư vấn lịch trình riêng và báo giá rõ ràng.'
            : 'Share your dates and group size - our family-run team replies quickly with a clear private route and honest quote.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {onBook ? (
            <button
              type="button"
              onClick={onBook}
              className="rounded-full bg-amber px-7 py-3 text-sm font-bold text-ink transition hover:brightness-95"
            >
              {t('bookNow')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })}
              className="rounded-full bg-amber px-7 py-3 text-sm font-bold text-ink transition hover:brightness-95"
            >
              {t('bookNow')}
            </button>
          )}
          <a
            href={wa(waMsg, whatsappNumber)}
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
