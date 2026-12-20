import { FormEvent, useEffect, useState } from 'react'
import { SITE } from '../config'
import { Tour } from '../data/tours'
import { useI18n } from '../lib/i18n'
import { sendLead, wa } from '../lib/share'

const interestOptions = [
  'Da Nang City Tour',
  'Ba Na Hills',
  'Hai Van Pass & Hue',
  'Hoi An Ancient Town',
  'My Son Sanctuary',
  'Sunrise hikes',
  'Food & local markets',
]

const cars = [...SITE.fleet]

const tourInterestMap: Record<string, string> = {
  'danang-city': 'Da Nang City Tour',
  'bana-hills': 'Ba Na Hills',
  'hue-haivan': 'Hai Van Pass & Hue',
  hoian: 'Hoi An Ancient Town',
  combo: 'Da Nang City Tour',
}

interface BuilderProps {
  selectedTour: Tour | null
}

export default function Builder({ selectedTour }: BuilderProps) {
  const { t, lang } = useI18n()
  const [f, setF] = useState({
    name: '',
    email: '',
    date: '',
    pax: 2,
    car: cars[0] as string,
    pickup: '',
    budget: '',
    notes: '',
  })
  const [picked, setPicked] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!selectedTour) return
    const mapped = tourInterestMap[selectedTour.id]
    if (mapped) {
      setPicked(prev => (prev.includes(mapped) ? prev : [...prev, mapped]))
    }
    setF(prev => ({
      ...prev,
      notes: prev.notes
        ? prev.notes
        : `Interested in: ${selectedTour.name}${selectedTour.price ? ` (${selectedTour.price})` : ''}`,
    }))
  }, [selectedTour])

  const toggle = (i: string) =>
    setPicked(p => (p.includes(i) ? p.filter(x => x !== i) : [...p, i]))

  const message = () =>
    [
      `Hi DAD Explore, I'd like to plan a private trip.`,
      `Name: ${f.name || '-'}`,
      f.email ? `Email: ${f.email}` : '',
      `Start date: ${f.date || 'flexible'}`,
      `Guests: ${f.pax}`,
      `Car: ${f.car}`,
      f.pickup ? `Pickup: ${f.pickup}` : '',
      `Interests: ${picked.join(', ') || 'open to suggestions'}`,
      `Budget: ${f.budget || 'to discuss'}`,
      f.notes ? `Notes: ${f.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n')

  const formattedMsg = message()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedMsg)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!SITE.webhook) {
      setStatus(t('noWebhookHint'))
      return
    }
    setSubmitting(true)
    const ok = await sendLead({
      type: 'custom_trip',
      ...f,
      interests: picked,
      message: formattedMsg,
      lang,
    })
    setSubmitting(false)
    setStatus(ok ? t('webhookSent') : t('webhookError'))
  }

  const input = 'mt-1 w-full rounded-lg border border-sand bg-white px-3 py-2 text-sm'

  return (
    <section id="builder" className="bg-sand py-16">
      <form onSubmit={submit} className="mx-auto max-w-3xl px-4">
        <h2 className="text-3xl font-bold md:text-4xl">{t('builderTitle')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/80">{t('builderSub')}</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            {t('yourName')}
            <input
              className={input}
              placeholder={t('namePlaceholder')}
              value={f.name}
              onChange={e => setF({ ...f, name: e.target.value })}
            />
          </label>
          <label className="text-sm font-medium">
            {t('contactEmail')}
            <input
              type="email"
              className={input}
              placeholder={t('emailPlaceholder')}
              value={f.email}
              onChange={e => setF({ ...f, email: e.target.value })}
            />
          </label>
          <label className="text-sm font-medium">
            {t('startDate')}
            <input
              type="date"
              className={input}
              value={f.date}
              onChange={e => setF({ ...f, date: e.target.value })}
            />
          </label>
          <label className="text-sm font-medium">
            {t('guests')}
            <input
              type="number"
              min={1}
              max={40}
              className={input}
              value={f.pax}
              onChange={e => setF({ ...f, pax: Math.max(1, Number(e.target.value) || 1) })}
            />
          </label>
          <label className="text-sm font-medium">
            {t('carSize')}
            <select
              className={input}
              value={f.car}
              onChange={e => setF({ ...f, car: e.target.value })}
            >
              {cars.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            {t('budgetLabel')}
            <input
              className={input}
              placeholder={t('budgetPlaceholder')}
              value={f.budget}
              onChange={e => setF({ ...f, budget: e.target.value })}
            />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            {t('pickupLocation')}
            <input
              className={input}
              placeholder={t('pickupPlaceholder')}
              value={f.pickup}
              onChange={e => setF({ ...f, pickup: e.target.value })}
            />
          </label>
        </div>

        <fieldset className="mt-5">
          <legend className="text-sm font-medium">{t('interestsLegend')}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {interestOptions.map(i => (
              <button
                type="button"
                key={i}
                aria-pressed={picked.includes(i)}
                onClick={() => toggle(i)}
                className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                  picked.includes(i)
                    ? 'border-teal bg-teal text-white'
                    : 'border-sand bg-white hover:border-teal'
                }`}
              >
                {i}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="mt-5 block text-sm font-medium">
          {t('notesLabel')}
          <textarea
            rows={3}
            className={input}
            placeholder={t('notesPlaceholder')}
            value={f.notes}
            onChange={e => setF({ ...f, notes: e.target.value })}
          />
        </label>

        <div className="mt-5 rounded-xl border border-sand bg-white/80 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink/65">
              {t('previewLabel')}
            </p>
            <button
              type="button"
              onClick={handleCopy}
              className="text-xs font-semibold text-teal hover:underline"
            >
              {copied ? t('messageCopied') : t('copyMessage')}
            </button>
          </div>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink/85">
            {formattedMsg}
          </pre>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={wa(formattedMsg)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-teal px-6 py-3 text-sm font-semibold text-white hover:bg-teal-dark"
          >
            {t('send')}
          </a>
          <a
            href={`mailto:${SITE.email}?subject=${encodeURIComponent('Custom trip request - DAD Explore')}&body=${encodeURIComponent(formattedMsg)}`}
            className="rounded-full border border-teal bg-white px-6 py-3 text-sm font-semibold text-teal hover:bg-teal hover:text-white"
          >
            {t('email')}
          </a>
          {SITE.webhook && (
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-amber px-6 py-3 text-sm font-semibold text-ink hover:brightness-95 disabled:opacity-60"
            >
              {submitting ? t('sending') : t('sendWebhook')}
            </button>
          )}
        </div>

        {status && (
          <p role="status" className="mt-4 text-sm font-medium text-teal-dark">
            {status}
          </p>
        )}
      </form>
    </section>
  )
}
