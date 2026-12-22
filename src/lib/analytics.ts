import { SITE } from '../config'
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

const VISITOR_ID_KEY = 'dad_explore_visitor_id'

function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY)
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`
    window.localStorage.setItem(VISITOR_ID_KEY, generated)
    return generated
  } catch {
    return `${Date.now().toString(36)}_anon`
  }
}

function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop'
  const w = window.innerWidth
  if (w < 768) return 'mobile'
  if (w < 1024) return 'tablet'
  return 'desktop'
}

export type TrackedEventName =
  | 'page_view'
  | 'view_tour'
  | 'generate_lead'
  | 'contact_whatsapp'
  | 'newsletter_signup'

let lastPageTrackKey = ''
let lastPageTrackTime = 0

export function trackSiteEvent(
  eventType: TrackedEventName,
  options?: { path?: string; label?: string; lang?: 'en' | 'vi' }
) {
  try {
    if (typeof window === 'undefined') return
    const rawPath = (options?.path ?? window.location.pathname).split('?')[0].split('#')[0] || '/'
    if (rawPath.startsWith('/admin') || rawPath.startsWith('/login') || rawPath.startsWith('/dang-nhap')) return

    if (eventType === 'page_view') {
      const now = Date.now()
      const key = `${rawPath}:${options?.lang ?? ''}`
      if (key === lastPageTrackKey && now - lastPageTrackTime < 1500) return
      lastPageTrackKey = key
      lastPageTrackTime = now
    }

    const attr = getAdAttribution()
    const payload = JSON.stringify({
      eventType,
      path: rawPath.slice(0, 180),
      label: options?.label?.slice(0, 120),
      visitorId: getOrCreateVisitorId(),
      device: detectDeviceType(),
      referrer: document.referrer || undefined,
      utmSource: attr?.utm_source,
      utmMedium: attr?.utm_medium,
      utmCampaign: attr?.utm_campaign,
      lang: options?.lang ?? (document.documentElement.lang === 'vi' ? 'vi' : 'en'),
    })

    const endpoint = `${SITE.apiBase}/public/track`
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' })
      navigator.sendBeacon(endpoint, blob)
      return
    }
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => undefined)
  } catch {
    // ignore analytics runtime failures
  }
}

export function trackEvent(
  eventName: TrackedEventName,
  params?: Record<string, string | number | boolean | undefined>
) {
  try {
    const label =
      typeof params?.tour_name === 'string'
        ? params.tour_name
        : typeof params?.source === 'string'
          ? params.source
          : undefined
    trackSiteEvent(eventName, { label })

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
