import { SITE } from '../config'
import { useI18n } from '../lib/i18n'

export default function PressMedia() {
  const { lang } = useI18n()

  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-sand bg-white p-6 md:p-8">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
            {lang === 'vi' ? 'Báo chí & Kênh chính thức' : 'Press, Media & Official Channels'}
          </p>
          <h2 className="mt-2 font-serif text-2xl font-bold text-ink">
            {lang === 'vi'
              ? 'Kết nối câu chuyện du lịch cùng DAD Explore'
              : 'Follow Our Local Notes & Media Updates'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/75">
            {lang === 'vi'
              ? 'Chúng tôi chia sẻ mẹo đi lại thực tế, giờ ngắm cảnh đẹp và lịch trình riêng qua các kênh chính thức. Quản trị viên có thể cập nhật bài báo/tài liệu truyền thông xác thực trong mục Admin CMS.'
              : 'We share honest travel tips, weather updates, and route notes across our official channels. Verified press features and blog stories can be published directly inside the Admin CMS.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {Object.entries(SITE.social).map(([name, url]) => (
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
    </section>
  )
}
