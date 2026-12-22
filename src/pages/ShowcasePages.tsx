import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Breadcrumb } from '../components/Breadcrumb'
import { DropdownIcon } from '../components/DropdownIcon'
import { PressBannerCard } from '../components/PressBannerCard'
import {
  LightboxPayload,
  ReviewLightbox,
  ReviewPhotoCard,
  ReviewTextCard,
} from '../components/ReviewParts'
import { GalleryItem, galleryItems } from '../data/destinations'
import { Review } from '../data/reviews'
import { categories, Category, categoryLabelsVi } from '../data/tours'
import { useI18n } from '../lib/i18n'
import { isPressBanner, sortHighlightFirst } from '../lib/reviewHelpers'

const GALLERY_REGIONS = ['All', 'Da Nang', 'Ba Na Hills', 'Hoi An', 'Hue', 'Fleet'] as const

const REGION_LABELS_VI: Record<(typeof GALLERY_REGIONS)[number], string> = {
  All: 'Tất cả',
  'Da Nang': 'Đà Nẵng',
  'Ba Na Hills': 'Bà Nà Hills',
  'Hoi An': 'Hội An',
  Hue: 'Huế',
  Fleet: 'Đội xe',
}

const GALLERY_PER_PAGE = 12
const IMAGE_REVIEWS_PER_PAGE = 8
const TEXT_REVIEWS_PER_PAGE = 9

