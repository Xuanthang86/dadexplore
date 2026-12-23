import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import ConsentBanner from './components/ConsentBanner'
import Header from './components/Header'
import { ContactPage, PolicyPage } from './components/LegalPages'
import PromoBar from './components/PromoBar'
import { DEFAULT_LOGO_URL, SITE } from './config'
import { DestinationRegion, destinations as defaultDestinations } from './data/destinations'
import { faqs as defaultFaqs, FaqItem } from './data/faqs'
import { defaultGuides } from './data/guides'
import { Review, reviews as defaultReviews } from './data/reviews'
import { Category, Tour, tours as defaultTours } from './data/tours'
import { Vehicle, vehicles as defaultVehicles } from './data/vehicles'
import { trackEvent, trackSiteEvent, updateVerificationMeta } from './lib/analytics'
import { getPublicContent, getPublicPricingOverrides } from './lib/api'
import { fetchLiveUsdToVnd, getCachedUsdToVnd } from './lib/exchangeRate'
import { HERO_SLIDES_SETTING_KEY, parseHeroSlides } from './lib/heroSlides'
import { useI18n } from './lib/i18n'
import { getDefaultSettings } from './lib/localStore'
import { ServicePrice } from './lib/pricing'
import LoginModal from './components/LoginModal'
import { buildStructuredData, POLICY_ROUTES, resolveRouteMeta } from './lib/seo'
import { cleanReviewsList } from './lib/reviewHelpers'
import { canonicalUrl, cleanUrl, resolveCanonicalOrigin, wa } from './lib/share'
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

function normalizePath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '')
  return clean || '/'
}

function getPageTransitionKey(pathname: string): string {
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return '/admin'
  if (
    pathname === '/reviews' ||
    pathname === '/reviews/photos' ||
    pathname === '/reviews/text' ||
    pathname === '/danh-gia'
  ) {
    return '/reviews'
  }
  if (pathname === '/gallery' || pathname === '/thu-vien-anh') return '/gallery'
  if (pathname === '/login' || pathname === '/dang-nhap') return '/login'
  return pathname
}

/**
 * Forces an immediate jump to y=0 even when `html { scroll-behavior: smooth }` is set.
 * (`behavior: 'auto'` defers to CSS smooth scrolling and makes route changes look like jumping in-place.)
 */
function scrollToTopInstant(): void {
  const html = document.documentElement
  const prevBehavior = html.style.scrollBehavior
  html.style.scrollBehavior = 'auto'
  window.scrollTo(0, 0)
  html.scrollTop = 0
  document.body.scrollTop = 0
  window.requestAnimationFrame(() => {
    html.style.scrollBehavior = prevBehavior
  })
}

