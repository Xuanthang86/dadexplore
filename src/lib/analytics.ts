import type { AdAttribution } from './types'

const ATTRIBUTION_KEY = 'dad_explore_ad_attribution'
const CONSENT_KEY = 'dad_explore_analytics_consent'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
    fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown }
    _fbq?: unknown
  }
}

export function captureAdAttribution(): AdAttribution | null {
  try {
    const u = new URL(window.location.href)
    const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'ttclid'] as const
    const found: AdAttribution = {}
    let hasAny = false
    for (const k of keys) {
      const val = u.searchParams.get(k)
      if (val) {
        found[k] = val
        hasAny = true
      }
    }
    if (hasAny) {
      found.landing_path = u.pathname
      found.referrer = document.referrer || undefined
      found.captured_at = new Date().toISOString()
      window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(found))
      return found
    }
    return getAdAttribution()
  } catch {
    return null
  }
}

export function getAdAttribution(): AdAttribution | null {
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AdAttribution
  } catch {
    return null
  }
}

export function hasAnalyticsConsent(): boolean {
  try {
    return window.localStorage.getItem(CONSENT_KEY) === 'accepted'
  } catch {
    return false
  }
}

export function loadGoogleTag(ga4Id: string) {
  const cleanId = ga4Id.trim()
  if (!cleanId || typeof document === 'undefined' || document.getElementById('dad-ga4-script')) return
  const s = document.createElement('script')
  s.id = 'dad-ga4-script'
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}`
  document.head.appendChild(s)
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args)
  }
  window.gtag('js', new Date())
  window.gtag('config', cleanId, { anonymize_ip: true })
}

export function loadMetaPixel(pixelId: string) {
  const cleanId = pixelId.trim()
  if (!cleanId || typeof document === 'undefined' || document.getElementById('dad-meta-pixel-script')) return
  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) {
        ;(fbq.callMethod as (...a: unknown[]) => void)(...args)
      } else {
        fbq.queue?.push(args)
      }
    } as NonNullable<Window['fbq']>
    fbq.queue = []
    fbq.loaded = true
    fbq.version = '2.0'
    fbq.push = fbq
    window.fbq = fbq
    window._fbq = fbq
  }
  const s = document.createElement('script')
  s.id = 'dad-meta-pixel-script'
  s.async = true
  s.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.appendChild(s)
  window.fbq('init', cleanId)
  window.fbq('track', 'PageView')
}

export function loadGtm(gtmId: string) {
  const cleanId = gtmId.trim()
  if (!cleanId || typeof document === 'undefined' || document.getElementById('dad-gtm-script')) return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' })
  const s = document.createElement('script')
  s.id = 'dad-gtm-script'
  s.async = true
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(cleanId)}`
  document.head.appendChild(s)
}

export function trackEvent(
  eventName: 'page_view' | 'view_tour' | 'generate_lead' | 'contact_whatsapp' | 'newsletter_signup',
  params?: Record<string, string | number | boolean | undefined>
) {
  try {
    if (!hasAnalyticsConsent()) return
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params ?? {})
    }
    if (typeof window.fbq === 'function') {
      const fbMap: Record<typeof eventName, string> = {
        page_view: 'PageView',
        view_tour: 'ViewContent',
        generate_lead: 'Lead',
        contact_whatsapp: 'Contact',
        newsletter_signup: 'CompleteRegistration',
      }
      window.fbq('track', fbMap[eventName], params ?? {})
    }
  } catch {
    // ignore analytics runtime failures
  }
}

export function updateVerificationMeta(gscCode?: string) {
  const code = (gscCode || '').trim()
  if (!code || typeof document === 'undefined') return
  let meta = document.querySelector('meta[name="google-site-verification"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute('name', 'google-site-verification')
    document.head.appendChild(meta)
  }
  meta.setAttribute('content', code)
}
