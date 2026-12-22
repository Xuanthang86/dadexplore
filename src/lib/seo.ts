import { SITE } from '../config'
import { FaqItem } from '../data/faqs'
import { PolicyKind } from '../components/LegalPages'
import { getResolvedPolicy } from '../data/policies'
import { getLocalizedStops, Tour } from '../data/tours'
import { resolveCanonicalOrigin } from './share'
import type { BlogPost } from './types'

export const POLICY_ROUTES: Record<string, PolicyKind> = {
  '/privacy': 'privacy',
  '/terms': 'terms',
  '/cancellation': 'cancellation',
  '/payment': 'payment',
  '/refund': 'refund',
  '/booking-policy': 'booking',
}

const NOINDEX_ROUTES = new Set(['/admin', '/login', '/dang-nhap', '/track-booking'])

export function isNoIndexRoute(path: string): boolean {
  return NOINDEX_ROUTES.has(path) || path.startsWith('/admin/')
}

export interface RouteSeoMeta {
  title: string
  description: string
  ogType: 'website' | 'article'
  robots: string
}

export function resolveRouteMeta(params: {
  path: string
  lang: 'en' | 'vi'
  activeTour: Tour | null
  activeBlogSlug: string | null
  liveBlogs: BlogPost[]
  liveSettings: Record<string, string>
}): RouteSeoMeta {
  const { path, lang, activeTour, activeBlogSlug, liveBlogs, liveSettings } = params
  let title =
    lang === 'vi'
      ? liveSettings.default_seo_title_vi || 'DAD Explore - Tour riêng tại Đà Nẵng, Hội An & Huế'
      : liveSettings.default_seo_title || 'DAD Explore - Private Tours in Da Nang, Hoi An & Hue'
  let description =
    lang === 'vi'
      ? liveSettings.default_seo_description_vi ||
        'Đặt tour và xe riêng 4-16 chỗ cùng hướng dẫn viên tiếng Anh tại Đà Nẵng, Bà Nà Hills, Hội An và Huế. Giá rõ ràng, báo giá nhanh qua WhatsApp.'
      : liveSettings.default_seo_description ||
        'Book private tours and cars (4-16 seats) with English-speaking local guides across Da Nang, Ba Na Hills, Hoi An, and Hue.'
  let ogType: 'website' | 'article' = 'website'

  if (activeTour) {
    title =
      lang === 'vi'
        ? `${activeTour.nameVi} | DAD Explore`
        : activeTour.seo?.title || `${activeTour.name} | DAD Explore`
    description = lang === 'vi' ? activeTour.summaryVi : activeTour.seo?.description || activeTour.summary
  } else if (path === '/tours') {
    title =
      lang === 'vi'
        ? 'Danh mục tour riêng Đà Nẵng, Hội An & Huế | DAD Explore'
        : 'Private Tours Catalog - Da Nang, Hoi An & Hue | DAD Explore'
    description =
      lang === 'vi'
        ? 'Khám phá tất cả tour riêng bằng xe 4-16 chỗ tại Đà Nẵng, Bà Nà Hills, Hội An và Huế với lịch trình linh hoạt và giá công khai.'
        : 'Explore all private 4-16 seat tours across Da Nang, Ba Na Hills, Hoi An, and Hue with flexible itineraries and transparent pricing.'
  } else if (path === '/cars') {
    title =
      lang === 'vi'
        ? 'Xe riêng 4-16 chỗ & Đưa đón sân bay DAD | DAD Explore'
        : 'Private Cars (4-16 Seats) & DAD Airport Transfer | DAD Explore'
    description =
      lang === 'vi'
        ? 'Đội xe riêng 4, 7, 9, 16 chỗ đời mới phục vụ đón tiễn sân bay Đà Nẵng (DAD) và di chuyển Đà Nẵng - Hội An - Huế.'
        : 'Clean 4, 7, 9, and 16-seat private cars for Da Nang Airport (DAD) transfers and hotel rides between Da Nang, Hoi An, and Hue.'
  } else if (path === '/about') {
    title = lang === 'vi' ? 'Về chúng tôi | DAD Explore' : 'About Us | DAD Explore Travel and Tours'
    description =
      lang === 'vi'
        ? 'Câu chuyện thương hiệu gia đình của Hoàng Ngô và đội ngũ tài xế, hướng dẫn viên địa phương tại Đà Nẵng.'
        : 'Meet Hoang Ngo and our family-run team of local drivers and English-speaking guides in Da Nang.'
  } else if (path === '/faq') {
    title = lang === 'vi' ? 'Câu hỏi thường gặp | DAD Explore' : 'Frequently Asked Questions | DAD Explore'
    description =
      lang === 'vi'
        ? 'Giải đáp chi tiết về đặt tour, xe riêng 4-16 chỗ, đón sân bay DAD, thanh toán và chính sách hủy chuyến.'
        : 'Answers about booking private tours, 4-16 seat cars, DAD airport pickups, payments, and cancellations.'
  } else if (path === '/contact') {
    title = lang === 'vi' ? 'Liên hệ | DAD Explore' : 'Contact | DAD Explore Travel and Tours'
    description =
      lang === 'vi'
        ? 'Liên hệ đội ngũ gia đình DAD Explore tại Đà Nẵng qua WhatsApp hoặc email để đặt tour và xe riêng 4-16 chỗ.'
        : 'Reach Hoang Ngo family-run team in Da Nang on WhatsApp or email for private tours and cars (4-7-9-16 seats).'
  } else if (path === '/track-booking') {
    title = lang === 'vi' ? 'Tra cứu đặt chỗ | DAD Explore' : 'Track Booking | DAD Explore'
  } else if (activeBlogSlug !== null) {
    const post = activeBlogSlug ? liveBlogs.find(b => b.slug === activeBlogSlug) : null
    title = post
      ? `${lang === 'vi' ? post.titleVi || post.titleEn : post.titleEn} | DAD Explore`
      : lang === 'vi'
        ? 'Cẩm nang du lịch miền Trung | DAD Explore'
        : 'Central Vietnam Travel Guide | DAD Explore'
    if (post) {
      description = lang === 'vi' ? post.excerptVi || post.excerptEn : post.excerptEn
      ogType = 'article'
    }
  } else if (path === '/gallery' || path === '/thu-vien-anh') {
    title =
      lang === 'vi'
        ? 'Những khoảnh khắc cùng khách mời của chúng tôi | DAD Explore'
        : 'Moments with Our Guests | DAD Explore'
    description =
      lang === 'vi'
        ? 'Hình ảnh thực tế cùng du khách tại Đà Nẵng, Bà Nà Hills, Hội An và Huế với đội ngũ địa phương DAD Explore.'
        : 'Real photos with guests across Da Nang, Ba Na Hills, Hoi An, and Hue with the DAD Explore local family-run team.'
  } else if (path === '/reviews/photos') {
    title =
      lang === 'vi'
        ? 'Hình ảnh & Báo chí thực tế | DAD Explore'
        : 'Guest Photos & Press | DAD Explore'
    description =
      lang === 'vi'
        ? 'Tổng hợp bài báo, ảnh chụp màn hình phản hồi thực tế và khoảnh khắc từ du khách đã đồng hành cùng DAD Explore.'
        : 'Browse press features, verified message screenshots, and real photos shared by guests who traveled with DAD Explore.'
  } else if (path === '/reviews/text') {
    title =
      lang === 'vi'
        ? 'Nhận xét từ khách hàng | DAD Explore'
        : 'Guest Reviews | DAD Explore'
    description =
      lang === 'vi'
        ? 'Đọc đánh giá thực tế từ các gia đình và du khách quốc tế về tour riêng và xe 4-16 chỗ của DAD Explore.'
        : 'Read verified reviews from families and international travelers about DAD Explore private tours and cars.'
  } else if (path === '/reviews' || path === '/danh-gia') {
    title = lang === 'vi' ? 'Nhận xét & Hình ảnh khách hàng | DAD Explore' : 'Guest Reviews & Photos | DAD Explore'
    description =
      lang === 'vi'
        ? 'Đọc nhận xét thực tế, bài báo và hình ảnh từ các gia đình, du khách đã đồng hành cùng DAD Explore.'
        : 'Read real guest reviews, press features, and photos from families who traveled with DAD Explore.'
  } else if (path === '/admin' || path.startsWith('/admin/')) {
    title = lang === 'vi' ? 'Quản trị CMS & CRM | DAD Explore' : 'Admin CMS & CRM | DAD Explore'
  } else if (path === '/login' || path === '/dang-nhap') {
    title = lang === 'vi' ? 'Đăng nhập Quản trị | DAD Explore' : 'Admin Login | DAD Explore'
  } else if (POLICY_ROUTES[path]) {
    const resolved = getResolvedPolicy(POLICY_ROUTES[path], liveSettings)
    title =
      lang === 'vi'
        ? `${resolved.titleVi} | DAD Explore`
        : `${resolved.titleEn} | DAD Explore Travel and Tours`
    description = lang === 'vi' ? resolved.summaryVi : resolved.summaryEn
  }

  const robots = isNoIndexRoute(path)
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large'

  return { title, description, ogType, robots }
}

