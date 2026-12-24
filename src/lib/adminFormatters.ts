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

const BOOKING_STATUS_MAP: Record<string, { vi: string; en: string }> = {
  new_inquiry: { vi: 'Yêu cầu mới', en: 'New inquiry' },
  pending: { vi: 'Chờ xử lý', en: 'Pending' },
  quotation_sent: { vi: 'Đã gửi báo giá', en: 'Quotation sent' },
  awaiting_confirmation: { vi: 'Chờ xác nhận', en: 'Awaiting confirmation' },
  confirmed: { vi: 'Đã xác nhận', en: 'Confirmed' },
  in_progress: { vi: 'Đang diễn ra', en: 'In progress' },
  completed: { vi: 'Hoàn thành', en: 'Completed' },
  cancelled: { vi: 'Đã hủy', en: 'Cancelled' },
  rejected: { vi: 'Từ chối', en: 'Rejected' },
}

const QUOTE_STATUS_LABELS: Record<string, { vi: string; en: string }> = {
  draft: { vi: 'nháp', en: 'draft' },
  sent: { vi: 'đã gửi', en: 'sent' },
  accepted: { vi: 'đã đồng ý', en: 'accepted' },
  rejected: { vi: 'từ chối', en: 'rejected' },
}

export function formatBookingStatusLabel(status: string, lang: AdminLang): string {
  const key = (status || '').trim().toLowerCase()
  return BOOKING_STATUS_MAP[key]?.[lang] ?? status
}

export function formatBookingActor(changedBy: string, lang: AdminLang): string {
  const raw = (changedBy || '').trim()
  const lower = raw.toLowerCase()
  if (!raw || lower === 'system') return lang === 'vi' ? 'Hệ thống' : 'System'
  if (lower === 'website' || lower === 'web') return 'Website'
  if (lower === 'customer' || lower === 'guest') return lang === 'vi' ? 'Khách hàng' : 'Customer'
  if (lower === 'admin') return lang === 'vi' ? 'Quản trị viên' : 'Admin'
  return raw
}

