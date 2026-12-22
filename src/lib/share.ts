import { SITE } from '../config'

const TRACKING_PARAM_EXACT = new Set([
  'fbclid',
  'gclid',
  'dclid',
  'gbraid',
  'wbraid',
  'msclkid',
  'igshid',
  'igsh',
  'fb_action_ids',
  'fb_action_types',
  'fb_source',
  'fb_ref',
  'mibextid',
  'mc_cid',
  'mc_eid',
  'srsltid',
  'ttclid',
  'twclid',
  '_ga',
  '_gl',
  '_hsenc',
  '_hsmi',
])

const TRACKING_PARAM_PREFIXES = ['aem_', 'utm_', 'hsa_', 'ga_']

function isTrackingParam(key: string): boolean {
  const lower = key.toLowerCase()
  if (TRACKING_PARAM_EXACT.has(lower)) return true
  return TRACKING_PARAM_PREFIXES.some(prefix => lower.startsWith(prefix))
}

/** Build a WhatsApp chat link with pre-filled message. */
export const wa = (msg: string, whatsappNumber?: string) => {
  const digits = (whatsappNumber || SITE.whatsapp).replace(/\D+/g, '')
  return `https://wa.me/${digits || SITE.whatsapp}?text=${encodeURIComponent(msg)}`
}

/** Remove fbclid, aem_*, and other tracking query parameters from a URL. */
export function cleanUrl(href = window.location.href): string {
  try {
    const u = new URL(href)
    const keysToDelete: string[] = []
    u.searchParams.forEach((_, key) => {
      if (isTrackingParam(key)) keysToDelete.push(key)
    })
    keysToDelete.forEach(k => u.searchParams.delete(k))
    return u.toString()
  } catch {
    return href
  }
}

/** Resolve consistent canonical origin: prefer explicit VITE_SITE_URL when set, otherwise active browser origin. */
export function resolveCanonicalOrigin(fallback?: string): string {
  const configured = (fallback || '').trim().replace(/\/+$/, '')
  const hasExplicitEnv = Boolean((import.meta.env.VITE_SITE_URL as string | undefined)?.trim())
  if (hasExplicitEnv && SITE.url) return SITE.url
  if (typeof window !== 'undefined' && window.location?.origin && !window.location.origin.startsWith('http://localhost')) {
    return window.location.origin.replace(/\/+$/, '')
  }
  return configured || SITE.url
}

/** Canonical URL for a given route path, always free of tracking params. */
export function canonicalUrl(pathname = window.location.pathname): string {
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`
  const normalized = cleanPath === '/' ? '/' : cleanPath.replace(/\/+$/, '')
  return `${resolveCanonicalOrigin()}${normalized}`
}

/** Clean shareable link for a tour or section, always stripped of tracking params. */
export function shareUrl(pathWithHash = '/'): string {
  const normalized = pathWithHash.startsWith('/') ? pathWithHash : `/${pathWithHash}`
  return cleanUrl(`${resolveCanonicalOrigin()}${normalized}`)
}

/** Send lead / newsletter payload to configured webhook endpoint if available. */
export async function sendLead(payload: Record<string, unknown>): Promise<boolean> {
  if (!SITE.webhook) return false
  try {
    const res = await fetch(SITE.webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        source: SITE.name,
        url: canonicalUrl(),
        submittedAt: new Date().toISOString(),
      }),
    })
    return res.ok
  } catch {
    return false
  }
}
