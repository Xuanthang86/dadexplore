import { useCallback, useEffect, useState } from 'react'
import Header, { AppRoute } from './components/Header'
import { ContactPage, PrivacyPage, TermsPage } from './components/LegalPages'
import { SITE } from './config'
import { Category, Tour, tours } from './data/tours'
import { useI18n } from './lib/i18n'
import { canonicalUrl, cleanUrl, wa } from './lib/share'
import About from './sections/About'
import Builder from './sections/Builder'
import Footer from './sections/Footer'
import Hero from './sections/Hero'
import Reviews from './sections/Reviews'
import Tours from './sections/Tours'

function parseRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/'
  if (clean === '/privacy') return '/privacy'
  if (clean === '/terms') return '/terms'
  if (clean === '/contact') return '/contact'
  return '/'
}

const ROUTE_META: Record<AppRoute, { title: string; description: string }> = {
  '/': {
    title: 'DAD Explore – Private Tours in Da Nang, Hoi An & Hue',
    description:
      'Travel as a local with private cars (4–16 seats), English-speaking guides, and upfront prices across Da Nang, Hoi An, and Hue.',
  },
  '/privacy': {
    title: 'Privacy Policy | DAD Explore Travel and Tours',
    description:
      'How DAD Explore Travel and Tours handles inquiry information, clean links without tracking parameters, and booking communication.',
  },
  '/terms': {
    title: 'Terms & Conditions | DAD Explore Travel and Tours',
    description:
      'Starting price transparency, booking confirmation, cancellations, and safety guidelines for private tours in Central Vietnam.',
  },
  '/contact': {
    title: 'Contact | DAD Explore Travel and Tours',
    description:
      'Reach Hoang Ngo’s family-run team in Da Nang on WhatsApp or email for private tours and cars (4–7–9–16 seats).',
  },
}

export default function App() {
  const { t } = useI18n()
  const [route, setRoute] = useState<AppRoute>(() => parseRoute(window.location.pathname))
  const [filter, setFilter] = useState<'All' | Category>('All')
  const [selectedTour, setSelectedTour] = useState<Tour | null>(null)

  const navigate = useCallback((path: AppRoute, hash?: string) => {
    const nextUrl = cleanUrl(`${window.location.origin}${path}${hash ?? ''}`)
    const current = window.location.pathname + window.location.hash
    const target = `${path}${hash ?? ''}`
    if (current !== target) {
      window.history.pushState(null, '', nextUrl)
    }
    setRoute(path)
    if (hash) {
      window.setTimeout(() => {
        const el = document.getElementById(hash.replace(/^#/, ''))
        if (el) el.scrollIntoView({ behavior: 'smooth' })
        else window.scrollTo({ top: 0 })
      }, 40)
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
      setRoute(parseRoute(window.location.pathname))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    const meta = ROUTE_META[route]
    document.title = meta.title
    const setMeta = (selector: string, attr: string, value: string) => {
      const el = document.querySelector(selector)
      if (el) el.setAttribute(attr, value)
    }
    const cleanCanonical = canonicalUrl(route)
    setMeta('link[rel="canonical"]', 'href', cleanCanonical)
    setMeta('meta[name="description"]', 'content', meta.description)
    setMeta('meta[property="og:title"]', 'content', meta.title)
    setMeta('meta[property="og:description"]', 'content', meta.description)
    setMeta('meta[property="og:url"]', 'content', cleanCanonical)
    setMeta('meta[name="twitter:title"]', 'content', meta.title)
    setMeta('meta[name="twitter:description"]', 'content', meta.description)
  }, [route])

  useEffect(() => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.schema = 'tours'
    const graph = tours.map(tour => ({
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: tour.name,
      description: tour.summary,
      url: `${SITE.url}/#tour-${tour.id}`,
      touristType: 'Private tour',
      itinerary: {
        '@type': 'ItemList',
        itemListElement: tour.stops.map((stop, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: stop,
        })),
      },
      ...(tour.priceNumeric
        ? {
            offers: {
              '@type': 'Offer',
              price: String(tour.priceNumeric),
              priceCurrency: 'USD',
              availability: 'https://schema.org/InStock',
              url: `${SITE.url}/#tour-${tour.id}`,
            },
          }
        : {}),
      provider: {
        '@type': 'TravelAgency',
        name: SITE.name,
        url: `${SITE.url}/`,
      },
    }))
    script.textContent = JSON.stringify(graph)
    document.head.appendChild(script)
    return () => {
      script.remove()
    }
  }, [])

  const pickCategory = (c: 'All' | Category) => {
    setFilter(c)
    navigate('/', '#tours')
  }

  const handleCustomizeTour = (tour: Tour) => {
    setSelectedTour(tour)
    navigate('/', '#builder')
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal focus:px-4 focus:py-2 focus:text-white"
      >
        {t('skipToContent')}
      </a>

      <Header route={route} onNavigate={navigate} onPick={pickCategory} />

      <main id="main-content" className="min-h-[60vh]">
        {route === '/' && (
          <>
            <Hero />
            <Tours filter={filter} setFilter={setFilter} onCustomizeTour={handleCustomizeTour} />
            <About />
            <Reviews />
            <Builder selectedTour={selectedTour} />
          </>
        )}
        {route === '/privacy' && <PrivacyPage onBack={() => navigate('/')} />}
        {route === '/terms' && <TermsPage onBack={() => navigate('/')} />}
        {route === '/contact' && <ContactPage onBack={() => navigate('/')} />}
      </main>

      <Footer onNavigate={navigate} />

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
