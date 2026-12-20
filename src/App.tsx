import { useEffect, useState } from 'react'
import { Category, tours } from './data/tours'
import Header from './components/Header'
import Hero from './sections/Hero'
import Tours from './sections/Tours'
import About from './sections/About'
import Reviews from './sections/Reviews'
import Builder from './sections/Builder'
import Footer from './sections/Footer'
import { SITE } from './config'
import { wa } from './lib/share'

export default function App() {
  const [filter, setFilter] = useState<'All' | Category>('All')
  useEffect(() => {
    const s = document.createElement('script'); s.type = 'application/ld+json'
    s.textContent = JSON.stringify(tours.map(t => ({ '@context': 'https://schema.org', '@type': 'TouristTrip', name: t.name, description: t.summary, touristType: 'Private tour', itinerary: { '@type': 'ItemList', itemListElement: t.stops.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x })) }, provider: { '@type': 'TravelAgency', name: SITE.name } })))
    document.head.appendChild(s); return () => { s.remove() }
  }, [])
  const pick = (c: 'All' | Category) => { setFilter(c); document.getElementById('tours')?.scrollIntoView() }
  return (<>
    <Header onPick={pick} />
    <main><Hero /><Tours filter={filter} setFilter={setFilter} /><About /><Reviews /><Builder /></main>
    <Footer />
    <a href={wa('Hi DAD Explore, I would like to plan a trip.')} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"
       className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-teal px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-teal-dark">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.300 1.200-1.800 1.200-.5.100-1 .200-3.200-.700-2.700-1.100-4.400-3.800-4.600-4-.100-.200-1.100-1.400-1.100-2.700s.7-1.900.9-2.200c.2-.2.500-.3.700-.3h.5c.2 0 .4 0 .6.500l.8 2c.1.200.100.400 0 .500l-.4.600c-.1.100-.3.300-.1.600.2.300.8 1.300 1.700 2.100 1.100 1 2.100 1.300 2.400 1.500.3.100.5.100.6-.1l.9-1.100c.2-.3.400-.2.600-.1l1.900.9c.3.100.5.200.5.300.1.200.1.800-.1 1.500Z"/></svg>
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  </>)
}
