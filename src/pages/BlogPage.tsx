import { useMemo, useState } from 'react'
import { Breadcrumb } from '../components/Breadcrumb'
import { SelectField } from '../components/DropdownIcon'
import { useI18n } from '../lib/i18n'
import type { BlogPost } from '../lib/types'

interface BlogPageProps {
  posts: BlogPost[]
  activeSlug?: string
  onBack: () => void
  onOpenPost: (slug: string) => void
  onBackToList: () => void
  onPlanTrip: () => void
}

const BLOG_CATEGORY_MAP: Record<string, { vi: string; en: string }> = {
  itineraries: { vi: 'Lịch trình', en: 'Itineraries' },
  'lịch trình': { vi: 'Lịch trình', en: 'Itineraries' },
  'local tips': { vi: 'Kinh nghiệm bản địa', en: 'Local Tips' },
  'kinh nghiệm bản địa': { vi: 'Kinh nghiệm bản địa', en: 'Local Tips' },
  routes: { vi: 'Cung đường', en: 'Routes' },
  'cung đường': { vi: 'Cung đường', en: 'Routes' },
  destinations: { vi: 'Điểm đến', en: 'Destinations' },
  'điểm đến': { vi: 'Điểm đến', en: 'Destinations' },
  'travel guide': { vi: 'Cẩm nang du lịch', en: 'Travel Guide' },
  'cẩm nang du lịch': { vi: 'Cẩm nang du lịch', en: 'Travel Guide' },
  food: { vi: 'Ẩm thực', en: 'Food' },
  'ẩm thực': { vi: 'Ẩm thực', en: 'Food' },
}

function formatBlogCategory(raw: string, lang: 'vi' | 'en'): string {
  const key = (raw || '').trim().toLowerCase()
  return BLOG_CATEGORY_MAP[key]?.[lang] ?? raw
}

function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(2, Math.round(words / 200))
}

