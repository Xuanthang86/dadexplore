import { FaqItem } from '../data/faqs'
import { useI18n } from '../lib/i18n'

interface FaqProps {
  items: FaqItem[]
  onNavigate?: (path: string, hash?: string) => void
}

const PREVIEW_LIMIT = 4

export default function Faq({ items, onNavigate }: FaqProps) {
  const { lang, t } = useI18n()
  const previewItems = items.slice(0, PREVIEW_LIMIT)
  const hasMore = items.length > PREVIEW_LIMIT

  return (
    <section id="faq" className="mx-auto w-full max-w-4xl overflow-x-clip px-4 py-8 md:py-12">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Câu hỏi thường gặp' : 'Common Questions'}
        </p>
        <h2 className="mt-2 text-2xl font-bold text-ink md:text-4xl">{t('faq')}</h2>
        <p className="mt-2 text-sm text-ink/75">
          {lang === 'vi'
            ? 'Tóm tắt các câu hỏi được quan tâm nhất trước khi đặt tour và xe riêng.'
            : 'Quick answers to the most common questions before booking your private tour or car.'}
        </p>
      </div>

      <div className="mt-5 divide-y divide-sand overflow-hidden rounded-2xl border border-sand bg-white shadow-sm">
        {previewItems.map(item => (
          <details key={item.id} className="group px-5 py-3.5 transition open:bg-sand/25">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink sm:text-base">
              <span>{lang === 'vi' ? item.qVi : item.qEn}</span>
              <span className="shrink-0 text-xl font-normal text-teal transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-2 text-justify text-sm leading-relaxed text-ink/80">
              {lang === 'vi' ? item.aVi : item.aEn}
            </p>
          </details>
        ))}
      </div>

      {hasMore && (
        <div className="mt-5 text-center">
          <a
            href="/faq"
            onClick={e => {
              if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
              e.preventDefault()
              onNavigate('/faq')
            }}
            className="inline-flex items-center gap-2 rounded-full border border-teal bg-white px-5 py-2 text-sm font-semibold text-teal transition hover:bg-teal hover:text-white"
          >
            <span>
              {lang === 'vi'
                ? `Xem tất cả ${items.length} câu hỏi thường gặp`
                : `View all ${items.length} FAQs`}
            </span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      )}
    </section>
  )
}
