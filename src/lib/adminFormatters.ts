import type { Tour } from '../data/tours'
import type { AdminLang } from './adminI18n'

const STATIC_PAGE_LABELS: Record<string, { vi: string; en: string }> = {
  '/': { vi: 'Trang chủ', en: 'Home' },
  '/tours': { vi: 'Danh sách tour', en: 'Tours' },
  '/cars': { vi: 'Thuê xe riêng', en: 'Private Cars' },
  '/private-cars': { vi: 'Thuê xe riêng', en: 'Private Cars' },
  '/airport-transfer': { vi: 'Đưa đón sân bay', en: 'Airport Transfer' },
  '/booking': { vi: 'Đặt dịch vụ', en: 'Booking' },
  '/track-booking': { vi: 'Tra cứu đơn đặt chỗ', en: 'Track Booking' },
  '/reviews': { vi: 'Đánh giá khách hàng', en: 'Reviews' },
  '/reviews/photos': { vi: 'Ảnh đánh giá & báo chí', en: 'Photo Reviews & Press' },
  '/gallery': { vi: 'Thư viện ảnh', en: 'Gallery' },
  '/destinations': { vi: 'Điểm đến', en: 'Destinations' },
  '/blog': { vi: 'Cẩm nang du lịch', en: 'Travel Guide' },
  '/about': { vi: 'Giới thiệu', en: 'About Us' },
  '/contact': { vi: 'Liên hệ', en: 'Contact' },
  '/faq': { vi: 'Hỏi đáp', en: 'FAQ' },
  '/privacy': { vi: 'Chính sách bảo mật', en: 'Privacy Policy' },
  '/terms': { vi: 'Điều khoản dịch vụ', en: 'Terms & Conditions' },
}

const SLUG_WORDS_MAP: Record<string, { vi: string; en: string }> = {
  'da-nang-city-tour': { vi: 'Tour nội thành Đà Nẵng', en: 'Da Nang City Tour' },
  'ba-na-hills': { vi: 'Tour Bà Nà Hills', en: 'Ba Na Hills Tour' },
  'bana-hills': { vi: 'Tour Bà Nà Hills', en: 'Ba Na Hills Tour' },
  'my-son-sanctuary': { vi: 'Thánh địa Mỹ Sơn', en: 'My Son Sanctuary' },
  'my-son': { vi: 'Thánh địa Mỹ Sơn', en: 'My Son Sanctuary' },
  'hoi-an-ancient-town': { vi: 'Phố cổ Hội An', en: 'Hoi An Ancient Town' },
  'da-nang-hue-hai-van-pass': { vi: 'Đà Nẵng - Huế qua đèo Hải Vân', en: 'Da Nang - Hue via Hai Van Pass' },
  'customized-central-vietnam-itinerary': { vi: 'Lịch trình miền Trung riêng', en: 'Customized Central Vietnam Itinerary' },
}

function titleFromSlug(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, ch => ch.toUpperCase())
}

