// Update with your real production domain, WhatsApp number, email, and social links before deploying.
const rawSiteUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim() || 'https://dadexplore.com'

export const SITE = {
  name: 'DAD Explore Travel and Tours',
  shortName: 'DAD Explore',
  tagline: 'Travel as a Local',
  url: rawSiteUrl.replace(/\/+$/, ''),
  founder: 'Hoang Ngo',
  location: 'Da Nang, Vietnam',
  areaServed: ['Da Nang', 'Hoi An', 'Hue', 'Central Vietnam'],
  whatsapp: '84900000000', // International format without '+'
  whatsappDisplay: '+84 900 000 000',
  email: 'hello@dadexplore.com',
  webhook: ((import.meta.env.VITE_WEBHOOK_URL as string | undefined) || '').trim(),
  hours: {
    en: 'Daily, 07:00 – 22:00 (GMT+7)',
    vi: 'Hằng ngày, 07:00 – 22:00 (GMT+7)',
  },
  social: {
    Facebook: 'https://facebook.com/',
    Instagram: 'https://instagram.com/',
    TikTok: 'https://tiktok.com/',
  },
  subscribers: '900+',
  fleet: ['4 seats', '7 seats', '9 seats', '16 seats'],
} as const
