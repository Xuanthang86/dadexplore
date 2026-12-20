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

export default function BlogPage({
  posts,
  activeSlug,
  onBack,
  onOpenPost,
  onBackToList,
  onPlanTrip,
}: BlogPageProps) {
  const { lang } = useI18n()
  const activePost = activeSlug ? posts.find(p => p.slug === activeSlug) : null

  if (activeSlug && activePost) {
    const title = lang === 'vi' ? activePost.titleVi || activePost.titleEn : activePost.titleEn
    const body = lang === 'vi' ? activePost.contentVi || activePost.contentEn : activePost.contentEn
    const excerpt = lang === 'vi' ? activePost.excerptVi || activePost.excerptEn : activePost.excerptEn
    const paragraphs = body.split(/\n{2,}/).map(p => p.trim()).filter(Boolean)

    return (
      <article className="mx-auto max-w-3xl px-4 py-8 md:py-12">
        <button
          type="button"
          onClick={onBackToList}
          className="mb-4 text-sm font-semibold text-teal hover:text-teal-dark"
        >
          ← {lang === 'vi' ? 'Quay lại Cẩm nang' : 'Back to Travel Guide'}
        </button>

        {activePost.category && (
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
            {activePost.category}
          </p>
        )}
        <h1 className="mt-2 text-3xl font-bold leading-tight text-ink md:text-4xl">{title}</h1>
        {activePost.publishedAt && (
          <p className="mt-2 text-xs text-ink/60">{activePost.publishedAt}</p>
        )}
        {activePost.coverImage && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-sand bg-sand">
            <img
              src={activePost.coverImage}
              alt={title}
              className="aspect-[16/9] w-full object-cover"
            />
          </div>
        )}
        {excerpt && (
          <p className="mt-5 text-justify text-base font-medium leading-relaxed text-ink/85">
            {excerpt}
          </p>
        )}
        <div className="mt-5 space-y-4 text-justify text-sm leading-relaxed text-ink/90 md:text-base">
          {paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-sand bg-sand/60 p-6 text-center">
          <p className="font-serif text-xl font-bold text-ink">
            {lang === 'vi'
              ? 'Cần xe riêng hoặc hướng dẫn viên cho lịch trình này?'
              : 'Need a private car or local guide for this route?'}
          </p>
          <button
            type="button"
            onClick={onPlanTrip}
            className="mt-4 rounded-full bg-teal px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-dark"
          >
            {lang === 'vi' ? 'Đặt lịch trình riêng' : 'Plan Your Private Trip'}
          </button>
        </div>
      </article>
    )
  }

  if (activeSlug && !activePost) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">404</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-ink">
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
    <section className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 text-sm font-semibold text-teal hover:text-teal-dark"
      >
        ← {lang === 'vi' ? 'Về trang chủ' : 'Back to Home'}
      </button>

      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Cẩm nang miền Trung' : 'Central Vietnam Travel Guide'}
        </p>
        <h1 className="mt-2 text-3xl font-bold text-ink md:text-4xl">
          {lang === 'vi' ? 'Kinh nghiệm du lịch Đà Nẵng, Hội An & Huế' : 'Stories & Local Tips'}
        </h1>
        <p className="mt-2 text-justify text-sm leading-relaxed text-ink/80">
          {lang === 'vi'
            ? 'Ghi chú thực tế từ đội ngũ bản địa về thời tiết, lịch trình gợi ý, ẩm thực và mẹo di chuyển tiết kiệm.'
            : 'Practical notes from our local team covering seasons, smart routes, food stops, and private transport tips.'}
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-sand bg-white p-8 text-center">
          <p className="text-sm text-ink/75">
            {lang === 'vi'
              ? 'Chưa có bài viết cẩm nang nào được xuất bản. Khi bạn thêm bài trong Admin CMS, nội dung sẽ hiển thị tại đây.'
              : 'No travel guide articles are published yet. Publish articles in Admin CMS and they will appear here.'}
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
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map(post => {
            const title = lang === 'vi' ? post.titleVi || post.titleEn : post.titleEn
            const excerpt = lang === 'vi' ? post.excerptVi || post.excerptEn : post.excerptEn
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
                      alt={title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  {post.category && (
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-dark">
                      {post.category}
                    </span>
                  )}
                  <h2 className="mt-1 font-serif text-lg font-bold text-ink">{title}</h2>
                  {excerpt && (
                    <p className="mt-2 text-justify text-xs leading-relaxed text-ink/75">
                      {excerpt}
                    </p>
                  )}
                  <span className="mt-auto pt-3 text-xs font-semibold text-teal group-hover:underline">
                    {lang === 'vi' ? 'Đọc bài viết →' : 'Read article →'}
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
