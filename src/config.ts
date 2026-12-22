// Update with your real production domain, WhatsApp number, email, and social links before deploying.
const rawSiteUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim() || 'https://dadexplore.com'

export const DEFAULT_LOGO_URL = '/images/dad-logo.png'

export function resolveBrandLogo(raw?: string | null): string {
  const url = String(raw ?? '').trim()
  if (!url) return DEFAULT_LOGO_URL
  if (/dadlogo_6216b8b7/i.test(url)) return DEFAULT_LOGO_URL
  return url
}

export const SITE = {
  name: 'DAD Explore Travel and Tours',
  shortName: 'DAD Explore',
  tagline: 'Travel as a Local',
  url: rawSiteUrl.replace(/\/+$/, ''),
  founder: 'Hoang Ngo',
  location: 'Da Nang, Vietnam',
  airportCode: 'DAD',
  areaServed: ['Da Nang', 'Hoi An', 'Hue', 'Central Vietnam'],
  whatsapp: '84905770120', // International format without '+'
  whatsappDisplay: '+84 905 770 120 · +84 905 875 052 · +84 898 669 468',
  whatsappNumbers: [
    { display: '+84 905 770 120', digits: '84905770120' },
    { display: '+84 905 875 052', digits: '84905875052' },
    { display: '+84 898 669 468', digits: '84898669468' },
  ],
  email: 'hello@dadexplore.com',
  webhook: ((import.meta.env.VITE_WEBHOOK_URL as string | undefined) || '').trim(),
  apiBase: ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api').replace(/\/+$/, ''),
  usdToVnd: Number(import.meta.env.VITE_USD_TO_VND) || 25000,
  ga4Id: ((import.meta.env.VITE_GA4_ID as string | undefined) || '').trim(),
  metaPixelId: ((import.meta.env.VITE_META_PIXEL_ID as string | undefined) || '').trim(),
  gscVerification: ((import.meta.env.VITE_GSC_VERIFICATION as string | undefined) || '').trim(),
  hours: {
    en: 'Daily, 07:00 - 22:00 (GMT+7)',
    vi: 'Hằng ngày, 07:00 - 22:00 (GMT+7)',
  },
  social: {
    Facebook: 'https://facebook.com/',
    Instagram: 'https://instagram.com/',
    TikTok: 'https://tiktok.com/',
  },
  subscribers: '900+',
  fleet: ['4 seats', '7 seats', '9 seats', '16 seats'],
} as const
