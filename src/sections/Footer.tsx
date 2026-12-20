import { FormEvent, useState } from 'react'
import { SITE } from '../config'
import { subscribeNewsletter } from '../lib/api'
import { useI18n } from '../lib/i18n'
import { sendLead, wa } from '../lib/share'

interface FooterProps {
  onNavigate: (path: string, hash?: string) => void
}

export default function Footer({ onNavigate }: FooterProps) {
  const { t, lang } = useI18n()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')

  const sub = async (e: FormEvent) => {
    e.preventDefault()
    const res = await subscribeNewsletter(email.trim(), lang)
    if (res.ok) {
      setStatus(t('newsletterDone'))
      setEmail('')
      return
    }
    if (SITE.webhook && (await sendLead({ type: 'newsletter', email: email.trim() }))) {
      setStatus(t('newsletterDone'))
      setEmail('')
      return
    }
    setStatus(t('newsletterFallback'))
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('Newsletter signup - DAD Explore')}&body=${encodeURIComponent(`Please add ${email.trim()} to DAD Explore travel notes.`)}`
    setEmail('')
  }

  const a = 'hover:text-amber transition-colors'

  return (
    <footer id="contact" className="bg-ink pb-20 pt-14 text-ivory/90">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 md:grid-cols-12">
        <div className="md:col-span-4">
          <a
            href="/"
            onClick={e => {
              e.preventDefault()
              onNavigate('/', '#top')
            }}
            className="font-serif text-2xl font-bold text-ivory"
          >
            {SITE.shortName}
          </a>
          <p className="mt-2.5 text-sm leading-relaxed text-ivory/80">{t('footerSummary')}</p>
          <p className="mt-3 text-xs text-ivory/65">{SITE.location} · {SITE.email}</p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
            {Object.entries(SITE.social).map(([n, u]) => (
              <a
                key={n}
                className="rounded-full border border-ivory/25 px-3 py-1 hover:border-amber hover:text-amber"
                href={u}
                target="_blank"
                rel="noopener noreferrer"
              >
                {n}
              </a>
            ))}
            <a
              className="rounded-full border border-ivory/25 px-3 py-1 hover:border-amber hover:text-amber"
              href={wa('Hi DAD Explore!')}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
          </div>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-2.5 text-sm md:col-span-4">
          <a className={a} href="/#tours" onClick={e => { e.preventDefault(); onNavigate('/', '#tours') }}>{t('tours')}</a>
          <a className={a} href="/privacy" onClick={e => { e.preventDefault(); onNavigate('/privacy') }}>{t('privacyPolicy')}</a>
          <a className={a} href="/#cars" onClick={e => { e.preventDefault(); onNavigate('/', '#cars') }}>{t('privateCars')}</a>
          <a className={a} href="/terms" onClick={e => { e.preventDefault(); onNavigate('/terms') }}>{t('termsConditions')}</a>
          <a className={a} href="/#about" onClick={e => { e.preventDefault(); onNavigate('/', '#about') }}>{t('about')}</a>
          <a className={a} href="/cancellation" onClick={e => { e.preventDefault(); onNavigate('/cancellation') }}>{t('cancellationPolicy')}</a>
          <a className={a} href="/#faq" onClick={e => { e.preventDefault(); onNavigate('/', '#faq') }}>{t('faq')}</a>
          <a className={a} href="/payment" onClick={e => { e.preventDefault(); onNavigate('/payment') }}>{t('paymentPolicy')}</a>
          <a className={a} href="/contact" onClick={e => { e.preventDefault(); onNavigate('/contact') }}>{t('contact')}</a>
          <a className={a} href="/refund" onClick={e => { e.preventDefault(); onNavigate('/refund') }}>{t('refundPolicy')}</a>
          <a className={a} href="/booking-policy" onClick={e => { e.preventDefault(); onNavigate('/booking-policy') }}>{t('bookingPolicy')}</a>
          <a className="text-ivory/60 hover:text-amber" href="/admin" onClick={e => { e.preventDefault(); onNavigate('/admin') }}>Admin CMS</a>
        </nav>

        <form onSubmit={sub} className="md:col-span-4">
          <label htmlFor="nl" className="text-sm font-semibold text-ivory">
            {t('newsletterTitle')}
          </label>
          <p className="mt-1 text-xs text-ivory/70">
            {t('newsletterSub').replace('{count}', SITE.subscribers)}
          </p>
          <div className="mt-3 flex gap-2">
            <input
              id="nl"
              type="email"
              required
              placeholder={t('yourEmail')}
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="min-w-0 flex-1 rounded-lg px-3 py-2 text-sm text-ink"
            />
            <button
              type="submit"
              className="rounded-lg bg-amber px-4 py-2 text-sm font-bold text-ink hover:brightness-95"
            >
              {t('subscribe')}
            </button>
          </div>
          {status && (
            <p role="status" className="mt-2 text-xs text-amber-soft">
              {status}
            </p>
          )}
        </form>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-ivory/15 px-4 pt-6 text-xs text-ivory/60">
        <p>© {new Date().getFullYear()} {SITE.name}. {SITE.tagline}.</p>
        <p>{SITE.url.replace(/^https?:\/\//, '')}</p>
      </div>
    </footer>
  )
}
