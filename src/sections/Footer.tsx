import { FormEvent, useState } from 'react'
import type { AppRoute } from '../components/Header'
import { SITE } from '../config'
import { useI18n } from '../lib/i18n'
import { sendLead, wa } from '../lib/share'

interface FooterProps {
  onNavigate: (path: AppRoute, hash?: string) => void
}

export default function Footer({ onNavigate }: FooterProps) {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')

  const sub = async (e: FormEvent) => {
    e.preventDefault()
    const ok = await sendLead({ type: 'newsletter', email })
    if (ok) {
      setStatus(t('newsletterDone'))
      setEmail('')
      return
    }
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('Newsletter signup - DAD Explore')}&body=${encodeURIComponent(`Please add ${email} to DAD Explore travel notes.`)}`
    setStatus(t('newsletterFallback'))
    setEmail('')
  }

  const a = 'hover:text-amber transition-colors'

  return (
    <footer id="contact" className="bg-ink pb-24 pt-12 text-ivory/90">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-3">
        <div>
          <a
            href="/"
            onClick={e => {
              e.preventDefault()
              onNavigate('/', '#top')
            }}
            className="font-serif text-xl font-bold text-ivory"
          >
            {SITE.shortName}
          </a>
          <p className="mt-2 text-sm leading-relaxed text-ivory/80">{t('footerSummary')}</p>
          <p className="mt-3 text-xs text-ivory/65">{SITE.location} · {SITE.email}</p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-2 text-sm">
          <a
            className={a}
            href="/#about"
            onClick={e => {
              e.preventDefault()
              onNavigate('/', '#about')
            }}
          >
            {t('about')}
          </a>
          <a
            className={a}
            href="/#tours"
            onClick={e => {
              e.preventDefault()
              onNavigate('/', '#tours')
            }}
          >
            {t('tours')}
          </a>
          <a
            className={a}
            href="/privacy"
            onClick={e => {
              e.preventDefault()
              onNavigate('/privacy')
            }}
          >
            {t('privacyPolicy')}
          </a>
          <a
            className={a}
            href="/terms"
            onClick={e => {
              e.preventDefault()
              onNavigate('/terms')
            }}
          >
            {t('termsConditions')}
          </a>
          <a
            className={a}
            href="/contact"
            onClick={e => {
              e.preventDefault()
              onNavigate('/contact')
            }}
          >
            {t('contact')}
          </a>
          {Object.entries(SITE.social).map(([n, u]) => (
            <a key={n} className={a} href={u} target="_blank" rel="noopener noreferrer">
              {n}
            </a>
          ))}
          <a className={a} href={wa('Hi DAD Explore!')} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        </nav>

        <form onSubmit={sub}>
          <label htmlFor="nl" className="text-sm font-medium text-ivory">
            {t('newsletterTitle')}
          </label>
          <p className="mt-1 text-xs text-ivory/70">
            {t('newsletterSub').replace('{count}', SITE.subscribers)}
          </p>
          <div className="mt-2.5 flex gap-2">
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
              className="rounded-lg bg-amber px-4 py-2 text-sm font-semibold text-ink hover:brightness-95"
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
      <div className="mx-auto mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-ivory/15 px-4 pt-6 max-w-6xl text-xs text-ivory/60">
        <p>© {new Date().getFullYear()} {SITE.name}. {SITE.tagline}.</p>
        <p>{SITE.url.replace(/^https?:\/\//, '')}</p>
      </div>
    </footer>
  )
}
