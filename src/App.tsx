import { useCallback, useEffect, useMemo, useState } from 'react'
import ConsentBanner from './components/ConsentBanner'
import Header from './components/Header'
import { ContactPage, PolicyKind, PolicyPage } from './components/LegalPages'
import { SITE } from './config'
import { faqs as defaultFaqs, FaqItem } from './data/faqs'
import { reviews as defaultReviews, Review } from './data/reviews'
import { Category, Tour, tours as defaultTours } from './data/tours'
import { Vehicle, vehicles as defaultVehicles } from './data/vehicles'
import { getPublicContent, getPublicPricingOverrides } from './lib/api'
import { useI18n } from './lib/i18n'
import { ServicePrice } from './lib/pricing'
import { canonicalUrl, cleanUrl, wa } from './lib/share'
import AdminPage from './pages/AdminPage'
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

export default function App() {
  const { t } = useI18n()
  const [path, setPath] = useState<string>(() => normalizePath(window.location.pathname))
  const [filter, setFilter] = useState<'All' | Category>('All')
  const [bookingSelection, setBookingSelection] = useState<BookingSelection | null>(null)
  const [pricingOverrides, setPricingOverrides] = useState<Record<string, ServicePrice>>({})
  const [liveReviews, setLiveReviews] = useState<Review[]>(defaultReviews)
  const [liveFaqs, setLiveFaqs] = useState<FaqItem[]>(defaultFaqs)

  const refreshPricing = useCallback(async () => {
    const res = await getPublicPricingOverrides()
    if (res.ok && res.data?.overrides) {
      setPricingOverrides(res.data.overrides)
    }
  }, [])

  useEffect(() => {
    refreshPricing()
    getPublicContent().then(res => {
      if (!res.ok || !res.data) return
      if (res.data.faqs.length > 0) setLiveFaqs(res.data.faqs)
      if (res.data.reviews.length > 0) {
        setLiveReviews(
          res.data.reviews.map(r => ({
            ...r,
            category: r.category as Category,
          }))
        )
      }
    })
  }, [refreshPricing])

  const tours: Tour[] = useMemo(
    () =>
      defaultTours.map(tour => {
        const override = pricingOverrides[`tour:${tour.id}`]
        return override ? { ...tour, pricing: override } : tour
      }),
    [pricingOverrides]
  )

  const vehicles: Vehicle[] = useMemo(
    () =>
      defaultVehicles.map(v => {
        const override = pricingOverrides[`vehicle:${v.id}`]
        return override ? { ...v, pricing: override } : v
      }),
    [pricingOverrides]
  )

  const activeTour = useMemo(() => {
    if (!path.startsWith('/tours/')) return null
    const slug = path.slice('/tours/'.length)
    return tours.find(x => x.slug === slug) ?? null
  }, [path, tours])

  const navigate = useCallback((nextPath: string, hash?: string) => {
    const normalized = normalizePath(nextPath)
    const nextUrl = cleanUrl(`${window.location.origin}${normalized}${hash ?? ''}`)
    const current = normalizePath(window.location.pathname) + window.location.hash
    const target = `${normalized}${hash ?? ''}`
    if (current !== target) {
      window.history.pushState(null, '', nextUrl)
    }
    setPath(normalized)
    if (hash) {
      window.setTimeout(() => {
        const el = document.getElementById(hash.replace(/^#/, ''))
        if (el) el.scrollIntoView({ behavior: 'smooth' })
        else window.scrollTo({ top: 0 })
      }, 45)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [])

  useEffect(() => {
    const onPopState = () => {
      const cleaned = cleanUrl()
      if (cleaned !== window.location.href) {
        window.history.replaceState(null, '', cleaned)
      }
      setPath(normalizePath(window.location.pathname))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Dynamic canonical, title, description, OG & Twitter tags (never containing tracking params)
  useEffect(() => {
    let title = 'DAD Explore – Private Tours in Da Nang, Hoi An & Hue'
    let description =
      'Travel as a local with private cars (4–16 seats), English-speaking guides, and transparent prices across Da Nang, Hoi An, and Hue.'

    if (activeTour) {
      title = activeTour.seo.title
      description = activeTour.seo.description
    } else if (path === '/contact') {
      title = 'Contact | DAD Explore Travel and Tours'
      description = 'Reach Hoang Ngo’s family-run team in Da Nang on WhatsApp or email for private tours and cars (4–7–9–16 seats).'
    } else if (path === '/admin') {
      title = 'Admin CMS & CRM | DAD Explore'
    } else if (POLICY_ROUTES[path]) {
      title = `${POLICY_ROUTES[path].toUpperCase()} Policy | DAD Explore Travel and Tours`
    }

    document.title = title
    const setMeta = (selector: string, attr: string, value: string) => {
      const el = document.querySelector(selector)
      if (el) el.setAttribute(attr, value)
    }
    const cleanCanonical = canonicalUrl(path)
    setMeta('link[rel="canonical"]', 'href', cleanCanonical)
    setMeta('meta[name="description"]', 'content', description)
    setMeta('meta[property="og:title"]', 'content', title)
    setMeta('meta[property="og:description"]', 'content', description)
    setMeta('meta[property="og:url"]', 'content', cleanCanonical)
    setMeta('meta[name="twitter:title"]', 'content', title)
    setMeta('meta[name="twitter:description"]', 'content', description)
  }, [path, activeTour])

  // Rich Schema.org JSON-LD: TouristTrip (with offers only when fixed pricing!), BreadcrumbList, FAQPage
  useEffect(() => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.schema = 'dynamic-ld'
    const tourSchemas = tours.map(tour => ({
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: tour.name,
      description: tour.summary,
      url: `${SITE.url}/tours/${tour.slug}`,
      image: `${SITE.url}${tour.image}`,
      touristType: 'Private tour',
      itinerary: {
        '@type': 'ItemList',
        itemListElement: tour.stops.map((stop, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: stop,
        })),
      },
      ...(tour.pricing.mode === 'fixed' && typeof tour.pricing.amountUsd === 'number'
        ? {
            offers: {
              '@type': 'Offer',
              price: String(tour.pricing.amountUsd),
              priceCurrency: 'USD',
              availability: 'https://schema.org/InStock',
              url: `${SITE.url}/tours/${tour.slug}`,
            },
          }
        : {}),
      provider: {
        '@type': 'TravelAgency',
        name: SITE.name,
        url: `${SITE.url}/`,
      },
    }))

    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: liveFaqs.map(item => ({
        '@type': 'Question',
        name: item.qEn,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.aEn,
        },
      })),
    }

    script.textContent = JSON.stringify([...tourSchemas, faqSchema])
    document.head.appendChild(script)
    return () => {
      script.remove()
    }
  }, [tours, liveFaqs])

  const pickCategory = (c: 'All' | Category) => {
    setFilter(c)
    navigate('/', '#tours')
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

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal focus:px-4 focus:py-2 focus:text-white"
      >
        {t('skipToContent')}
      </a>

      <Header route={path} onNavigate={navigate} onPick={pickCategory} />

      <main id="main-content" className="min-h-[60vh]">
        {path === '/admin' ? (
          <AdminPage
            tours={tours}
            vehicles={vehicles}
            onBack={() => navigate('/')}
            onPricingSaved={refreshPricing}
          />
        ) : activeTour ? (
          <TourDetailPage
            tour={activeTour}
            allTours={tours}
            reviews={liveReviews}
            onBack={() => navigate('/')}
            onOpenTour={slug => navigate(`/tours/${slug}`)}
            onBookTour={handleCustomizeTour}
          />
        ) : policyKind ? (
          <PolicyPage kind={policyKind} onBack={() => navigate('/')} />
        ) : path === '/contact' ? (
          <ContactPage onBack={() => navigate('/')} />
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
            />
            <PrivateCars vehicles={vehicles} onBookCar={handleBookCar} />
            <CentralRegions onOpenTourSlug={slug => navigate(`/tours/${slug}`)} />
            <WhyChooseUs />
            <Reviews reviews={liveReviews} />
            <Gallery />
            <PressMedia />
            <Builder tours={tours} vehicles={vehicles} selection={bookingSelection} />
            <Faq items={liveFaqs} />
            <FinalCta />
          </>
        )}
      </main>

      <Footer onNavigate={navigate} />
      <ConsentBanner />

      <a
        href={wa('Hi DAD Explore, I would like to plan a trip.')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-teal px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-teal-dark"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.2-.7-2.7-1.1-4.4-3.8-4.6-4-.1-.2-1.1-1.4-1.1-2.7s.7-1.9.9-2.2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.5Z" />
        </svg>
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </>
  )
}
