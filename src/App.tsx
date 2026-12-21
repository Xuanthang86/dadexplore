import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import ConsentBanner from './components/ConsentBanner'
import Header from './components/Header'
import { ContactPage, PolicyKind, PolicyPage } from './components/LegalPages'
import { SITE } from './config'
import { DestinationRegion, destinations as defaultDestinations } from './data/destinations'
import { faqs as defaultFaqs, FaqItem } from './data/faqs'
import { getResolvedPolicy } from './data/policies'
import { defaultGuides } from './data/guides'
import { Review, reviews as defaultReviews } from './data/reviews'
import { Category, getLocalizedStops, Tour, tours as defaultTours } from './data/tours'
import { Vehicle, vehicles as defaultVehicles } from './data/vehicles'
import { trackEvent, updateVerificationMeta } from './lib/analytics'
import { getPublicContent, getPublicPricingOverrides } from './lib/api'
import { fetchLiveUsdToVnd, getCachedUsdToVnd } from './lib/exchangeRate'
import { useI18n } from './lib/i18n'
import { getDefaultSettings } from './lib/localStore'
import { ServicePrice } from './lib/pricing'
import LoginModal from './components/LoginModal'
import { canonicalUrl, cleanUrl, wa } from './lib/share'
import type { AdminUser, BlogPost, PressMediaItem } from './lib/types'
import { AboutPage, FaqPage, PrivateCarsPage, ToursCatalogPage } from './pages/HubPages'
import { GalleryPage, ReviewsPage } from './pages/ShowcasePages'
import TourDetailPage from './pages/TourDetailPage'
import About from './sections/About'
import Builder, { BookingSelection } from './sections/Builder'
import CentralRegions from './sections/CentralRegions'
import Faq from './sections/Faq'
import FinalCta from './sections/FinalCta'
import Footer from './sections/Footer'
import Gallery from './sections/Gallery'
import Hero from './sections/Hero'
import PressMedia from './sections/PressMedia'
import PrivateCars from './sections/PrivateCars'
import Reviews from './sections/Reviews'
import Tours from './sections/Tours'
import WhyChooseUs from './sections/WhyChooseUs'

const AdminPage = lazy(() => import('./pages/AdminPage'))
const TrackBookingPage = lazy(() => import('./pages/TrackBookingPage'))
const BlogPage = lazy(() => import('./pages/BlogPage'))

const POLICY_ROUTES: Record<string, PolicyKind> = {
  '/privacy': 'privacy',
  '/terms': 'terms',
  '/cancellation': 'cancellation',
  '/payment': 'payment',
  '/refund': 'refund',
  '/booking-policy': 'booking',
}

function normalizePath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '')
  return clean || '/'
}

function RouteFallback() {
  const { lang } = useI18n()
  return (
    <div className="mx-auto flex min-h-[40vh] max-w-4xl items-center justify-center px-4 py-16 text-sm text-ink/70">
      {lang === 'vi' ? 'Đang tải trang...' : 'Loading page...'}
    </div>
  )
}

