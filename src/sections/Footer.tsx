import { FormEvent, useEffect, useState } from 'react'
import { DEFAULT_LOGO_URL, resolveBrandLogo, SITE } from '../config'
import { trackEvent } from '../lib/analytics'
import { fetchPublicStats, subscribeNewsletter } from '../lib/api'
import { useI18n } from '../lib/i18n'
import { sendLead, wa } from '../lib/share'
import type { PublicSiteStats } from '../lib/types'

interface FooterProps {
  route?: string
  onNavigate: (path: string, hash?: string) => void
  settings?: Record<string, string>
}

export default function Footer({ route = '', onNavigate, settings }: FooterProps) {
  const { t, lang } = useI18n()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')
  const [isError, setIsError] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [visitStats, setVisitStats] = useState<PublicSiteStats | null>(null)

  const showVisitStats = settings?.public_stats_enabled !== 'false'

  useEffect(() => {
    if (!showVisitStats) return
    let active = true
    const loadStats = () => {
      fetchPublicStats().then(res => {
        if (active && res.ok && res.data) setVisitStats(res.data)
      })
    }
    loadStats()
    const timer = window.setInterval(loadStats, 60_000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [showVisitStats])

  const activeEmail = settings?.contact_email || SITE.email
  const activeWa = settings?.whatsapp_number || SITE.whatsapp
  const activeSubscribers = settings?.subscribers_label || SITE.subscribers
  const activeShortName = settings?.short_name || SITE.shortName
  const activeName = settings?.site_name || SITE.name
  const activeUrl = (settings?.site_url || SITE.url).replace(/^https?:\/\//, '')
  const socialLinks: Record<string, string> = {
    Facebook: settings?.social_facebook || SITE.social.Facebook,
    Instagram: settings?.social_instagram || SITE.social.Instagram,
    TikTok: settings?.social_tiktok || SITE.social.TikTok,
  }

  const sub = async (e: FormEvent) => {
    e.preventDefault()
    const clean = email.trim()
    if (!clean) return
    setSubmitting(true)
    setStatus('')
    setIsError(false)
    const res = await subscribeNewsletter(clean, lang, 'footer')
    setSubmitting(false)
    if (res.ok) {
      trackEvent('newsletter_signup', { lang })
      setStatus(t('newsletterDone'))
      setEmail('')
      return
    }
    if (SITE.webhook && (await sendLead({ type: 'newsletter', email: clean }))) {
      trackEvent('newsletter_signup', { lang })
      setStatus(t('newsletterDone'))
      setEmail('')
      return
    }
    setIsError(true)
    setStatus(
      res.backendUnavailable
        ? lang === 'vi'
          ? 'Máy chủ bản tin chưa kết nối ở môi trường xem trước. Vui lòng thử lại khi triển khai hoặc liên hệ email trực tiếp.'
          : 'Newsletter API is not connected in this preview environment. Please contact us directly by email.'
        : res.error || (lang === 'vi' ? 'Đăng ký thất bại. Vui lòng thử lại.' : 'Subscription failed. Please try again.')
    )
  }

  const linkCls = (target: string, matchPrefix = false) => {
    const isActive = matchPrefix ? route === target || route.startsWith(`${target}/`) : route === target
    return isActive ? 'font-semibold text-amber transition-colors' : 'hover:text-amber transition-colors'
  }
  const waMsg = lang === 'vi' ? 'Xin chào DAD Explore!' : 'Hi DAD Explore!'
  const waLink = wa(waMsg, activeWa)

  return (
    <footer id="contact" className="w-full overflow-x-clip bg-ink pb-24 pt-10 text-ivory/90 md:pb-10">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 sm:px-6 lg:px-8 md:grid-cols-12">
        <div className="min-w-0 md:col-span-4">
          <a
            href="/"
            onClick={e => {
              e.preventDefault()
              onNavigate('/')
            }}
            aria-label={activeShortName}
            className="flex w-full justify-center py-1 transition-opacity hover:opacity-90"
          >
            <img
              src={resolveBrandLogo(settings?.logo_url)}
              alt={activeShortName}
              referrerPolicy="no-referrer"
              onError={e => {
                if (e.currentTarget.src.endsWith(DEFAULT_LOGO_URL)) return
                e.currentTarget.src = DEFAULT_LOGO_URL
              }}
              className="h-20 w-auto object-contain brightness-125 sm:h-24"
            />
          </a>
          <p className="mt-2.5 text-justify text-sm leading-relaxed text-ivory/80">{t('footerSummary')}</p>
          <p className="mt-3 break-words text-xs text-ivory/65">{SITE.location} - {activeEmail}</p>
          <p className="mt-1.5 break-words text-xs text-ivory/80">
            <span className="font-semibold text-ivory">WhatsApp: </span>
            {SITE.whatsappNumbers.map((num, idx) => (
              <span key={num.digits}>
                {idx > 0 && <span className="text-ivory/45"> · </span>}
                <a
                  href={wa(waMsg, num.digits)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('contact_whatsapp', { source: 'footer' })}
                  className="hover:text-amber transition-colors"
                >
                  {num.display}
                </a>
              </span>
            ))}
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5 text-xs font-medium sm:gap-2">
            {Object.entries(socialLinks).map(([n, u]) => (
              <a
                key={n}
                className="whitespace-nowrap rounded-full border border-ivory/25 px-2.5 py-1 hover:border-amber hover:text-amber sm:px-3"
                href={u}
                target="_blank"
                rel="noopener noreferrer"
              >
                {n}
              </a>
            ))}
            <a
              className="whitespace-nowrap rounded-full border border-ivory/25 px-2.5 py-1 hover:border-amber hover:text-amber sm:px-3"
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('contact_whatsapp', { source: 'footer' })}
            >
              WhatsApp
            </a>
          </div>
        </div>

        <nav aria-label="Footer" className="grid min-w-0 grid-cols-2 gap-6 text-sm md:col-span-4">
          <div className="flex flex-col gap-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-ivory/50">
              {lang === 'vi' ? 'Khám phá' : 'Explore'}
            </p>
            <a className={linkCls('/tours', true)} href="/tours" onClick={e => { e.preventDefault(); onNavigate('/tours') }}>{t('tours')}</a>
            <a className={linkCls('/cars')} href="/cars" onClick={e => { e.preventDefault(); onNavigate('/cars') }}>{t('privateCars')}</a>
            <a className={linkCls('/about')} href="/about" onClick={e => { e.preventDefault(); onNavigate('/about') }}>{t('about')}</a>
            <a className={linkCls('/blog', true)} href="/blog" onClick={e => { e.preventDefault(); onNavigate('/blog') }}>{t('guide')}</a>
            <a className={linkCls('/faq')} href="/faq" onClick={e => { e.preventDefault(); onNavigate('/faq') }}>{t('faq')}</a>
            <a className={linkCls('/contact')} href="/contact" onClick={e => { e.preventDefault(); onNavigate('/contact') }}>{t('contact')}</a>
          </div>
          <div className="flex flex-col gap-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-ivory/50">
              {lang === 'vi' ? 'Chính sách' : 'Policies'}
            </p>
            <a className={linkCls('/booking-policy')} href="/booking-policy" onClick={e => { e.preventDefault(); onNavigate('/booking-policy') }}>{t('bookingPolicy')}</a>
            <a className={linkCls('/payment')} href="/payment" onClick={e => { e.preventDefault(); onNavigate('/payment') }}>{t('paymentPolicy')}</a>
            <a className={linkCls('/cancellation')} href="/cancellation" onClick={e => { e.preventDefault(); onNavigate('/cancellation') }}>{t('cancellationPolicy')}</a>
            <a className={linkCls('/refund')} href="/refund" onClick={e => { e.preventDefault(); onNavigate('/refund') }}>{t('refundPolicy')}</a>
            <a className={linkCls('/terms')} href="/terms" onClick={e => { e.preventDefault(); onNavigate('/terms') }}>{t('termsConditions')}</a>
            <a className={linkCls('/privacy')} href="/privacy" onClick={e => { e.preventDefault(); onNavigate('/privacy') }}>{t('privacyPolicy')}</a>
          </div>
        </nav>

        <div className="flex min-w-0 flex-col justify-between gap-6 md:col-span-4">
          <form onSubmit={sub} className="min-w-0">
            <label htmlFor="nl" className="text-sm font-semibold text-ivory">
              {t('newsletterTitle')}
            </label>
            <p className="mt-1 text-justify text-xs text-ivory/70">
              {t('newsletterSub').replace('{count}', activeSubscribers)}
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
                disabled={submitting}
                className="shrink-0 rounded-lg bg-amber px-4 py-2 text-sm font-bold text-ink hover:brightness-95 disabled:opacity-60"
              >
                {submitting ? '...' : t('subscribe')}
              </button>
            </div>
            {status && (
              <p role="status" className={`mt-2 text-xs ${isError ? 'text-red-300' : 'text-amber-soft'}`}>
                {status}
              </p>
            )}
          </form>

          {showVisitStats && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border border-ivory/15 bg-ivory/5 px-4 py-3 text-xs">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                <span className="text-ivory/70">{lang === 'vi' ? 'Đang trực tuyến:' : 'Online now:'}</span>
                <strong className="font-semibold text-amber-soft">
                  {visitStats ? visitStats.onlineNow.toLocaleString('en-US') : '-'}
                </strong>
              </div>
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-ivory/70">{lang === 'vi' ? 'Hôm nay:' : 'Today:'}</span>
                <strong className="font-semibold text-ivory">
                  {visitStats ? visitStats.todayVisits.toLocaleString('en-US') : '-'}
                </strong>
              </div>
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-ivory/70">{lang === 'vi' ? 'Tháng này:' : 'This month:'}</span>
                <strong className="font-semibold text-ivory">
                  {visitStats ? visitStats.monthVisits.toLocaleString('en-US') : '-'}
                </strong>
              </div>
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-ivory/70">{lang === 'vi' ? 'Tổng truy cập:' : 'Total visits:'}</span>
                <strong className="font-semibold text-amber-soft">
                  {visitStats ? visitStats.totalVisits.toLocaleString('en-US') : '-'}
                </strong>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto mt-8 flex max-w-[1440px] flex-col items-center justify-center gap-1 border-t border-ivory/15 px-4 pt-5 text-center text-xs text-ivory/70 sm:px-6 lg:px-8">
        <p>Copyright © {new Date().getFullYear()} by {activeName}. {t('heroTitle')}.</p>
        <p className="text-ivory/55">{activeUrl}</p>
      </div>
    </footer>
  )
}
