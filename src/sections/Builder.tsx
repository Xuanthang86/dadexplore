import { FormEvent, useState } from 'react'
import { wa, sendLead } from '../lib/share'
import { SITE } from '../config'
import { useI18n } from '../lib/i18n'

const interests = ['Hue', 'My Son', 'Hai Van Pass', 'Sunrise hikes', 'Hoi An', 'Ba Na Hills', 'Food & markets']
const cars = ['4 seats', '7 seats', '9 seats', '16 seats']

export default function Builder() {
  const { t } = useI18n()
  const [f, setF] = useState({ name: '', date: '', pax: 2, car: '4 seats', budget: '', notes: '' })
  const [picked, setPicked] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const toggle = (i: string) => setPicked(p => p.includes(i) ? p.filter(x => x !== i) : [...p, i])
  const message = () => [`Hi DAD Explore, I'd like a custom trip.`, `Name: ${f.name || '-'}`, `Start date: ${f.date || 'flexible'}`, `Guests: ${f.pax}`, `Car: ${f.car}`,
    `Interests: ${picked.join(', ') || 'open'}`, `Budget: ${f.budget || 'to discuss'}`, f.notes && `Notes: ${f.notes}`].filter(Boolean).join('\n')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await sendLead({ ...f, interests: picked, message: message() })
    setStatus(ok ? 'Sent. We will reply within a day.' : SITE.webhook ? 'Could not send. Please use WhatsApp or email below.' : 'Choose WhatsApp or email below to send your request.')
  }
  const input = 'mt-1 w-full rounded-lg border border-sand bg-white px-3 py-2'
  return (
    <section id="builder" className="bg-sand py-16">
      <form onSubmit={submit} className="mx-auto max-w-3xl px-4">
        <h2 className="text-3xl font-bold md:text-4xl">{t('customize')}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Your name<input className={input} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
          <label className="text-sm font-medium">Start date<input type="date" className={input} value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></label>
          <label className="text-sm font-medium">Guests<input type="number" min={1} max={40} className={input} value={f.pax} onChange={e => setF({ ...f, pax: +e.target.value })} /></label>
          <label className="text-sm font-medium">Car size<select className={input} value={f.car} onChange={e => setF({ ...f, car: e.target.value })}>{cars.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className="text-sm font-medium sm:col-span-2">Estimated budget (USD, total)<input className={input} placeholder="e.g. 300" value={f.budget} onChange={e => setF({ ...f, budget: e.target.value })} /></label>
        </div>
        <fieldset className="mt-5"><legend className="text-sm font-medium">What interests you?</legend>
          <div className="mt-2 flex flex-wrap gap-2">{interests.map(i => <button type="button" key={i} aria-pressed={picked.includes(i)} onClick={() => toggle(i)} className={`rounded-full border px-3 py-1 text-sm ${picked.includes(i) ? 'border-teal bg-teal text-white' : 'border-sand bg-white'}`}>{i}</button>)}</div>
        </fieldset>
        <label className="mt-5 block text-sm font-medium">Anything else?<textarea rows={3} className={input} value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></label>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={wa(message())} target="_blank" rel="noopener noreferrer" className="rounded-full bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-dark">{t('send')}</a>
          <a href={`mailto:${SITE.email}?subject=${encodeURIComponent('Custom trip request')}&body=${encodeURIComponent(message())}`} className="rounded-full border border-teal px-6 py-3 font-semibold text-teal">{t('email')}</a>
          {SITE.webhook && <button className="rounded-full bg-amber px-6 py-3 font-semibold">Send request</button>}
        </div>
        {status && <p role="status" className="mt-4 text-sm">{status}</p>}
      </form>
    </section>
  )
}
