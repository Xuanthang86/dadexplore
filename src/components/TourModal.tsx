import { useEffect } from 'react'
import { Tour } from '../data/tours'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

export default function TourModal({ tour, onClose }: { tour: Tour; onClose: () => void }) {
  const { t } = useI18n()
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const msg = `Hi DAD Explore, I'd like to book: ${tour.name}${tour.price ? ' (' + tour.price + ')' : ''}.`
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/50" onClick={onClose} role="dialog" aria-modal="true" aria-label={tour.name}>
      <aside className="h-full w-full max-w-md overflow-y-auto bg-ivory p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="float-right text-2xl" aria-label="Close">×</button>
        <h3 className="pr-8 text-2xl font-bold">{tour.name}</h3>
        <p className="mt-1 text-sm text-ink/70">{t('duration')}: {tour.duration}</p>
        <p className="mt-4">{tour.summary}</p>
        <h4 className="mt-6 font-semibold">{t('stops')}</h4>
        <ol className="mt-2 space-y-2 border-l-2 border-teal/30 pl-4">
          {tour.stops.map(s => <li key={s} className="text-sm">{s}</li>)}
        </ol>
        <a href={wa(msg)} target="_blank" rel="noopener noreferrer" className="mt-8 block rounded-full bg-teal py-3 text-center font-semibold text-white hover:bg-teal-dark">{t('bookWa')}</a>
      </aside>
    </div>
  )
}