export default function App() {
  const { t, lang } = useI18n()
  const [path, setPath] = useState<string>(() => normalizePath(window.location.pathname))
  const [filter, setFilter] = useState<'All' | Category>('All')
  const [waMinimized, setWaMinimized] = useState(false)
  const [bookingSelection, setBookingSelection] = useState<BookingSelection | null>(null)
  const [pricingOverrides, setPricingOverrides] = useState<Record<string, ServicePrice>>({})
  const [remoteTours, setRemoteTours] = useState<Tour[] | null>(null)
  const [remoteVehicles, setRemoteVehicles] = useState<Vehicle[] | null>(null)
  const [remoteDestinations, setRemoteDestinations] = useState<DestinationRegion[] | null>(null)
  const [remoteBlogs, setRemoteBlogs] = useState<BlogPost[]>([])
  const [remotePressMedia, setRemotePressMedia] = useState<PressMediaItem[]>([])
  const [remoteFaqs, setRemoteFaqs] = useState<FaqItem[] | null>(null)
  const [remoteReviews, setRemoteReviews] = useState<Review[] | null>(null)
  const [remoteSettings, setRemoteSettings] = useState<Record<string, string> | null>(null)
  const [marketUsdToVnd, setMarketUsdToVnd] = useState<number | null>(() => getCachedUsdToVnd())
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null)

  const refreshBootstrap = useCallback(async () => {
    const [contentRes, pricingRes] = await Promise.all([
      getPublicContent(),
      getPublicPricingOverrides(),
    ])
    if (pricingRes.ok && pricingRes.data?.overrides) {
      setPricingOverrides(pricingRes.data.overrides)
    }
    if (!contentRes.ok || !contentRes.data) return
    const d = contentRes.data
    if (d.pricingOverrides) {
      setPricingOverrides(prev => ({ ...prev, ...d.pricingOverrides }))
    }
    const init = d.initialized
    if (Array.isArray(d.tours) && (init ? init.tours : d.tours.length > 0)) setRemoteTours(d.tours)
    if (Array.isArray(d.vehicles) && (init ? init.vehicles : d.vehicles.length > 0)) setRemoteVehicles(d.vehicles)
    if (Array.isArray(d.destinations) && (init ? init.destinations : d.destinations.length > 0)) {
      setRemoteDestinations(d.destinations.filter(item => item.published !== false))
    }
    if (Array.isArray(d.blogs)) setRemoteBlogs(d.blogs)
    if (Array.isArray(d.pressMedia)) setRemotePressMedia(d.pressMedia)
    if (Array.isArray(d.faqs) && (init ? init.faqs : d.faqs.length > 0)) setRemoteFaqs(d.faqs)
    if (Array.isArray(d.reviews) && (init ? init.reviews : d.reviews.length > 0)) {
      setRemoteReviews(
        d.reviews.map(r => ({
          ...r,
          category: r.category as Category,
        }))
      )
    }
    if (d.settings && Object.keys(d.settings).length > 0) {
      setRemoteSettings(d.settings)
    }
  }, [])

  useEffect(() => {
    refreshBootstrap()
  }, [refreshBootstrap])

  useEffect(() => {
    let active = true
    fetchLiveUsdToVnd().then(({ rate }) => {
      if (active && rate) setMarketUsdToVnd(rate)
    })
    return () => {
      active = false
    }
  }, [])

  const usdToVnd = useMemo(() => {
    if (marketUsdToVnd && marketUsdToVnd > 0) return marketUsdToVnd
    const parsed = Number(remoteSettings?.usd_to_vnd)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : SITE.usdToVnd
  }, [marketUsdToVnd, remoteSettings?.usd_to_vnd])

  const liveSettings = useMemo<Record<string, string>>(() => {
    const defaults = getDefaultSettings()
    const merged: Record<string, string> = {
      ...defaults,
      ...(remoteSettings ?? {}),
      usd_to_vnd: String(usdToVnd),
    }
    if (merged.promo_bar_en === 'Private cars (4-16 seats) - Transparent pricing - Fast WhatsApp replies') {
      merged.promo_bar_en = defaults.promo_bar_en
    }
    if (merged.promo_bar_vi === 'Xe riêng 4-16 chỗ - Giá minh bạch - Phản hồi nhanh qua WhatsApp') {
      merged.promo_bar_vi = defaults.promo_bar_vi
    }
    if (merged.whatsapp_number === '84900000000') {
      merged.whatsapp_number = defaults.whatsapp_number
    }
    if (merged.whatsapp_display === '+84 900 000 000') {
      merged.whatsapp_display = defaults.whatsapp_display
    }
    return merged
  }, [remoteSettings, usdToVnd])

  const whatsappNumber = liveSettings.whatsapp_number || SITE.whatsapp

  const tours: Tour[] = useMemo(() => {
    const remoteList = remoteTours ?? defaultTours
    const hasMySon = remoteList.some(
      tour => tour.id === 'my-son-sanctuary' || tour.slug === 'my-son-sanctuary-tour'
    )
    const mySonDefault = defaultTours.find(t => t.id === 'my-son-sanctuary')
    const base = hasMySon || !mySonDefault ? remoteList : [...remoteList, mySonDefault]
    return base
      .filter(tour => tour.active !== false)
      .map(tour => {
        const override = pricingOverrides[`tour:${tour.id}`]
        return override ? { ...tour, pricing: override } : tour
      })
  }, [remoteTours, pricingOverrides])

  const vehicles: Vehicle[] = useMemo(() => {
    const base = remoteVehicles ?? defaultVehicles
    return base.map(v => {
      const override = pricingOverrides[`vehicle:${v.id}`]
      return override ? { ...v, pricing: override } : v
    })
  }, [remoteVehicles, pricingOverrides])

  const liveDestinations: DestinationRegion[] = useMemo(() => {
    if (!remoteDestinations) return defaultDestinations
    const hasMySon = remoteDestinations.some(d => d.id === 'my-son' || d.slug === 'my-son-sanctuary')
    const mySonDefault = defaultDestinations.find(d => d.id === 'my-son')
    return hasMySon || !mySonDefault ? remoteDestinations : [...remoteDestinations, mySonDefault]
  }, [remoteDestinations])

  const liveReviews: Review[] = useMemo(() => {
    if (!remoteReviews) return defaultReviews
    const isLegacyDupKosmo = (r: Review) =>
      Boolean(r.imageUrl) &&
      !String(r.id).startsWith('press-kosmo') &&
      /gia\s*đình|gia dinh/i.test(r.name || '') &&
      /malaysia/i.test(`${r.country || ''} ${r.name || ''}`)

    const cleanedRemote = remoteReviews.filter(
      r => !r.isSample && !String(r.id).startsWith('sample-') && !isLegacyDupKosmo(r)
    )
    const hasSeededReal = cleanedRemote.some(
      r =>
        r.id === 'press-kosmo-2025' ||
        r.id === 'photo-poland-family' ||
        r.id === 'rev-melbourne-bana'
    )
    if (hasSeededReal) return cleanedRemote
    return [
      ...defaultReviews,
      ...cleanedRemote.filter(r => !defaultReviews.some(dr => dr.id === r.id)),
    ]
  }, [remoteReviews])

  const liveFaqs: FaqItem[] = useMemo(
    () => remoteFaqs ?? defaultFaqs,
    [remoteFaqs]
  )

  const liveBlogs: BlogPost[] = useMemo(
    () => (remoteBlogs.length > 0 ? remoteBlogs : defaultGuides),
    [remoteBlogs]
  )

  const activeTour = useMemo(() => {
    if (!path.startsWith('/tours/')) return null
    const slug = path.slice('/tours/'.length)
    return tours.find(x => x.slug === slug) ?? null
  }, [path, tours])

  const activeBlogSlug = useMemo(() => {
    if (path === '/blog') return ''
    if (path.startsWith('/blog/')) return path.slice('/blog/'.length)
    return null
  }, [path])

  const navigate = useCallback((nextPath: string, hash?: string) => {
    const normalized = normalizePath(nextPath)
    const nextUrl = cleanUrl(`${window.location.origin}${normalized}`)
    const current = normalizePath(window.location.pathname)
    if (current !== normalized || (window.location.hash && normalized !== '/admin')) {
      window.history.pushState(null, '', nextUrl)
    }
    setPath(normalized)
    const targetId = (hash || '').replace(/^#/, '')
    if (targetId && targetId !== 'top') {
      window.setTimeout(() => {
        const el = document.getElementById(targetId)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
        else window.scrollTo({ top: 0, behavior: 'smooth' })
      }, 45)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [])

  useEffect(() => {
    const syncAndCleanHash = () => {
      const normalizedPath = normalizePath(window.location.pathname)
      const rawHash = window.location.hash
      if (rawHash && normalizedPath !== '/admin') {
        const targetId = rawHash.replace(/^#/, '')
        const cleanNoHash = cleanUrl(`${window.location.origin}${window.location.pathname}${window.location.search}`)
        window.history.replaceState(null, '', cleanNoHash)
        if (targetId && targetId !== 'top') {
          window.setTimeout(() => {
            const el = document.getElementById(targetId)
            if (el) el.scrollIntoView({ behavior: 'smooth' })
          }, 80)
        }
      }
    }
    syncAndCleanHash()
    const onPopState = () => {
      const cleaned = cleanUrl()
      if (cleaned !== window.location.href) {
        window.history.replaceState(null, '', cleaned)
      }
      setPath(normalizePath(window.location.pathname))
      syncAndCleanHash()
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (path === '/destinations') {
      window.setTimeout(() => {
        const el = document.getElementById('regions')
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      }, 60)
    }
  }, [path])

  useEffect(() => {
    updateVerificationMeta(liveSettings.gsc_verification)
  }, [liveSettings.gsc_verification])

  // Dynamic canonical, title, description, OG & Twitter tags (always clean without tracking params)
  useEffect(() => {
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

    if (activeTour) {
      title =
        lang === 'vi'
          ? `${activeTour.nameVi} | DAD Explore`
          : activeTour.seo?.title || `${activeTour.name} | DAD Explore`
      description = lang === 'vi' ? activeTour.summaryVi : activeTour.seo?.description || activeTour.summary
      trackEvent('view_tour', { tour_id: activeTour.id, tour_name: activeTour.name })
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
          ? 'Đội xe riêng 4, 7, 9, 16 chỗ đời mới phục vụ đón tiễn sân bay Đà Nẵng (DAD) và di chuyển Đà Nẵng – Hội An – Huế.'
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
      }
    } else if (path === '/gallery' || path === '/thu-vien-anh') {
      title =
        lang === 'vi'
          ? 'Những khoảnh khắc cùng khách mời của chúng tôi | DAD Explore'
          : 'Moments with Our Guests | DAD Explore'
    } else if (path === '/reviews' || path === '/reviews/photos' || path === '/reviews/text' || path === '/danh-gia') {
      title = lang === 'vi' ? 'Nhận xét & Hình ảnh khách hàng | DAD Explore' : 'Guest Reviews & Photos | DAD Explore'
    } else if (path === '/admin') {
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

    document.title = title
    const setMeta = (selector: string, attr: string, value: string) => {
      const el = document.querySelector(selector)
      if (el) el.setAttribute(attr, value)
    }
    const cleanCanonical = canonicalUrl(path)
    const shareOrigin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : (liveSettings.site_url || SITE.url).replace(/\/+$/, '')
    const ogImageUrl = `${shareOrigin}/og-dadexplore.jpg`
    const rawLogo = (liveSettings.logo_url || '/images/dad-logo.png').trim()
    const absLogoUrl = rawLogo.startsWith('/') ? `${shareOrigin}${rawLogo}` : rawLogo
    setMeta('link[rel="canonical"]', 'href', cleanCanonical)
    setMeta('link[rel="image_src"]', 'href', ogImageUrl)
    setMeta('meta[itemprop="image"]', 'content', ogImageUrl)
    setMeta('meta[name="description"]', 'content', description)
    setMeta('meta[property="og:locale"]', 'content', lang === 'vi' ? 'vi_VN' : 'en_US')
    setMeta('meta[property="og:title"]', 'content', title)
    setMeta('meta[property="og:description"]', 'content', description)
    setMeta('meta[property="og:url"]', 'content', cleanCanonical)
    setMeta('meta[property="og:image"]', 'content', ogImageUrl)
    setMeta('meta[property="og:image:url"]', 'content', ogImageUrl)
    setMeta('meta[property="og:image:secure_url"]', 'content', ogImageUrl)
    setMeta('meta[property="og:logo"]', 'content', absLogoUrl)
    setMeta('meta[name="twitter:title"]', 'content', title)
    setMeta('meta[name="twitter:description"]', 'content', description)
    setMeta('meta[name="twitter:image"]', 'content', ogImageUrl)
  }, [
    path,
    lang,
    activeTour,
    activeBlogSlug,
    liveBlogs,
    liveSettings.default_seo_title,
    liveSettings.default_seo_title_vi,
    liveSettings.default_seo_description,
    liveSettings.default_seo_description_vi,
    liveSettings.logo_url,
    liveSettings.policy_booking_json,
    liveSettings.policy_payment_json,
    liveSettings.policy_cancellation_json,
    liveSettings.policy_refund_json,
    liveSettings.policy_terms_json,
    liveSettings.policy_privacy_json,
  ])

  // Rich Schema.org JSON-LD: TouristTrip, BreadcrumbList, FAQPage
  useEffect(() => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.schema = 'dynamic-ld'
    const baseUrl = (liveSettings.site_url || SITE.url).replace(/\/+$/, '')

    const tourSchemas = tours.map(tour => ({
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: lang === 'vi' ? tour.nameVi : tour.name,
      description: lang === 'vi' ? tour.summaryVi : tour.summary,
      url: `${baseUrl}/tours/${tour.slug}`,
      image: `${baseUrl}${tour.image}`,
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
        name: liveSettings.site_name || SITE.name,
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

    const breadcrumbSchema = activeTour
      ? {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: lang === 'vi' ? 'Trang chủ' : 'Home', item: `${baseUrl}/` },
            { '@type': 'ListItem', position: 2, name: lang === 'vi' ? 'Tour' : 'Tours', item: `${baseUrl}/tours` },
            {
              '@type': 'ListItem',
              position: 3,
              name: lang === 'vi' ? activeTour.nameVi : activeTour.name,
              item: `${baseUrl}/tours/${activeTour.slug}`,
            },
          ],
        }
      : null

    const schemas: unknown[] = [...tourSchemas, faqSchema]
    if (breadcrumbSchema) schemas.push(breadcrumbSchema)

    script.textContent = JSON.stringify(schemas)
    document.head.appendChild(script)
    return () => {
      script.remove()
    }
  }, [tours, liveFaqs, activeTour, lang, usdToVnd, liveSettings.site_url, liveSettings.site_name])

  const pickCategory = (c: 'All' | Category) => {
    setFilter(c)
    navigate('/tours')
  }

  const handleCustomizeTour = (tour: Tour) => {
    setBookingSelection({
      serviceType: tour.id === 'custom' ? 'custom' : 'tour',
      tourId: tour.id,
      nonce: Date.now(),
    })
    navigate('/', '#booking')
  }

  const handleBookCar = (vehicle: Vehicle, isAirport = false) => {
    setBookingSelection({
      serviceType: isAirport ? 'airport_transfer' : 'private_car',
      vehicleSeats: `${vehicle.seats} seats`,
      nonce: Date.now(),
    })
    navigate('/', '#booking')
  }

  const policyKind = POLICY_ROUTES[path]
  const isLoginRoute = path === '/login' || path === '/dang-nhap'
  const isAdminRoute = path === '/admin'
  const showPromoBar =
    !isAdminRoute &&
    liveSettings.promo_bar_enabled === 'true' &&
    Boolean(lang === 'vi' ? liveSettings.promo_bar_vi : liveSettings.promo_bar_en)
  const waMsg =
    lang === 'vi'
      ? 'Xin chào DAD Explore, tôi muốn lên kế hoạch cho chuyến đi miền Trung.'
      : 'Hi DAD Explore, I would like to plan a trip.'
  const waHref = wa(waMsg, whatsappNumber)

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal focus:px-4 focus:py-2 focus:text-white"
      >
        {t('skipToContent')}
      </a>

      {showPromoBar && (() => {
        const rawPromo = (lang === 'vi' ? liveSettings.promo_bar_vi : liveSettings.promo_bar_en) || ''
        const items = rawPromo
          .split(/[·•|]|\s+-\s+/)
          .map(s => s.trim())
          .filter(Boolean)
        const baseItems = items.length > 0 ? items : [rawPromo.replace(/[·•]/g, ' ').trim()]
        const repeatCount = baseItems.length >= 6 ? 2 : 4
        const repeatedHalf = Array.from({ length: repeatCount }, () => baseItems).flat()
        return (
          <div className="no-print overflow-hidden bg-teal-dark py-1.5 text-xs font-medium text-ivory sm:text-[13px]">
            <div className="animate-marquee items-center whitespace-nowrap">
              {[0, 1].map(copyIdx => (
                <div
                  key={copyIdx}
                  className="flex shrink-0 items-center"
                  aria-hidden={copyIdx === 1}
                >
                  {repeatedHalf.map((seg, i) => (
                    <span key={`${copyIdx}-${i}`} className="inline-flex items-center">
                      <span className="px-4 tracking-wide">{seg}</span>
                      <span className="h-3 w-px shrink-0 bg-amber/75" aria-hidden="true" />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )
      })()}

      {!isAdminRoute && (
        <Header
          route={path}
          onNavigate={navigate}
          onPick={pickCategory}
          whatsappNumber={whatsappNumber}
          logoUrl={liveSettings.logo_url || '/images/dad-logo.png'}
        />
      )}

      <main id="main-content" className="min-h-[60vh]">
        {isAdminRoute ? (
          <Suspense fallback={<RouteFallback />}>
            <AdminPage
              initialUser={adminUser}
              logoUrl={liveSettings.logo_url || '/images/dad-logo.png'}
              onBack={() => navigate('/')}
              onDataChanged={refreshBootstrap}
              onLoggedOut={() => setAdminUser(null)}
            />
          </Suspense>
        ) : path === '/track-booking' ? (
          <Suspense fallback={<RouteFallback />}>
            <TrackBookingPage onBack={() => navigate('/')} settings={liveSettings} />
          </Suspense>
        ) : activeBlogSlug !== null ? (
          <Suspense fallback={<RouteFallback />}>
            <BlogPage
              posts={liveBlogs}
              activeSlug={activeBlogSlug || undefined}
              onBack={() => navigate('/')}
              onOpenPost={slug => navigate(`/blog/${slug}`)}
              onBackToList={() => navigate('/blog')}
              onPlanTrip={() => navigate('/', '#booking')}
            />
          </Suspense>
        ) : path === '/tours' ? (
          <ToursCatalogPage
            key={filter}
            tours={tours}
            initialFilter={filter}
            onBack={() => navigate('/')}
            onNavigate={navigate}
            onOpenDetail={slug => navigate(`/tours/${slug}`)}
            onCustomizeTour={handleCustomizeTour}
            usdToVnd={usdToVnd}
            whatsappNumber={whatsappNumber}
          />
        ) : path === '/cars' ? (
          <PrivateCarsPage
            vehicles={vehicles}
            onBookCar={handleBookCar}
            onBack={() => navigate('/')}
            onNavigate={navigate}
            usdToVnd={usdToVnd}
            whatsappNumber={whatsappNumber}
          />
        ) : path === '/about' ? (
          <AboutPage
            destinations={liveDestinations}
            onBack={() => navigate('/')}
            onNavigate={navigate}
            whatsappNumber={whatsappNumber}
          />
        ) : path === '/faq' ? (
          <FaqPage
            items={liveFaqs}
            onBack={() => navigate('/')}
            onNavigate={navigate}
            whatsappNumber={whatsappNumber}
          />
        ) : activeTour ? (
          <TourDetailPage
            key={activeTour.id}
            tour={activeTour}
            allTours={tours}
            reviews={liveReviews}
            onBack={() => navigate('/')}
            onOpenTours={() => navigate('/tours')}
            onOpenTour={slug => navigate(`/tours/${slug}`)}
            onBookTour={handleCustomizeTour}
            usdToVnd={usdToVnd}
            whatsappNumber={whatsappNumber}
          />
        ) : policyKind ? (
          <PolicyPage
            kind={policyKind}
            onBack={() => navigate('/')}
            onNavigate={navigate}
            settings={liveSettings}
          />
        ) : path === '/gallery' || path === '/thu-vien-anh' ? (
          <GalleryPage onBack={() => navigate('/')} />
        ) : path === '/reviews' || path === '/reviews/photos' || path === '/reviews/text' || path === '/danh-gia' ? (
          <ReviewsPage
            reviews={liveReviews}
            initialTab={
              path === '/reviews/photos' ? 'photos' : path === '/reviews/text' ? 'text' : 'all'
            }
            onBack={() => navigate('/')}
          />
        ) : path === '/contact' ? (
          <ContactPage onBack={() => navigate('/')} onNavigate={navigate} settings={liveSettings} />
        ) : (
          <>
            <Hero />
            <About />
            <Tours
              tours={tours}
              filter={filter}
              setFilter={setFilter}
              onOpenDetail={slug => navigate(`/tours/${slug}`)}
              onCustomizeTour={handleCustomizeTour}
              usdToVnd={usdToVnd}
              whatsappNumber={whatsappNumber}
            />
            <PrivateCars
              vehicles={vehicles}
              onBookCar={handleBookCar}
              usdToVnd={usdToVnd}
              whatsappNumber={whatsappNumber}
            />
            <CentralRegions
              destinations={liveDestinations}
              onOpenTourSlug={slug => navigate(`/tours/${slug}`)}
            />
            <WhyChooseUs />
            <Reviews
              reviews={liveReviews}
              subscribersLabel={liveSettings.subscribers_label}
              onViewAll={tab =>
                navigate(
                  tab === 'photos'
                    ? '/reviews/photos'
                    : tab === 'text'
                      ? '/reviews/text'
                      : '/reviews'
                )
              }
            />
            <Gallery onViewAll={() => navigate('/gallery')} />
            <PressMedia items={remotePressMedia} settings={liveSettings} />
            <Builder
              tours={tours}
              vehicles={vehicles}
              selection={bookingSelection}
              settings={liveSettings}
              onNavigate={navigate}
            />
            <Faq items={liveFaqs} onNavigate={navigate} />
            <FinalCta
              whatsappNumber={whatsappNumber}
              onBook={() => navigate('/', '#booking')}
            />
          </>
        )}
      </main>

      {!isAdminRoute && <Footer route={path} onNavigate={navigate} settings={liveSettings} />}
      {!isAdminRoute && (
        <ConsentBanner
          ga4Id={liveSettings.ga4_id}
          metaPixelId={liveSettings.meta_pixel_id}
          gtmId={liveSettings.gtm_id}
        />
      )}

      {/* High-converting sticky mobile bottom action bar */}
      {!isAdminRoute && (
        <div className="no-print fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-sand bg-ivory/95 px-3 py-2.5 shadow-lg backdrop-blur md:hidden">
          <button
            type="button"
            onClick={() => navigate('/', '#booking')}
            className="flex-1 rounded-full bg-teal px-4 py-2.5 text-center text-xs font-bold leading-snug text-white hover:bg-teal-dark"
          >
            {t('bookNow')}
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('contact_whatsapp', { source: 'mobile_sticky_bar' })}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-amber px-4 py-2.5 text-center text-xs font-bold leading-snug text-ink hover:brightness-95"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.2-.7-2.7-1.1-4.4-3.8-4.6-4-.1-.2-1.1-1.4-1.1-2.7s.7-1.9.9-2.2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.5Z" />
            </svg>
            <span>WhatsApp</span>
          </a>
        </div>
      )}

      {/* Desktop floating WhatsApp button with minimize control */}
      {!isAdminRoute && (
        <div className="no-print fixed bottom-5 right-5 z-40 hidden items-center md:flex">
          {waMinimized ? (
            <button
              type="button"
              onClick={() => setWaMinimized(false)}
              aria-label={lang === 'vi' ? 'Mở nút WhatsApp' : 'Expand WhatsApp button'}
              title={lang === 'vi' ? 'Mở WhatsApp' : 'Open WhatsApp'}
              className="animate-wa-wiggle relative flex h-12 w-12 items-center justify-center rounded-full bg-teal text-white shadow-lg transition hover:scale-110 hover:bg-teal-dark"
            >
              <span
                className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-teal/40"
                aria-hidden="true"
              />
              <svg className="relative" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.2-.7-2.7-1.1-4.4-3.8-4.6-4-.1-.2-1.1-1.4-1.1-2.7s.7-1.9.9-2.2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.5Z" />
              </svg>
            </button>
          ) : (
            <div className="relative flex items-center">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('chat')}
                onClick={() => trackEvent('contact_whatsapp', { source: 'floating_button' })}
                className="flex items-center gap-2 rounded-full bg-teal px-5 py-3 pr-9 text-sm font-semibold text-white shadow-lg transition hover:bg-teal-dark"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.2-.7-2.7-1.1-4.4-3.8-4.6-4-.1-.2-1.1-1.4-1.1-2.7s.7-1.9.9-2.2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.5Z" />
                </svg>
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => setWaMinimized(true)}
                aria-label={lang === 'vi' ? 'Thu nhỏ nút WhatsApp' : 'Minimize WhatsApp button'}
                title={lang === 'vi' ? 'Thu nhỏ' : 'Minimize'}
                className="absolute right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ivory/20 text-sm font-bold leading-none text-white transition hover:bg-ivory/35"
              >
                ×
              </button>
            </div>
          )}
        </div>
      )}

      {isLoginRoute && (
        <LoginModal
          onClose={() => navigate('/')}
          onSuccess={loggedInUser => {
            setAdminUser(loggedInUser)
            navigate('/admin')
          }}
        />
      )}
    </>
  )
}