function Pager({
  page,
  totalPages,
  totalItems,
  onChange,
  lang,
}: {
  page: number
  totalPages: number
  totalItems: number
  onChange: (next: number) => void
  lang: 'vi' | 'en'
}) {
  if (totalPages <= 1) return null

  const pages: number[] = []
  for (let i = 1; i <= totalPages; i++) pages.push(i)

  return (
    <nav
      aria-label={lang === 'vi' ? 'Phân trang' : 'Pagination'}
      className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4"
    >
      <p className="text-xs font-medium text-ink/65">
        {lang === 'vi'
          ? `Trang ${page} / ${totalPages} (${totalItems} mục)`
          : `Page ${page} of ${totalPages} (${totalItems} items)`}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="rounded-lg border border-sand bg-white px-3 py-1.5 text-xs font-semibold text-teal-dark transition hover:border-teal hover:bg-sand/50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {lang === 'vi' ? '← Trước' : '← Prev'}
        </button>
        {pages.map(p => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`min-w-[2rem] rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              p === page
                ? 'bg-teal text-white shadow-sm'
                : 'border border-sand bg-white text-ink/80 hover:border-teal hover:text-teal-dark'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="rounded-lg border border-sand bg-white px-3 py-1.5 text-xs font-semibold text-teal-dark transition hover:border-teal hover:bg-sand/50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {lang === 'vi' ? 'Sau →' : 'Next →'}
        </button>
      </div>
    </nav>
  )
}

export function GalleryPage({ onBack }: { onBack: () => void }) {
  const { lang, t } = useI18n()
  const [region, setRegion] = useState<(typeof GALLERY_REGIONS)[number]>('All')
  const [page, setPage] = useState(1)
  const [active, setActive] = useState<GalleryItem | null>(null)

  const filtered = useMemo(
    () => (region === 'All' ? galleryItems : galleryItems.filter(i => i.region === region)),
    [region]
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / GALLERY_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice((safePage - 1) * GALLERY_PER_PAGE, safePage * GALLERY_PER_PAGE)

  useEffect(() => {
    setPage(1)
  }, [region])

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])

  const changePage = (next: number) => {
    setPage(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 md:py-12 lg:px-8">
      <Breadcrumb
        items={[
          { label: t('backHome'), onClick: onBack },
          { label: t('gallery') },
        ]}
      />

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Góc nhìn miền Trung' : 'Central Vietnam Highlights'}
        </p>
        <h1 className="mt-2 font-serif text-2xl font-bold text-teal-dark md:text-4xl">
          {t('gallery')}
        </h1>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-justify text-sm text-ink/80">{t('gallerySubtitle')}</p>
            <p className="mt-1 text-xs text-ink/60">
              {lang === 'vi'
                ? `${filtered.length} hình ảnh thực tế tại Đà Nẵng, Hội An, Huế, Bà Nà Hills và đội xe DAD Explore.`
                : `${filtered.length} real photos from Da Nang, Hoi An, Hue, Ba Na Hills, and our private fleet.`}
            </p>
          </div>

          <div className="flex w-full items-center gap-2.5 sm:w-auto sm:shrink-0">
            <label htmlFor="gallery-page-region" className="shrink-0 text-xs font-semibold uppercase tracking-wide text-teal-dark">
              {lang === 'vi' ? 'Khu vực:' : 'Region:'}
            </label>
            <div className="relative flex-1 sm:w-56">
              <select
                id="gallery-page-region"
                value={region}
                onChange={e => setRegion(e.target.value as (typeof GALLERY_REGIONS)[number])}
                className="w-full appearance-none rounded-xl border border-teal/25 bg-white px-4 py-2.5 pr-10 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              >
                {GALLERY_REGIONS.map(r => {
                  const count = r === 'All' ? galleryItems.length : galleryItems.filter(i => i.region === r).length
                  return (
                    <option key={r} value={r}>
                      {lang === 'vi' ? REGION_LABELS_VI[r] : r === 'All' ? t('all') : r} ({count})
                    </option>
                  )
                })}
              </select>
              <DropdownIcon className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
            </div>
          </div>
        </div>
      </div>

      {pageItems.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-sand bg-white p-10 text-center text-sm text-ink/70">
          {lang === 'vi' ? 'Chưa có hình ảnh trong khu vực này.' : 'No photos found for this region.'}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {pageItems.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActive(item)}
              className="group relative overflow-hidden rounded-2xl border border-sand bg-white text-left shadow-sm transition hover:border-teal hover:shadow-md"
            >
              <img
                src={item.src}
                alt={lang === 'vi' ? item.altVi : item.altEn}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/35 to-transparent p-3.5 text-xs font-medium text-ivory">
                <p className="font-semibold">{lang === 'vi' ? item.captionVi : item.captionEn}</p>
                <p className="mt-0.5 text-[11px] text-ivory/75">
                  {lang === 'vi' ? REGION_LABELS_VI[item.region] : item.region}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      <Pager
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        onChange={changePage}
        lang={lang}
      />

      {active &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/85 p-4 backdrop-blur-sm"
            onClick={() => setActive(null)}
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'vi' ? active.captionVi : active.captionEn}
          >
            <div className="max-w-4xl overflow-hidden rounded-2xl bg-ivory shadow-2xl" onClick={e => e.stopPropagation()}>
              <img
                src={active.src}
                alt={lang === 'vi' ? active.altVi : active.altEn}
                className="max-h-[80vh] w-full bg-ink object-contain"
              />
              <div className="flex items-center justify-between gap-4 px-5 py-3">
                <p className="text-sm font-semibold text-ink">
                  {lang === 'vi' ? active.captionVi : active.captionEn}
                </p>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="rounded-full border border-sand px-4 py-1 text-xs font-semibold hover:border-teal"
                >
                  {t('close')}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  )
}

export type ReviewsViewTab = 'all' | 'photos' | 'text'

export function ReviewsPage({
  reviews,
  initialTab = 'all',
  onTabChange,
  onBack,
}: {
  reviews: Review[]
  initialTab?: ReviewsViewTab
  onTabChange?: (next: ReviewsViewTab) => void
  onBack: () => void
}) {
  const { t, lang } = useI18n()
  const [tab, setTab] = useState<ReviewsViewTab>(initialTab)
  const [category, setCategory] = useState<'All' | Category>('All')
  const [starFilter, setStarFilter] = useState<'all' | '5' | '4' | '3' | '2' | '1'>('all')
  const [photoPage, setPhotoPage] = useState(1)
  const [textPage, setTextPage] = useState(1)
  const [lightbox, setLightbox] = useState<LightboxPayload | null>(null)

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  const selectTab = (next: ReviewsViewTab) => {
    setTab(next)
    onTabChange?.(next)
  }

  useEffect(() => {
    setPhotoPage(1)
    setTextPage(1)
  }, [category, starFilter, tab])

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  const filtered = useMemo(() => {
    return reviews.filter(r => {
      if (category !== 'All' && r.category !== category) return false
      if (starFilter !== 'all') {
        const rating = Math.min(5, Math.max(1, Math.round(r.rating || 5)))
        if (rating !== Number(starFilter)) return false
      }
      return true
    })
  }, [reviews, category, starFilter])

  const imageReviews = useMemo(
    () => sortHighlightFirst(filtered.filter(r => Boolean(r.imageUrl))),
    [filtered]
  )
  const featuredPressReviews = useMemo(
    () => imageReviews.filter(isPressBanner),
    [imageReviews]
  )
  const gridImageReviews = useMemo(
    () => imageReviews.filter(r => !isPressBanner(r)),
    [imageReviews]
  )
  const textReviews = useMemo(
    () => sortHighlightFirst(filtered.filter(r => !r.imageUrl)),
    [filtered]
  )

  const photoTotalPages = Math.max(1, Math.ceil(gridImageReviews.length / IMAGE_REVIEWS_PER_PAGE))
  const safePhotoPage = Math.min(photoPage, photoTotalPages)
  const visiblePhotos = gridImageReviews.slice(
    (safePhotoPage - 1) * IMAGE_REVIEWS_PER_PAGE,
    safePhotoPage * IMAGE_REVIEWS_PER_PAGE
  )

  const textTotalPages = Math.max(1, Math.ceil(textReviews.length / TEXT_REVIEWS_PER_PAGE))
  const safeTextPage = Math.min(textPage, textTotalPages)
  const visibleText = textReviews.slice(
    (safeTextPage - 1) * TEXT_REVIEWS_PER_PAGE,
    safeTextPage * TEXT_REVIEWS_PER_PAGE
  )

  const countByStar = (s: number) =>
    reviews.filter(r => {
      if (category !== 'All' && r.category !== category) return false
      if (tab === 'photos' && !r.imageUrl) return false
      if (tab === 'text' && r.imageUrl) return false
      return Math.min(5, Math.max(1, Math.round(r.rating || 5))) === s
    }).length

  const showPhotos = tab === 'all' || tab === 'photos'
  const showText = tab === 'all' || tab === 'text'

  const pageTitle =
    tab === 'photos'
      ? lang === 'vi'
        ? 'Hình ảnh & Báo chí thực tế'
        : 'Guest Photos & Press'
      : tab === 'text'
        ? lang === 'vi'
          ? 'Nhận xét từ khách hàng'
          : 'Guest Reviews'
        : t('readFeel')

  const pageSubtitle =
    tab === 'photos'
      ? lang === 'vi'
        ? 'Tổng hợp bài báo, ảnh chụp màn hình phản hồi thật và khoảnh khắc từ khách hàng đã đi cùng DAD Explore.'
        : 'Press features, verified message screenshots, and real moments shared by guests who traveled with DAD Explore.'
      : t('reviewsIntro')

  const breadcrumbItems =
    tab === 'all'
      ? [
          { label: t('backHome'), onClick: onBack },
          { label: t('reviews') },
        ]
      : [
          { label: t('backHome'), onClick: onBack },
          { label: t('reviews'), onClick: () => selectTab('all') },
          { label: pageTitle },
        ]

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 md:py-12 lg:px-8">
      <Breadcrumb items={breadcrumbItems} />

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Cảm nhận du khách' : 'Guest Testimonials'}
        </p>
        <h1 className="mt-2 font-serif text-2xl font-bold text-teal-dark md:text-4xl">
          {pageTitle}
        </h1>
        <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75">{pageSubtitle}</p>
      </div>

      {/* Filters Bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-sand bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', vi: 'Tất cả', en: 'All', count: filtered.length },
              { id: 'photos', vi: 'Hình ảnh & Báo chí thực tế', en: 'Guest Photos & Press', count: imageReviews.length },
              { id: 'text', vi: 'Nhận xét từ khách hàng', en: 'Guest Reviews', count: textReviews.length },
            ] as const
          ).map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === item.id
                  ? 'bg-teal text-white shadow-sm'
                  : 'border border-sand bg-ivory text-ink/80 hover:border-teal hover:text-teal-dark'
              }`}
            >
              {lang === 'vi' ? item.vi : item.en} ({item.count})
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative sm:w-52">
            <select
              aria-label={lang === 'vi' ? 'Lọc theo danh mục' : 'Filter by category'}
              value={category}
              onChange={e => setCategory(e.target.value as 'All' | Category)}
              className="w-full appearance-none rounded-xl border border-teal/25 bg-ivory/40 px-4 py-2 pr-9 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              {(['All', ...categories] as const).map(c => {
                const label = c === 'All' ? (lang === 'vi' ? 'Tất cả danh mục' : 'All categories') : lang === 'vi' ? categoryLabelsVi[c] : c
                const count = c === 'All' ? reviews.length : reviews.filter(r => r.category === c).length
                return (
                  <option key={c} value={c}>
                    {label} ({count})
                  </option>
                )
              })}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
          </div>

          <div className="relative sm:w-44">
            <select
              aria-label={lang === 'vi' ? 'Lọc theo số sao' : 'Filter by stars'}
              value={starFilter}
              onChange={e => setStarFilter(e.target.value as typeof starFilter)}
              className="w-full appearance-none rounded-xl border border-teal/25 bg-ivory/40 px-4 py-2 pr-9 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              <option value="all">{lang === 'vi' ? 'Tất cả số sao' : 'All ratings'}</option>
              {[5, 4, 3, 2, 1].map(s => (
                <option key={s} value={String(s)}>
                  {s} {lang === 'vi' ? 'sao' : s === 1 ? 'star' : 'stars'} ({countByStar(s)})
                </option>
              ))}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
          </div>
        </div>
      </div>

      {showPhotos && (
        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-bold text-ink">
              {lang === 'vi' ? 'Hình ảnh & Báo chí thực tế' : 'Guest Photos & Press'}
            </h2>
            <span className="text-xs font-semibold text-ink/60">{imageReviews.length}</span>
          </div>
          {featuredPressReviews.length === 0 && visiblePhotos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand bg-white p-8 text-center text-sm text-ink/70">
              {lang === 'vi' ? 'Không có hình ảnh phù hợp với bộ lọc.' : 'No photo reviews match your filter.'}
            </div>
          ) : (
            <>
              {safePhotoPage === 1 && featuredPressReviews.length > 0 && (
                <div className="mb-5 space-y-4">
                  {featuredPressReviews.map(r => (
                    <PressBannerCard key={r.id} review={r} lang={lang} onZoom={setLightbox} />
                  ))}
                </div>
              )}
              {visiblePhotos.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {visiblePhotos.map(r => (
                    <ReviewPhotoCard key={r.id} review={r} lang={lang} onZoom={setLightbox} />
                  ))}
                </div>
              )}
              <Pager
                page={safePhotoPage}
                totalPages={photoTotalPages}
                totalItems={gridImageReviews.length}
                onChange={next => {
                  setPhotoPage(next)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                lang={lang}
              />
            </>
          )}
        </div>
      )}

      {showText && (
        <div className={showPhotos ? 'mt-10' : 'mt-8'}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-bold text-ink">
              {lang === 'vi' ? 'Nhận xét từ khách hàng' : 'Guest Reviews'}
            </h2>
            <span className="text-xs font-semibold text-ink/60">{textReviews.length}</span>
          </div>
          {visibleText.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand bg-white p-8 text-center text-sm text-ink/70">
              {lang === 'vi' ? 'Không có nhận xét phù hợp với bộ lọc.' : 'No guest reviews match your filter.'}
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
                {visibleText.map(r => (
                  <ReviewTextCard key={r.id} review={r} lang={lang} />
                ))}
              </div>
              <Pager
                page={safeTextPage}
                totalPages={textTotalPages}
                totalItems={textReviews.length}
                onChange={next => {
                  setTextPage(next)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                lang={lang}
              />
            </>
          )}
        </div>
      )}

      {lightbox && (
        <ReviewLightbox
          lightbox={lightbox}
          closeLabel={t('close')}
          onClose={() => setLightbox(null)}
        />
      )}
    </section>
  )
}
