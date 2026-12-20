import { FaqItem } from '../data/faqs'
import { useI18n } from '../lib/i18n'

interface FaqProps {
  items: FaqItem[]
}

export default function Faq({ items }: FaqProps) {
  const { lang, t } = useI18n()

  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Câu hỏi thường gặp' : 'Common Questions'}
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">{t('faq')}</h2>
        <p className="mt-2 text-sm text-ink/75">
          {lang === 'vi'
            ? 'Giải đáp về hủy chuyến, thanh toán, đặt cọc, trẻ em, ẩm thực Halal, điểm đón và thời tiết.'
            : 'Clear answers about cancellations, payments, deposits, children, Halal food, pickups, private cars, and weather.'}
        </p>
      </div>

      <div className="mt-5 space-y-2.5">
        {items.map(item => (
          <details
            key={item.id}
            className="group rounded-2xl border border-sand bg-white p-4 shadow-sm open:border-teal/50"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
              <span>{lang === 'vi' ? item.qVi : item.qEn}</span>
              <span className="shrink-0 text-xl font-normal text-teal transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-2.5 text-justify text-sm leading-relaxed text-ink/80">
              {lang === 'vi' ? item.aVi : item.aEn}
            </p>
          </details>
        ))}
      </div>
    </section>
  )
}