/** Converts raw paths like "/tours/da-nang-city-tour" into readable page titles. */
export function formatAnalyticsPageLabel(
  rawPath: string,
  lang: AdminLang,
  tours: Tour[] = []
): string {
  const clean = (rawPath || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/'
  const direct = STATIC_PAGE_LABELS[clean.toLowerCase()]
  if (direct) return direct[lang]

  if (clean.startsWith('/tours/')) {
    const slug = clean.slice('/tours/'.length)
    const matched = tours.find(t => t.slug === slug || t.id === slug)
    if (matched) return lang === 'vi' ? matched.nameVi : matched.name
    const mapped = SLUG_WORDS_MAP[slug.toLowerCase()]
    if (mapped) return mapped[lang]
    return titleFromSlug(slug)
  }

  if (clean.startsWith('/destinations/')) {
    const slug = clean.slice('/destinations/'.length)
    return `${lang === 'vi' ? 'Điểm đến' : 'Destination'}: ${titleFromSlug(slug)}`
  }

  if (clean.startsWith('/blog/')) {
    const slug = clean.slice('/blog/'.length)
    return `${lang === 'vi' ? 'Bài viết' : 'Blog'}: ${titleFromSlug(slug)}`
  }

  return clean
}

/** Maps referrer domains and attribution keys to clean social/channel brand names. */
export function formatTrafficSourceLabel(rawSource: string, lang: AdminLang): string {
  const s = (rawSource || '').trim().toLowerCase()
  if (!s || s === 'direct') {
    return lang === 'vi' ? 'Trực tiếp' : 'Direct'
  }
  if (s === 'direct / organic' || s === 'direct/organic') {
    return lang === 'vi' ? 'Trực tiếp / Tự nhiên' : 'Direct / Organic'
  }
  if (s === 'referral') {
    return lang === 'vi' ? 'Giới thiệu' : 'Referral'
  }
  if (s.includes('facebook') || s === 'fb' || s.endsWith('fb.com') || s.includes('fb.me')) {
    return 'Facebook'
  }
  if (s.includes('messenger')) return 'Messenger'
  if (s.includes('zalo')) return 'Zalo'
  if (s.includes('instagram')) return 'Instagram'
  if (s.includes('tiktok')) return 'TikTok'
  if (s.includes('youtube') || s.includes('youtu.be')) return 'YouTube'
  if (s.includes('whatsapp') || s.includes('wa.me')) return 'WhatsApp'
  if (s.includes('threads')) return 'Threads'
  if (s.includes('linkedin') || s.includes('lnkd.in')) return 'LinkedIn'
  if (s.includes('pinterest') || s.includes('pin.it')) return 'Pinterest'
  if (s.includes('tripadvisor')) return 'Tripadvisor'
  if (s.includes('twitter') || s === 'x' || s === 'x.com' || s.endsWith('t.co')) return 'X'
  if (s.includes('telegram') || s.includes('t.me')) return 'Telegram'
  if (s.includes('google')) return 'Google'
  if (s.includes('bing')) return 'Bing'
  if (s.includes('yahoo')) return 'Yahoo'
  if (s.includes('duckduckgo')) return 'DuckDuckGo'
  if (s.includes('coccoc')) return 'Cốc Cốc'
  if (s.includes('naver')) return 'Naver'
  if (s.includes('kakao')) return 'KakaoTalk'

  // Strip common prefixes like www. / m. / l. / lm. / mobile. for unknown hostnames
  const stripped = s.replace(/^(https?:\/\/)?(www|m|l|lm|mobile)\./, '').split('/')[0]
  return stripped || rawSource
}

/** Formats staff attribution keys like "Unassigned" cleanly. */
export function formatStaffNameLabel(rawStaff: string, lang: AdminLang): string {
  const s = (rawStaff || '').trim()
  if (!s || s.toLowerCase() === 'unassigned') {
    return lang === 'vi' ? 'Chưa phân công' : 'Unassigned'
  }
  return s
}

const COUNTRY_NAMES: Record<string, { vi: string; en: string }> = {
  VN: { vi: 'Việt Nam', en: 'Vietnam' },
  US: { vi: 'Hoa Kỳ', en: 'United States' },
  NL: { vi: 'Hà Lan', en: 'Netherlands' },
  CA: { vi: 'Canada', en: 'Canada' },
  KR: { vi: 'Hàn Quốc', en: 'South Korea' },
  GB: { vi: 'Vương quốc Anh', en: 'United Kingdom' },
  UK: { vi: 'Vương quốc Anh', en: 'United Kingdom' },
  FR: { vi: 'Pháp', en: 'France' },
  BR: { vi: 'Brazil', en: 'Brazil' },
  AU: { vi: 'Úc', en: 'Australia' },
  SG: { vi: 'Singapore', en: 'Singapore' },
  MY: { vi: 'Malaysia', en: 'Malaysia' },
  TH: { vi: 'Thái Lan', en: 'Thailand' },
  JP: { vi: 'Nhật Bản', en: 'Japan' },
  DE: { vi: 'Đức', en: 'Germany' },
  TW: { vi: 'Đài Loan', en: 'Taiwan' },
  HK: { vi: 'Hồng Kông', en: 'Hong Kong' },
  CN: { vi: 'Trung Quốc', en: 'China' },
  IN: { vi: 'Ấn Độ', en: 'India' },
  ID: { vi: 'Indonesia', en: 'Indonesia' },
  PH: { vi: 'Philippines', en: 'Philippines' },
  NZ: { vi: 'New Zealand', en: 'New Zealand' },
  IT: { vi: 'Ý', en: 'Italy' },
  ES: { vi: 'Tây Ban Nha', en: 'Spain' },
  RU: { vi: 'Nga', en: 'Russia' },
  PL: { vi: 'Ba Lan', en: 'Poland' },
  SE: { vi: 'Thụy Điển', en: 'Sweden' },
  CH: { vi: 'Thụy Sĩ', en: 'Switzerland' },
}

export function formatCountryLabel(code: string, lang: AdminLang): string {
  const key = (code || '').trim().toUpperCase()
  if (!key || key === 'UNKNOWN') {
    return lang === 'vi' ? 'Chưa xác định' : 'Unknown'
  }
  const found = COUNTRY_NAMES[key]
  return found ? `${found[lang]} (${key})` : key
}