/** Localizes system-generated booking timeline notes in both Vietnamese and English. */
export function formatBookingHistoryNote(note: string, lang: AdminLang): string {
  if (!note) return note
  const trimmed = note.trim()

  if (lang === 'vi') {
    if (/^Submitted via website booking (engine|form)\.?$/i.test(trimmed)) {
      return 'Đã gửi qua hệ thống đặt chỗ trên website'
    }
    const viaSite = trimmed.match(/^Submitted via website \((.+)\)\.?$/i)
    if (viaSite) return `Đã gửi qua website (${viaSite[1]})`
    const viaOther = trimmed.match(/^Submitted via (.+)\.?$/i)
    if (viaOther) return `Đã gửi qua ${viaOther[1]}`
    if (/^Manual booking created in Admin\.?$/i.test(trimmed)) {
      return 'Tạo đặt chỗ thủ công trên trang quản trị'
    }
    if (/^Customer accepted quotation online\.?$/i.test(trimmed)) {
      return 'Khách hàng đã đồng ý báo giá trực tuyến.'
    }
    const acceptMsg = trimmed.match(/^Customer accepted quotation:\s*(.+)$/i)
    if (acceptMsg) return `Khách hàng đồng ý báo giá: ${acceptMsg[1]}`
    if (/^Customer declined quotation online\.?$/i.test(trimmed)) {
      return 'Khách hàng từ chối báo giá trực tuyến.'
    }
    const revMsg = trimmed.match(/^Customer requested quotation revision:\s*(.+)$/i)
    if (revMsg) return `Khách hàng yêu cầu điều chỉnh báo giá: ${revMsg[1]}`
    if (/^Customer requested itinerary change\.?$/i.test(trimmed)) {
      return 'Khách hàng yêu cầu chỉnh sửa lịch trình.'
    }
    const changeMsg = trimmed.match(/^Customer requested change:\s*(.+)$/i)
    if (changeMsg) return `Khách hàng yêu cầu chỉnh sửa: ${changeMsg[1]}`
    if (/^Customer requested cancellation online\.?$/i.test(trimmed)) {
      return 'Khách hàng yêu cầu hủy chuyến trực tuyến.'
    }
    const cancelMsg = trimmed.match(/^Customer requested cancellation:\s*(.+)$/i)
    if (cancelMsg) return `Khách hàng yêu cầu hủy chuyến: ${cancelMsg[1]}`
    const quoteCreated = trimmed.match(/^Quotation v(\d+)\s*\(([^)]+)\):\s*(.+)$/i)
    if (quoteCreated) {
      const statusText = QUOTE_STATUS_LABELS[quoteCreated[2].toLowerCase()]?.vi ?? quoteCreated[2]
      return `Báo giá phiên bản #${quoteCreated[1]} (${statusText}): ${quoteCreated[3]}`
    }
    const quoteMarked = trimmed.match(/^Quotation v(\d+)\s+marked\s+([a-z_]+):\s*(.+)$/i)
    if (quoteMarked) {
      const statusText = QUOTE_STATUS_LABELS[quoteMarked[2].toLowerCase()]?.vi ?? quoteMarked[2]
      return `Báo giá phiên bản #${quoteMarked[1]} (${statusText}): ${quoteMarked[3]}`
    }
    return note
  }

  // English view: translate any system Vietnamese notes back to English
  if (/^Đã gửi qua hệ thống đặt chỗ trên website\.?$/i.test(trimmed)) {
    return 'Submitted via website booking engine'
  }
  const viaSiteVi = trimmed.match(/^Đã gửi qua website \((.+)\)\.?$/i)
  if (viaSiteVi) return `Submitted via website (${viaSiteVi[1]})`
  if (/^Tạo đặt chỗ thủ công trên trang quản trị\.?$/i.test(trimmed)) {
    return 'Manual booking created in Admin'
  }
  if (/^Khách hàng đã đồng ý báo giá trực tuyến\.?$/i.test(trimmed)) {
    return 'Customer accepted quotation online.'
  }
  if (/^Khách hàng từ chối báo giá trực tuyến\.?$/i.test(trimmed)) {
    return 'Customer declined quotation online.'
  }
  if (/^Khách hàng yêu cầu chỉnh sửa lịch trình\.?$/i.test(trimmed)) {
    return 'Customer requested itinerary change.'
  }
  if (/^Khách hàng yêu cầu hủy chuyến trực tuyến\.?$/i.test(trimmed)) {
    return 'Customer requested cancellation online.'
  }
  return note
}