function RouteFallback() {
  const { lang } = useI18n()
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-4xl flex-col items-center justify-center gap-3 px-4 py-16">
      <div
        className="h-9 w-9 animate-spin rounded-full border-[3px] border-teal/20 border-t-teal border-r-amber"
        aria-hidden="true"
      />
      <p className="text-sm font-medium text-ink/70">
        {lang === 'vi' ? 'Đang tải trang...' : 'Loading page...'}
      </p>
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
  const heroSlides = useMemo(
    () => parseHeroSlides(liveSettings[HERO_SLIDES_SETTING_KEY]),
    [liveSettings]
  )
  const whatsappDisplayLabel = useMemo(() => {
    const cleanDigits = whatsappNumber.replace(/\D/g, '')
    const matched = SITE.whatsappNumbers.find(n => n.digits === cleanDigits)
    if (matched) return matched.display
    const firstPart = (liveSettings.whatsapp_display || '').split(/[·•|,]/)[0]?.trim()
    if (firstPart && firstPart.replace(/\D/g, '') === cleanDigits) return firstPart
    if (/^84\d{9,10}$/.test(cleanDigits)) {
      return `+84 ${cleanDigits.slice(2, 5)} ${cleanDigits.slice(5, 8)} ${cleanDigits.slice(8)}`
    }
    return cleanDigits ? `+${cleanDigits}` : SITE.whatsappNumbers[0].display
  }, [whatsappNumber, liveSettings.whatsapp_display])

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
        const normalizedCategory: Category =
          (tour.id === 'my-son-sanctuary' || tour.slug === 'my-son-sanctuary-tour') &&
          tour.category === 'Hoi An'
            ? 'My Son Sanctuary'
            : tour.category
        const override = pricingOverrides[`tour:${tour.id}`]
        const next = override ? { ...tour, pricing: override } : tour
        return next.category === normalizedCategory ? next : { ...next, category: normalizedCategory }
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
    if (!remoteReviews) return cleanReviewsList(defaultReviews)
    const cleanedRemote = cleanReviewsList(remoteReviews)
    const hasLegacyRows = cleanedRemote.length !== remoteReviews.length
    const defaultIds = new Set(defaultReviews.map(dr => dr.id))
    const hasSeededReal = cleanedRemote.some(r => defaultIds.has(r.id))
    if (hasSeededReal || (!hasLegacyRows && cleanedRemote.length > 0)) {
      return cleanedRemote
    }
    return cleanReviewsList([
      ...defaultReviews,
      ...cleanedRemote.filter(r => !defaultIds.has(r.id)),
    ])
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

  const activeBlog = useMemo(() => {
    if (!activeBlogSlug) return null
    return liveBlogs.find(b => b.slug === activeBlogSlug) ?? null
  }, [activeBlogSlug, liveBlogs])

  const pendingHashRef = useRef<string>('')
  const prevTransitionKeyRef = useRef<string>(getPageTransitionKey(path))
  const hasNavigatedRef = useRef(false)

  const navigate = useCallback((nextPath: string, hash?: string) => {
    const normalized = normalizePath(nextPath)
    const nextUrl = cleanUrl(`${window.location.origin}${normalized}`)
    const current = normalizePath(window.location.pathname)
    const targetId = (hash || '').replace(/^#/, '')
    pendingHashRef.current = targetId && targetId !== 'top' ? targetId : ''

    if (current !== normalized || window.location.hash) {
      window.history.pushState(null, '', nextUrl)
    }

    if (getPageTransitionKey(normalized) !== getPageTransitionKey(current)) {
      hasNavigatedRef.current = true
    }

    if (pendingHashRef.current) {
      if (current === normalized) {
        const el = document.getElementById(pendingHashRef.current)
        pendingHashRef.current = ''
        if (el) el.scrollIntoView({ behavior: 'smooth' })
        else scrollToTopInstant()
      } else {
        scrollToTopInstant()
      }
      setPath(normalized)
      return
    }

    scrollToTopInstant()
    setPath(normalized)
  }, [])

  // Snap to top before browser paint whenever switching between pages (never for in-page hash jumps)
  useLayoutEffect(() => {
    const nextKey = getPageTransitionKey(path)
    const isRouteSwitch = nextKey !== prevTransitionKeyRef.current
    prevTransitionKeyRef.current = nextKey

    const targetId = pendingHashRef.current
    if (targetId) {
      pendingHashRef.current = ''
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
        else scrollToTopInstant()
      }, 60)
      return () => window.clearTimeout(timer)
    }

    if (isRouteSwitch && path !== '/destinations') {
      scrollToTopInstant()
    }
  }, [path])

  useEffect(() => {
    const syncAndCleanHash = () => {
      const normalizedPath = normalizePath(window.location.pathname)
      const rawHash = window.location.hash
      if (rawHash) {
        const targetId = rawHash.replace(/^#/, '').trim()
        if (normalizedPath === '/admin' && targetId && /^[a-z0-9-]+$/i.test(targetId)) {
          const upgradedPath = targetId === 'dashboard' ? '/admin' : `/admin/${targetId.toLowerCase()}`
          window.history.replaceState(null, '', `${window.location.origin}${upgradedPath}${window.location.search}`)
          setPath(upgradedPath)
          return
        }
        const cleanNoHash = cleanUrl(`${window.location.origin}${window.location.pathname}${window.location.search}`)
        window.history.replaceState(null, '', cleanNoHash)
        if (normalizedPath !== '/admin' && !normalizedPath.startsWith('/admin/') && targetId && targetId !== 'top') {
          window.setTimeout(() => {
            const el = document.getElementById(targetId)
            if (el) el.scrollIntoView({ behavior: 'smooth' })
          }, 80)
        }
      }
    }
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
    syncAndCleanHash()
    const onPopState = () => {
      const cleaned = cleanUrl()
      if (cleaned !== window.location.href) {
        window.history.replaceState(null, '', cleaned)
      }
      const nextNormalized = normalizePath(window.location.pathname)
      pendingHashRef.current = ''
      if (getPageTransitionKey(nextNormalized) !== prevTransitionKeyRef.current) {
        hasNavigatedRef.current = true
      }
      setPath(nextNormalized)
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

  // Dynamic canonical, title, description, robots, OG & Twitter tags (always clean without tracking params)
  useEffect(() => {
    if (path !== '/admin' && !path.startsWith('/admin/') && path !== '/login' && path !== '/dang-nhap') {
      trackSiteEvent('page_view', { path, lang })
    }
    if (activeTour) {
      trackEvent('view_tour', { tour_id: activeTour.id, tour_name: activeTour.name })
    }
    const { title, description, ogType, robots } = resolveRouteMeta({
      path,
      lang,
      activeTour,
      activeBlogSlug,
      liveBlogs,
      liveSettings,
    })

    document.title = title
    const setMeta = (selector: string, attr: string, value: string) => {
      const el = document.querySelector(selector)
      if (el) el.setAttribute(attr, value)
    }
    const cleanCanonical = canonicalUrl(path)
    const shareOrigin = resolveCanonicalOrigin(liveSettings.site_url || SITE.url)
    const ogImageUrl =
      activeBlog?.coverImage && /^https?:\/\//.test(activeBlog.coverImage)
        ? activeBlog.coverImage
        : activeBlog?.coverImage?.startsWith('/')
          ? `${shareOrigin}${activeBlog.coverImage}`
          : activeTour?.image && activeTour.image.startsWith('/')
            ? `${shareOrigin}${activeTour.image}`
            : `${shareOrigin}/og-dadexplore.jpg`
    const rawLogo = DEFAULT_LOGO_URL
    const absLogoUrl = rawLogo.startsWith('/') ? `${shareOrigin}${rawLogo}` : rawLogo
    setMeta('link[rel="canonical"]', 'href', cleanCanonical)
    setMeta('link[rel="image_src"]', 'href', ogImageUrl)
    setMeta('meta[itemprop="image"]', 'content', ogImageUrl)
    setMeta('meta[name="description"]', 'content', description)
    setMeta('meta[name="robots"]', 'content', robots)
    setMeta('meta[property="og:type"]', 'content', ogType)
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
  }, [path, lang, activeTour, activeBlog, activeBlogSlug, liveBlogs, liveSettings])

  // Rich Schema.org JSON-LD: WebSite, TouristTrip, BreadcrumbList, BlogPosting, FAQPage
  useEffect(() => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.schema = 'dynamic-ld'
    const schemas = buildStructuredData({
      path,
      lang,
      tours,
      liveFaqs,
      activeTour,
      activeBlog,
      usdToVnd,
      liveSettings,
    })
    script.textContent = JSON.stringify(schemas)
    document.head.appendChild(script)
    return () => {
      script.remove()
    }
  }, [path, tours, liveFaqs, activeTour, activeBlog, lang, usdToVnd, liveSettings])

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
  const isAdminRoute = path === '/admin' || path.startsWith('/admin/')
  const showPromoBar =
    !isAdminRoute &&
    liveSettings.promo_bar_enabled === 'true' &&
    Boolean(lang === 'vi' ? liveSettings.promo_bar_vi : liveSettings.promo_bar_en)
  const waMsg =
    lang === 'vi'
      ? 'Xin chào DAD Explore, tôi muốn lên kế hoạch cho chuyến đi miền Trung.'
      : 'Hi DAD Explore, I would like to plan a trip.'
  const waHref = wa(waMsg, whatsappNumber)

  const routeTransitionKey = getPageTransitionKey(path)

  return (
    <>
      {hasNavigatedRef.current && (
        <div
          key={`route-bar-${routeTransitionKey}`}
          aria-hidden="true"
          className="animate-route-progress pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-gradient-to-r from-teal via-amber to-teal-dark"
        />
      )}

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal focus:px-4 focus:py-2 focus:text-white"
      >
        {t('skipToContent')}
      </a>

      {showPromoBar && (
        <PromoBar text={(lang === 'vi' ? liveSettings.promo_bar_vi : liveSettings.promo_bar_en) || ''} />
      )}

      {!isAdminRoute && (
        <Header
          route={path}
          onNavigate={navigate}
          onPick={pickCategory}
          whatsappNumber={whatsappNumber}
          logoUrl={DEFAULT_LOGO_URL}
        />
      )}

      <main id="main-content" className="min-h-[60vh] w-full overflow-x-clip">
        <div
          key={routeTransitionKey}
          className={!isAdminRoute && hasNavigatedRef.current ? 'animate-page-enter w-full' : 'w-full'}
        >
        {isAdminRoute ? (
          <Suspense fallback={<RouteFallback />}>
            <AdminPage
              initialUser={adminUser}
              logoUrl={DEFAULT_LOGO_URL}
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
            onTabChange={nextTab => {
              const nextRoute =
                nextTab === 'photos'
                  ? '/reviews/photos'
                  : nextTab === 'text'
                    ? '/reviews/text'
                    : '/reviews'
              const nextUrl = cleanUrl(`${window.location.origin}${nextRoute}`)
              if (normalizePath(window.location.pathname) !== nextRoute) {
                window.history.replaceState(null, '', nextUrl)
                setPath(nextRoute)
              }
            }}
            onBack={() => navigate('/')}
          />
        ) : path === '/contact' ? (
          <ContactPage onBack={() => navigate('/')} onNavigate={navigate} settings={liveSettings} />
        ) : (
          <>
            <Hero slides={heroSlides} />
            <About />
            <Tours
              tours={tours}
              filter={filter}
              setFilter={setFilter}
              onOpenDetail={slug => navigate(`/tours/${slug}`)}
              onCustomizeTour={handleCustomizeTour}
              onViewAll={() => navigate('/tours')}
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
        </div>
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
        <div className="no-print fixed inset-x-0 bottom-0 z-40 flex w-full items-center gap-2 border-t border-sand bg-ivory/95 px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-lg backdrop-blur md:hidden">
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
                aria-label={`WhatsApp ${whatsappDisplayLabel}`}
                title={`WhatsApp ${whatsappDisplayLabel}`}
                onClick={() => trackEvent('contact_whatsapp', { source: 'floating_button' })}
                className="flex items-center gap-2 rounded-full bg-teal px-4 py-3 pr-9 text-sm font-semibold text-white shadow-lg transition hover:bg-teal-dark"
              >
                <svg className="shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.2-.7-2.7-1.1-4.4-3.8-4.6-4-.1-.2-1.1-1.4-1.1-2.7s.7-1.9.9-2.2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.5Z" />
                </svg>
                <span className="whitespace-nowrap tabular-nums tracking-tight">{whatsappDisplayLabel}</span>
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
