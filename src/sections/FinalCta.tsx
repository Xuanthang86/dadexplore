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
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-soft sm:text-xs sm:tracking-[0.2em]">
          DAD Explore - {lang === 'vi' ? 'Đà Nẵng - Hội An - Huế' : 'Da Nang - Hoi An - Hue'}
        </p>
        <h2 className="mt-2.5 max-w-4xl text-xl font-bold leading-tight sm:text-4xl lg:text-5xl">
          {lang === 'vi' ? (
            <>
              <span className="block sm:whitespace-nowrap">Sẵn sàng khám phá miền Trung</span>
              <span className="block">như người bản địa?</span>
            </>
          ) : (
            'Ready to Explore Central Vietnam Like a Local?'
          )}
        </h2>
        <p className="mt-2.5 max-w-xl text-[13px] leading-relaxed text-ivory/85 sm:mt-3 sm:text-sm md:text-base">
          {lang === 'vi'
            ? 'Gửi ngày đi và số khách - đội ngũ gia đình chúng tôi sẽ tư vấn lịch trình riêng và báo giá rõ ràng.'
            : 'Share your dates and group size - our family-run team replies quickly with a clear private route and honest quote.'}
        </p>
        <div className="mt-5 flex flex-nowrap items-center justify-center gap-2.5 sm:mt-6 sm:gap-3">
          {onBook ? (
            <button
              type="button"
              onClick={onBook}
              className="whitespace-nowrap rounded-full bg-amber px-4 py-2 text-xs font-bold text-ink transition hover:brightness-95 sm:px-7 sm:py-3 sm:text-sm"
            >
              {t('bookNow')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' })}
              className="whitespace-nowrap rounded-full bg-amber px-4 py-2 text-xs font-bold text-ink transition hover:brightness-95 sm:px-7 sm:py-3 sm:text-sm"
            >
              {t('bookNow')}
            </button>
          )}
          <a
            href={wa(waMsg, whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap rounded-full border border-ivory/60 px-4 py-2 text-xs font-semibold text-ivory transition hover:bg-ivory/15 sm:px-7 sm:py-3 sm:text-sm"
          >
            {t('chat')}
          </a>
        </div>
      </div>
    </section>
  )
}