const API_ERROR_EXACT: Record<string, { vi: string; en: string }> = {
  'no booking found matching those details.': {
    vi: 'Không tìm thấy đơn đặt chỗ khớp với mã và thông tin liên hệ đã nhập.',
    en: 'No booking found matching those details.',
  },
  'booking code and matching email or phone are required.': {
    vi: 'Vui lòng nhập mã đặt chỗ và email hoặc số điện thoại tương ứng.',
    en: 'Booking code and matching email or phone are required.',
  },
  'too many lookup attempts. please wait 10 minutes.': {
    vi: 'Bạn đã tra cứu quá nhiều lần. Vui lòng thử lại sau 10 phút.',
    en: 'Too many lookup attempts. Please wait 10 minutes.',
  },
  'too many requests. please try again shortly.': {
    vi: 'Quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.',
    en: 'Too many requests. Please try again shortly.',
  },
  'too many requests. please try again later.': {
    vi: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.',
    en: 'Too many requests. Please try again later.',
  },
  'too many requests.': {
    vi: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.',
    en: 'Too many requests.',
  },
  'verification failed.': {
    vi: 'Xác minh thông tin không thành công.',
    en: 'Verification failed.',
  },
  'this booking can no longer be modified online.': {
    vi: 'Đơn đặt chỗ này không còn có thể chỉnh sửa trực tuyến.',
    en: 'This booking can no longer be modified online.',
  },
  'this quotation has already been accepted.': {
    vi: 'Báo giá này đã được chấp nhận trước đó.',
    en: 'This quotation has already been accepted.',
  },
  'no active sent quotation is available for this booking.': {
    vi: 'Hiện chưa có báo giá đang hiệu lực cho đơn đặt chỗ này.',
    en: 'No active sent quotation is available for this booking.',
  },
  'this quotation has expired. please request a revised quote.': {
    vi: 'Báo giá đã hết hạn. Vui lòng yêu cầu báo giá mới.',
    en: 'This quotation has expired. Please request a revised quote.',
  },
  'invalid action.': {
    vi: 'Thao tác không hợp lệ.',
    en: 'Invalid action.',
  },
  'booking not found': {
    vi: 'Không tìm thấy đơn đặt chỗ.',
    en: 'Booking not found.',
  },
  'customer not found': {
    vi: 'Không tìm thấy khách hàng.',
    en: 'Customer not found.',
  },
  'invalid credentials': {
    vi: 'Email hoặc mật khẩu không đúng.',
    en: 'Invalid credentials.',
  },
  unauthorized: {
    vi: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    en: 'Session expired. Please sign in again.',
  },
  forbidden: {
    vi: 'Bạn không có quyền thực hiện thao tác này.',
    en: 'You do not have permission to perform this action.',
  },
  'invalid json': {
    vi: 'Dữ liệu gửi lên không hợp lệ.',
    en: 'Invalid request payload.',
  },
  'missing required fields.': {
    vi: 'Vui lòng điền đầy đủ thông tin bắt buộc.',
    en: 'Missing required fields.',
  },
  'quotedtotalusd must be a finite non-negative number': {
    vi: 'Tổng báo giá (USD) phải là số không âm hợp lệ.',
    en: 'Quoted total (USD) must be a valid non-negative number.',
  },
  'invalid phone number format': {
    vi: 'Số điện thoại không hợp lệ. Vui lòng nhập 7–15 chữ số.',
    en: 'Invalid phone number. Please enter 7–15 digits.',
  },
  'invalid phone number': {
    vi: 'Số điện thoại không hợp lệ. Vui lòng nhập 7–15 chữ số.',
    en: 'Invalid phone number. Please enter 7–15 digits.',
  },
  'invalid phone number.': {
    vi: 'Số điện thoại không hợp lệ. Vui lòng nhập 7–15 chữ số.',
    en: 'Invalid phone number. Please enter 7–15 digits.',
  },
}

/** Translates backend error messages so UI alerts always match the active website language. */
export function formatApiError(rawError: string, lang: AdminLang): string {
  const trimmed = (rawError || '').trim()
  if (!trimmed) return ''

  const transition = trimmed.match(/^Cannot change booking status from ([a-z_]+) to ([a-z_]+)\.?$/i)
  if (transition) {
    const fromLabel = formatBookingStatusLabel(transition[1], lang)
    const toLabel = formatBookingStatusLabel(transition[2], lang)
    return lang === 'vi'
      ? `Không thể chuyển trạng thái đơn từ "${fromLabel}" sang "${toLabel}".`
      : `Cannot change booking status from "${fromLabel}" to "${toLabel}".`
  }

  const invalidStatus = trimmed.match(/^Invalid booking status:\s*(.+)$/i)
  if (invalidStatus) {
    return lang === 'vi'
      ? `Trạng thái đơn không hợp lệ: ${invalidStatus[1]}`
      : `Invalid booking status: ${invalidStatus[1]}`
  }

  const exact = API_ERROR_EXACT[trimmed.toLowerCase()]
  if (exact) return exact[lang]

  return trimmed
}