function buildBreadcrumbSchema(baseUrl: string, items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${baseUrl}${item.path}`,
    })),
  }
}

export function buildStructuredData(params: {
  path: string
  lang: 'en' | 'vi'
  tours: Tour[]
  liveFaqs: FaqItem[]
  activeTour: Tour | null
  activeBlog: BlogPost | null
  usdToVnd: number
  liveSettings: Record<string, string>
}): unknown[] {
  const { path, lang, tours, liveFaqs, activeTour, activeBlog, usdToVnd, liveSettings } = params
  const baseUrl = resolveCanonicalOrigin(liveSettings.site_url || SITE.url)
  const siteName = liveSettings.site_name || SITE.name
  const homeName = lang === 'vi' ? 'Trang chủ' : 'Home'

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: `${baseUrl}/`,
    inLanguage: ['en', 'vi'],
    publisher: {
      '@type': 'TravelAgency',
      name: siteName,
      url: `${baseUrl}/`,
    },
  }

  const tourSchemas = tours.map(tour => ({
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: lang === 'vi' ? tour.nameVi : tour.name,
    description: lang === 'vi' ? tour.summaryVi : tour.summary,
    url: `${baseUrl}/tours/${tour.slug}`,
    image: tour.image.startsWith('http') ? tour.image : `${baseUrl}${tour.image}`,
    touristType: 'Private tour',
    itinerary: {
      '@type': 'ItemList',
      itemListElement: getLocalizedStops(tour, lang).map((stop, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: stop,
      })),
    },
    ...(tour.pricing.mode === 'fixed' && typeof tour.pricing.amountUsd === 'number'
      ? {
          offers: {
            '@type': 'Offer',
            price:
              lang === 'vi'
                ? String(Math.round((tour.pricing.amountUsd * usdToVnd) / 1000) * 1000)
                : String(tour.pricing.amountUsd),
            priceCurrency: lang === 'vi' ? 'VND' : 'USD',
            availability: 'https://schema.org/InStock',
            url: `${baseUrl}/tours/${tour.slug}`,
          },
        }
      : {}),
    provider: {
      '@type': 'TravelAgency',
      name: siteName,
      url: `${baseUrl}/`,
    },
  }))

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: liveFaqs.map(item => ({
      '@type': 'Question',
      name: lang === 'vi' ? item.qVi : item.qEn,
      acceptedAnswer: {
        '@type': 'Answer',
        text: lang === 'vi' ? item.aVi : item.aEn,
      },
    })),
  }

  const schemas: unknown[] = [websiteSchema, ...tourSchemas, faqSchema]

  if (activeTour) {
    schemas.push(
      buildBreadcrumbSchema(baseUrl, [
        { name: homeName, path: '/' },
        { name: lang === 'vi' ? 'Tour' : 'Tours', path: '/tours' },
        { name: lang === 'vi' ? activeTour.nameVi : activeTour.name, path: `/tours/${activeTour.slug}` },
      ])
    )
  } else if (activeBlog) {
    const blogTitle = lang === 'vi' ? activeBlog.titleVi || activeBlog.titleEn : activeBlog.titleEn
    const blogDesc = lang === 'vi' ? activeBlog.excerptVi || activeBlog.excerptEn : activeBlog.excerptEn
    const blogImage = activeBlog.coverImage
      ? activeBlog.coverImage.startsWith('http')
        ? activeBlog.coverImage
        : `${baseUrl}${activeBlog.coverImage}`
      : `${baseUrl}/og-dadexplore.jpg`

    schemas.push(
      buildBreadcrumbSchema(baseUrl, [
        { name: homeName, path: '/' },
        { name: lang === 'vi' ? 'Cẩm nang' : 'Travel Guide', path: '/blog' },
        { name: blogTitle, path: `/blog/${activeBlog.slug}` },
      ])
    )
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: blogTitle,
      description: blogDesc,
      image: blogImage,
      url: `${baseUrl}/blog/${activeBlog.slug}`,
      datePublished: activeBlog.publishedAt || undefined,
      author: {
        '@type': 'Organization',
        name: siteName,
      },
      publisher: {
        '@type': 'TravelAgency',
        name: siteName,
        url: `${baseUrl}/`,
      },
    })
  } else if (path === '/tours') {
    schemas.push(buildBreadcrumbSchema(baseUrl, [{ name: homeName, path: '/' }, { name: lang === 'vi' ? 'Tour' : 'Tours', path: '/tours' }]))
  } else if (path === '/cars') {
    schemas.push(buildBreadcrumbSchema(baseUrl, [{ name: homeName, path: '/' }, { name: lang === 'vi' ? 'Xe riêng' : 'Private Cars', path: '/cars' }]))
  } else if (path === '/about') {
    schemas.push(buildBreadcrumbSchema(baseUrl, [{ name: homeName, path: '/' }, { name: lang === 'vi' ? 'Về chúng tôi' : 'About Us', path: '/about' }]))
  } else if (path === '/faq') {
    schemas.push(buildBreadcrumbSchema(baseUrl, [{ name: homeName, path: '/' }, { name: 'FAQ', path: '/faq' }]))
  } else if (path === '/contact') {
    schemas.push(buildBreadcrumbSchema(baseUrl, [{ name: homeName, path: '/' }, { name: lang === 'vi' ? 'Liên hệ' : 'Contact', path: '/contact' }]))
  } else if (path === '/blog') {
    schemas.push(buildBreadcrumbSchema(baseUrl, [{ name: homeName, path: '/' }, { name: lang === 'vi' ? 'Cẩm nang' : 'Travel Guide', path: '/blog' }]))
  } else if (path === '/gallery' || path === '/thu-vien-anh') {
    schemas.push(buildBreadcrumbSchema(baseUrl, [{ name: homeName, path: '/' }, { name: lang === 'vi' ? 'Thư viện ảnh' : 'Gallery', path }]))
  } else if (path === '/reviews' || path === '/danh-gia') {
    schemas.push(buildBreadcrumbSchema(baseUrl, [{ name: homeName, path: '/' }, { name: lang === 'vi' ? 'Nhận xét & Hình ảnh' : 'Reviews', path }]))
  } else if (path === '/reviews/photos') {
    schemas.push(
      buildBreadcrumbSchema(baseUrl, [
        { name: homeName, path: '/' },
        { name: lang === 'vi' ? 'Nhận xét & Hình ảnh' : 'Reviews', path: '/reviews' },
        { name: lang === 'vi' ? 'Hình ảnh & Báo chí thực tế' : 'Guest Photos & Press', path: '/reviews/photos' },
      ])
    )
  } else if (path === '/reviews/text') {
    schemas.push(
      buildBreadcrumbSchema(baseUrl, [
        { name: homeName, path: '/' },
        { name: lang === 'vi' ? 'Nhận xét & Hình ảnh' : 'Reviews', path: '/reviews' },
        { name: lang === 'vi' ? 'Nhận xét từ khách hàng' : 'Guest Reviews', path: '/reviews/text' },
      ])
    )
  } else if (POLICY_ROUTES[path]) {
    const resolved = getResolvedPolicy(POLICY_ROUTES[path], liveSettings)
    schemas.push(
      buildBreadcrumbSchema(baseUrl, [
        { name: homeName, path: '/' },
        { name: lang === 'vi' ? resolved.titleVi : resolved.titleEn, path },
      ])
    )
  }

  return schemas
}
