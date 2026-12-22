import { SITE } from '../config'
import { useI18n } from '../lib/i18n'
import type { PressMediaItem } from '../lib/types'

interface PressMediaProps {
  items?: PressMediaItem[]
  settings?: Record<string, string>
}

export default function PressMedia({ items, settings }: PressMediaProps) {
  const { lang } = useI18n()
  const socialLinks: Record<string, string> = {
    Facebook: settings?.social_facebook || SITE.social.Facebook,
    Instagram: settings?.social_instagram || SITE.social.Instagram,
    TikTok: settings?.social_tiktok || SITE.social.TikTok,
  }
  const published = (items ?? []).filter(i => i.published)

  return (
    <section className="mx-auto w-full max-w-[1440px] overflow-x-clip px-4 sm:px-6 lg:px-8 py-8 md:py-10">
      <div className="rounded-2xl border border-sand bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
              {lang === 'vi' ? 'Báo chí & Kênh chính thức' : 'Press, Media & Official Channels'}
            </p>
            <h2 className="mt-2 font-serif text-2xl font-bold text-ink">
              {lang === 'vi'
                ? 'Kết nối câu chuyện du lịch cùng DAD Explore'
                : 'Follow Our Local Notes & Media Updates'}
            </h2>
            <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75">
              {lang === 'vi'
                ? 'Chúng tôi chia sẻ mẹo đi lại thực tế, giờ ngắm cảnh đẹp và lịch trình riêng qua các kênh chính thức. Quản trị viên có thể cập nhật bài báo và tài liệu truyền thông xác thực trong mục Quản trị CMS.'
                : 'We share honest travel tips, weather updates, and route notes across our official channels. Verified press features and blog stories can be published directly inside the Admin CMS.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {Object.entries(socialLinks).map(([name, url]) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-sand bg-ivory px-4 py-2 text-sm font-semibold text-ink transition hover:border-teal hover:text-teal"
              >
                {name}
              </a>
            ))}
          </div>
        </div>

        {published.length > 0 && (
          <div className="mt-5 grid gap-4 border-t border-sand pt-5 sm:grid-cols-2 lg:grid-cols-3">
            {published.map(item => (
              <article key={item.id} className="rounded-xl border border-sand/80 bg-ivory/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-teal-dark">
                  {item.outlet} {item.publishedDate ? `- ${item.publishedDate}` : ''}
                </p>
                <h3 className="mt-1 font-serif text-base font-bold text-ink">
                  {lang === 'vi' ? item.titleVi : item.titleEn}
                </h3>
                {(lang === 'vi' ? item.summaryVi : item.summaryEn) && (
                  <p className="mt-1.5 text-justify text-xs leading-relaxed text-ink/75">
                    {lang === 'vi' ? item.summaryVi : item.summaryEn}
                  </p>
                )}
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-xs font-semibold text-teal hover:underline"
                  >
                    {lang === 'vi' ? 'Đọc bài viết →' : 'Read feature →'}
                  </a>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