export default function BlogPage({
  posts,
  activeSlug,
  onBack,
  onOpenPost,
  onBackToList,
  onPlanTrip,
}: BlogPageProps) {
  const { lang } = useI18n()
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const activePost = activeSlug ? posts.find(p => p.slug === activeSlug) : null

  const categories = useMemo(
    () => Array.from(new Set(posts.map(p => p.category).filter(Boolean))),
    [posts]
  )

  const filteredPosts = useMemo(
    () => (selectedCategory === 'All' ? posts : posts.filter(p => p.category === selectedCategory)),
    [posts, selectedCategory]
  )

  if (activeSlug && activePost) {
    const title = lang === 'vi' ? activePost.titleVi || activePost.titleEn : activePost.titleEn
    const body = lang === 'vi' ? activePost.contentVi || activePost.contentEn : activePost.contentEn
    const excerpt = lang === 'vi' ? activePost.excerptVi || activePost.excerptEn : activePost.excerptEn
    const paragraphs = body.split(/\n{2,}/).map(p => p.trim()).filter(Boolean)
    const minutes = estimateReadMinutes(body)
    const related = posts.filter(p => p.id !== activePost.id).slice(0, 4)

    return (
      <article className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 md:py-12 lg:px-8">
        <Breadcrumb
          items={[
            { label: lang === 'vi' ? 'Trang chủ' : 'Home', onClick: onBack },
            { label: lang === 'vi' ? 'Cẩm nang' : 'Travel Guide', onClick: onBackToList },
            { label: title },
          ]}
        />

        <div className="max-w-5xl">
          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            {activePost.category && (
              <span className="rounded-full bg-amber-soft px-3 py-1 font-semibold uppercase tracking-wide text-teal-dark">
                {formatBlogCategory(activePost.category, lang)}
              </span>
            )}
            {activePost.publishedAt && (
              <span className="text-ink/65">{activePost.publishedAt}</span>
            )}
            <span className="text-ink/65">
              - {minutes} {lang === 'vi' ? 'phút đọc' : 'min read'}
            </span>
          </div>

          <h1 className="mt-3 font-serif text-2xl font-bold leading-tight text-ink sm:text-4xl lg:text-[2.75rem]">
            {title}
          </h1>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Main article content */}
          <div className="min-w-0 lg:col-span-8">
            {activePost.coverImage && (
              <div className="overflow-hidden rounded-2xl border border-sand bg-sand shadow-sm">
                <img
                  src={activePost.coverImage}
                  alt={activePost.coverAlt || title}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            )}

            {excerpt && (
              <p className="mt-6 border-l-4 border-amber pl-5 text-justify text-base font-medium leading-relaxed text-ink/90 sm:text-lg">
                {excerpt}
              </p>
            )}

            <div className="mt-6 space-y-5 text-justify text-base leading-[1.8] text-ink/90 sm:text-[17px]">
              {paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className={
                    p.length < 70 && !p.endsWith('.')
                      ? 'pt-3 font-serif text-2xl font-bold text-teal-dark'
                      : ''
                  }
                >
                  {p}
                </p>
              ))}
            </div>

            <div className="mt-10 rounded-2xl border border-sand bg-sand/60 p-6 text-center sm:p-8 lg:hidden">
              <p className="font-serif text-xl font-bold text-ink">
                {lang === 'vi'
                  ? 'Cần xe riêng hoặc hướng dẫn viên cho lịch trình này?'
                  : 'Need a private car or local guide for this route?'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={onPlanTrip}
                  className="rounded-full bg-teal px-6 py-2.5 text-sm font-bold text-white transition hover:bg-teal-dark"
                >
                  {lang === 'vi' ? 'Đặt lịch trình riêng' : 'Plan Your Private Trip'}
                </button>
                <button
                  type="button"
                  onClick={onBackToList}
                  className="rounded-full border border-teal bg-white px-5 py-2.5 text-sm font-semibold text-teal transition hover:bg-teal hover:text-white"
                >
                  {lang === 'vi' ? 'Xem bài viết khác' : 'More Articles'}
                </button>
              </div>
            </div>
          </div>

          {/* Sticky sidebar for balanced laptop/desktop layout */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="lg:sticky lg:top-24 lg:space-y-6">
              <div className="hidden rounded-2xl border border-sand bg-white p-6 shadow-sm lg:block">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-dark">
                  DAD Explore
                </p>
                <h2 className="mt-2 font-serif text-2xl font-bold leading-snug text-ink">
                  {lang === 'vi'
                    ? 'Cần xe riêng hoặc hướng dẫn viên?'
                    : 'Need a private car or local guide?'}
                </h2>
                <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75">
                  {lang === 'vi'
                    ? 'Đội ngũ bản địa tại Đà Nẵng hỗ trợ xe 4-7-9-16 chỗ đón trả tận nơi và linh hoạt theo lịch trình của bạn.'
                    : 'Our local team in Da Nang arranges private 4-7-9-16 seat vehicles tailored to your itinerary.'}
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={onPlanTrip}
                    className="w-full rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-dark"
                  >
                    {lang === 'vi' ? 'Đặt lịch trình riêng' : 'Plan Your Private Trip'}
                  </button>
                  <button
                    type="button"
                    onClick={onBackToList}
                    className="w-full rounded-full border border-teal bg-white px-5 py-2.5 text-sm font-semibold text-teal transition hover:bg-teal hover:text-white"
                  >
                    {lang === 'vi' ? 'Xem tất cả bài viết' : 'More Articles'}
                  </button>
                </div>
              </div>

              {related.length > 0 && (
                <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm sm:p-6">
                  <h2 className="font-serif text-xl font-bold text-ink">
                    {lang === 'vi' ? 'Bài viết liên quan' : 'Related Guides'}
                  </h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                    {related.map(item => {
                      const rTitle = lang === 'vi' ? item.titleVi || item.titleEn : item.titleEn
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onOpenPost(item.slug)}
                          className="group flex items-start gap-3.5 rounded-xl border border-sand/80 bg-ivory/60 p-2.5 text-left transition hover:border-teal hover:bg-white"
                        >
                          {item.coverImage && (
                            <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-sand">
                              <img
                                src={item.coverImage}
                                alt={rTitle}
                                loading="lazy"
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                              />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            {item.category && (
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-dark">
                                {formatBlogCategory(item.category, lang)}
                              </span>
                            )}
                            <p className="mt-0.5 line-clamp-2 font-serif text-sm font-bold leading-snug text-ink group-hover:text-teal">
                              {rTitle}
                            </p>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </article>
    )
  }

  if (activeSlug && !activePost) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">404</p>
        <h1 className="mt-2 font-serif text-2xl font-bold text-ink md:text-3xl">
          {lang === 'vi' ? 'Không tìm thấy bài viết' : 'Article not found'}
        </h1>
        <p className="mt-2 text-sm text-ink/75">
          {lang === 'vi'
            ? 'Bài viết này có thể đã được gỡ xuống hoặc đổi đường dẫn.'
            : 'This travel guide article may have been unpublished or moved.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onBackToList}
            className="rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-dark"
          >
            {lang === 'vi' ? 'Xem tất cả bài viết' : 'Browse all articles'}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="rounded-full border border-sand bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:border-teal"
          >
            {lang === 'vi' ? 'Về trang chủ' : 'Back to Home'}
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 md:py-12 lg:px-8">
      <Breadcrumb
        items={[
          { label: lang === 'vi' ? 'Trang chủ' : 'Home', onClick: onBack },
          { label: lang === 'vi' ? 'Cẩm nang' : 'Travel Guide' },
        ]}
      />

      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Cẩm nang miền Trung' : 'Central Vietnam Travel Guide'}
        </p>
        <h1 className="mt-2 font-serif text-2xl font-bold text-ink md:text-4xl">
          {lang === 'vi' ? 'Kinh nghiệm du lịch Đà Nẵng, Hội An & Huế' : 'Stories & Local Tips'}
        </h1>
        <p className="mt-2 text-justify text-base leading-relaxed text-ink/80">
          {lang === 'vi'
            ? 'Ghi chú thực tế từ đội ngũ bản địa về thời tiết, lịch trình gợi ý, ẩm thực và mẹo di chuyển tiết kiệm.'
            : 'Practical notes from our local team covering seasons, smart routes, food stops, and private transport tips.'}
        </p>
      </div>

      {categories.length > 1 && (
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <label htmlFor="blog-category-select" className="text-xs font-bold uppercase tracking-wide text-teal-dark">
            {lang === 'vi' ? 'Danh mục:' : 'Category:'}
          </label>
          <SelectField
            id="blog-category-select"
            wrapperClassName="w-full sm:w-64"
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="w-full rounded-xl border border-teal/25 bg-white px-4 py-2 pr-9 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          >
            <option value="All">
              {lang === 'vi' ? 'Tất cả' : 'All'} ({posts.length})
            </option>
            {categories.map(cat => {
              const count = posts.filter(p => p.category === cat).length
              return (
                <option key={cat} value={cat}>
                  {formatBlogCategory(cat, lang)} ({count})
                </option>
              )
            })}
          </SelectField>
        </div>
      )}

      {filteredPosts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-sand bg-white p-8 text-center">
          <p className="text-sm text-ink/75">
            {lang === 'vi'
              ? 'Chưa có bài viết cẩm nang nào được xuất bản trong mục này.'
              : 'No travel guide articles are published in this category yet.'}
          </p>
          <button
            type="button"
            onClick={onPlanTrip}
            className="mt-4 rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-dark"
          >
            {lang === 'vi' ? 'Tư vấn lịch trình ngay' : 'Build Your Trip Now'}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.map(post => {
            const title = lang === 'vi' ? post.titleVi || post.titleEn : post.titleEn
            const excerpt = lang === 'vi' ? post.excerptVi || post.excerptEn : post.excerptEn
            const minutes = estimateReadMinutes(lang === 'vi' ? post.contentVi || post.contentEn : post.contentEn)
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenPost(post.slug)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-sand bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                {post.coverImage && (
                  <div className="aspect-[16/10] w-full overflow-hidden bg-sand">
                    <img
                      src={post.coverImage}
                      alt={post.coverAlt || title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    {post.category && (
                      <span className="font-semibold uppercase tracking-wide text-teal-dark">
                        {formatBlogCategory(post.category, lang)}
                      </span>
                    )}
                    <span className="text-ink/55">
                      {minutes} {lang === 'vi' ? 'phút đọc' : 'min read'}
                    </span>
                  </div>
                  <h2 className="mt-2 font-serif text-xl font-bold leading-snug text-ink group-hover:text-teal">
                    {title}
                  </h2>
                  {excerpt && (
                    <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75">
                      {excerpt}
                    </p>
                  )}
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-teal transition group-hover:text-teal-dark">
                    <span>{lang === 'vi' ? 'Đọc bài viết' : 'Read article'}</span>
                    <svg className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14" />
                      <path d="M12 5l7 7-7 7" />
                    </svg>
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
