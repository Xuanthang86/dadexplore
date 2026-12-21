import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import type { Currency } from './pricing'

export type Lang = 'vi' | 'en'

export interface LanguageMeta {
  code: Lang
  label: string
  shortLabel: string
  defaultCurrency: Currency
  locale: string
  htmlLang: string
}

/**
 * Extensible language registry.
 * Adding a new language later only requires adding an entry here and in `dict`.
 */
export const LANGUAGE_CONFIG: Record<Lang, LanguageMeta> = {
  en: {
    code: 'en',
    label: 'English',
    shortLabel: 'EN',
    defaultCurrency: 'USD',
    locale: 'en-US',
    htmlLang: 'en',
  },
  vi: {
    code: 'vi',
    label: 'Tiếng Việt',
    shortLabel: 'VI',
    defaultCurrency: 'VND',
    locale: 'vi-VN',
    htmlLang: 'vi',
  },
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = Object.values(LANGUAGE_CONFIG)

const LANG_STORAGE_KEY = 'dad_explore_lang'

const dict = {
  vi: {
    skipToContent: 'Chuyển đến nội dung chính',
    about: 'Về chúng tôi',
    tours: 'Tour',
    privateCars: 'Xe riêng',
    destinations: 'Miền Trung',
    gallery: 'Những khoảnh khắc cùng khách mời của chúng tôi',
    galleryNav: 'Khoảnh khắc',
    gallerySubtitle:
      'Những chuyến đi vui vẻ, những kỷ niệm tuyệt vời - bạn có thể là người tiếp theo. Nhấn vào ảnh để phóng to.',
    faq: 'Hỏi đáp',
    reviews: 'Đánh giá',
    guide: 'Cẩm nang',
    track: 'Tra cứu',
    trackBooking: 'Tra cứu đặt chỗ',
    contact: 'Liên hệ',
    customize: 'Thiết kế chuyến đi',
    bookNow: 'Đặt dịch vụ',
    heroEyebrow: 'Đà Nẵng (DAD) - Hội An - Huế - Miền Trung Việt Nam',
    heroTitle: 'Du lịch như người bản địa',
    heroSub:
      'Lớn lên tại Đà Nẵng, đội ngũ gia đình chúng tôi tổ chức tour và xe riêng (4, 7, 9, 16 chỗ) cùng hướng dẫn viên tiếng Anh xuyên suốt Đà Nẵng, Bà Nà Hills, Hội An và Huế.',
    viewTours: 'Khám phá Tour',
    bookWa: 'Đặt qua WhatsApp',
    chat: 'Nhắn WhatsApp',
    private: 'Xe riêng (4-7-9-16 chỗ)',
    guides: 'Hướng dẫn viên bản địa',
    prices: 'Giá khởi điểm minh bạch',
    toursSubtitle:
      'Linh hoạt hiển thị giá cụ thể (hỗ trợ giá gốc và giá giảm khi có ưu đãi) hoặc Liên hệ cho hành trình riêng nhiều ngày.',
    viewItin: 'Xem nhanh',
    fullDetails: 'Chi tiết tour',
    all: 'Tất cả',
    duration: 'Thời lượng',
    stops: 'Điểm đến chính',
    included: 'Bao gồm',
    excluded: 'Không bao gồm',
    pickup: 'Đón & trả khách',
    priceNoteLabel: 'Ghi chú giá',
    customizeThisTour: 'Tùy chỉnh tour này',
    copyLink: 'Sao chép liên kết',
    linkCopied: 'Đã chép liên kết sạch',
    close: 'Đóng',
    send: 'Gửi qua WhatsApp',
    email: 'Gửi thư điện tử',
    subscribe: 'Đăng ký',
    yourEmail: 'Địa chỉ email của bạn',
    newsletterTitle: 'Bản tin du lịch miền Trung',
    newsletterSub: 'Tham gia cùng {count} người đăng ký nhận ghi chú du lịch miền Trung.',
    newsletterDone: 'Đăng ký thành công! Cảm ơn bạn đã theo dõi bản tin.',
    newsletterFallback: 'Máy chủ chưa chạy ở bản xem trước này - vui lòng liên hệ trực tiếp qua email.',
    readFeel: 'Đọc, cảm nhận, đặt tour',
    reviewsIntro:
      'Chia sẻ từ du khách khám phá Đà Nẵng, Bà Nà Hills, Hội An và Huế.',
    noReviews: 'Chưa có đánh giá cho nhóm tour này. Hãy nhắn cho chúng tôi để trải nghiệm đầu tiên.',
    sampleNotice: 'Đang hiển thị đánh giá mẫu - thay bằng đánh giá thật trong mục Quản trị CMS trước khi vận hành chính thức.',
    quote: 'Liên hệ báo giá',
    contactPrice: 'Liên hệ',
    from: 'Từ',
    referencePriceNote: 'Giá tham khảo - xác nhận lại trước khi chốt',
    founderQuote:
      '“Khi bạn đặt tour cùng DAD Explore, bạn đang đồng hành với một người có hai lý do đặc biệt để giữ chuyến đi trọn vẹn - quê hương tôi, và hai đứa con của tôi.”',
    founderAttribution: 'Hoang Ngo, Người sáng lập - Du lịch DAD Explore',
    footerSummary:
      'Tour và xe riêng (4-7-9-16 chỗ) tại Đà Nẵng, Hội An, Huế và miền Trung Việt Nam. Du lịch như người bản địa.',
    privacyPolicy: 'Chính sách bảo mật',
    termsConditions: 'Điều khoản & Điều kiện',
    cancellationPolicy: 'Chính sách hủy chuyến',
    paymentPolicy: 'Chính sách thanh toán',
    refundPolicy: 'Chính sách hoàn tiền',
    bookingPolicy: 'Chính sách đặt dịch vụ',
    backHome: 'Về trang chủ',
    fleetLabel: 'Đội xe riêng',
    serviceAreaLabel: 'Khu vực phục vụ',
    hoursLabel: 'Giờ hỗ trợ',
    locationLabel: 'Địa điểm',
    phoneLabel: 'Điện thoại / WhatsApp',
    socialLabel: 'Mạng xã hội',
    directChannels: 'Kênh liên hệ trực tiếp',
    quickMessage: 'Gửi tin nhắn nhanh',
    messageLabel: 'Nội dung',
    messagePlaceholder: 'Cho chúng tôi biết lịch trình, ngày đi hoặc câu hỏi của bạn...',
    sendMessage: 'Gửi tin nhắn',
    sending: 'Đang gửi...',
    legalUpdated: 'Cập nhật lần cuối',
    noWebhookHint: 'Nhấn "Gửi qua WhatsApp" hoặc "Gửi thư điện tử" bên dưới - nội dung lịch trình đã được soạn sẵn.',
    webhookSent: 'Đã nhận yêu cầu! Chúng tôi sẽ phản hồi trong vòng 24 giờ.',
    webhookError: 'Không kết nối được máy chủ đặt tour. Vui lòng gửi qua WhatsApp hoặc thư điện tử bên dưới.',
    yourName: 'Họ tên của bạn',
    namePlaceholder: 'VD: Nguyễn Minh Anh',
    contactEmail: 'Thư điện tử (không bắt buộc)',
    emailPlaceholder: 'ban@example.com',
    adminPortal: 'Quản trị CMS',
    searchToursPlaceholder: 'Tìm tour, điểm đến...',
    savedLabel: 'Yêu thích',
  },
  en: {
    skipToContent: 'Skip to main content',
    about: 'About Us',
    tours: 'Tours',
    privateCars: 'Private Cars',
    destinations: 'Regions',
    gallery: 'Moments with Our Guests',
    galleryNav: 'Moments',
    gallerySubtitle:
      'Happy trips, wonderful memories - you could be next. Click any photo to enlarge.',
    faq: 'FAQ',
    reviews: 'Reviews',
    guide: 'Guide',
    track: 'Track',
    trackBooking: 'Track Booking',
    contact: 'Contact',
    customize: 'Customize Trip',
    bookNow: 'Book Now',
    heroEyebrow: 'Da Nang (DAD) - Hoi An - Hue - Central Vietnam',
    heroTitle: 'Travel as a Local',
    heroSub:
      'Born and raised in Da Nang, our family-run team arranges private tours and cars (4, 7, 9, or 16 seats) with English-speaking local guides across Da Nang, Ba Na Hills, Hoi An, and Hue.',
    viewTours: 'Explore Tours',
    bookWa: 'Book via WhatsApp',
    chat: 'Chat on WhatsApp',
    private: 'Private Cars (4-7-9-16 seats)',
    guides: 'English-Speaking Guides',
    prices: 'Transparent Starting Prices',
    toursSubtitle:
      'Flexible pricing: clear starting prices (with original & discounted rates when active) or Contact for tailored multi-day routes.',
    viewItin: 'Quick View',
    fullDetails: 'Full Itinerary',
    all: 'All',
    duration: 'Duration',
    stops: 'Main stops',
    included: 'Included',
    excluded: 'Not included',
    pickup: 'Pickup & drop-off',
    priceNoteLabel: 'Pricing note',
    customizeThisTour: 'Customize this tour',
    copyLink: 'Copy share link',
    linkCopied: 'Clean link copied',
    close: 'Close',
    send: 'Send via WhatsApp',
    email: 'Send by email',
    subscribe: 'Subscribe',
    yourEmail: 'Your email',
    newsletterTitle: 'Travel notes from Central Vietnam',
    newsletterSub: 'Join {count} subscribers who get our Central Vietnam travel notes.',
    newsletterDone: 'Subscribed! Thanks for joining our travel notes.',
    newsletterFallback: 'API unavailable here - please contact us directly by email.',
    readFeel: 'Read, Feel, Book',
    reviewsIntro:
      'Guest impressions across Da Nang, Ba Na Hills, Hoi An, and Hue.',
    noReviews: 'No reviews for this category yet. Message us and be the first to travel with us.',
    sampleNotice: 'Placeholder sample reviews shown - replace in Admin CMS with verified guest reviews before launch.',
    quote: 'Contact for price',
    contactPrice: 'Contact',
    from: 'From',
    referencePriceNote: 'Reference rate - confirmed before booking',
    founderQuote:
      '“When you book with DAD Explore, you’re booking with someone who has two very good reasons to make sure your trip is perfect - my city, and my children.”',
    founderAttribution: 'Hoang Ngo, Founder - DAD Explore Travel and Tours',
    footerSummary:
      'Private tours and cars (4-7-9-16 seats) in Da Nang, Hoi An, Hue and Central Vietnam. Travel as a Local.',
    privacyPolicy: 'Privacy Policy',
    termsConditions: 'Terms & Conditions',
    cancellationPolicy: 'Cancellation Policy',
    paymentPolicy: 'Payment Policy',
    refundPolicy: 'Refund Policy',
    bookingPolicy: 'Booking Policy',
    backHome: 'Back to Home',
    fleetLabel: 'Private Fleet',
    serviceAreaLabel: 'Service Areas',
    hoursLabel: 'Support Hours',
    locationLabel: 'Location',
    phoneLabel: 'Phone / WhatsApp',
    socialLabel: 'Social Media',
    directChannels: 'Direct Channels',
    quickMessage: 'Send a quick message',
    messageLabel: 'Message',
    messagePlaceholder: 'Tell us your travel dates, route, or questions...',
    sendMessage: 'Send message',
    sending: 'Sending...',
    legalUpdated: 'Last updated',
    noWebhookHint: 'Click "Send via WhatsApp" or "Send by email" below - your formatted itinerary is ready.',
    webhookSent: 'Request received! We will reply within 24 hours.',
    webhookError: 'Could not reach the booking endpoint. Please send via WhatsApp or email below.',
    yourName: 'Your name',
    namePlaceholder: 'e.g. Alex Morgan',
    contactEmail: 'Your email (optional)',
    emailPlaceholder: 'you@example.com',
    adminPortal: 'Admin CMS',
    searchToursPlaceholder: 'Search tours or stops...',
    savedLabel: 'Saved',
  },
}

type Key = keyof typeof dict.vi

interface I18nCtx {
  lang: Lang
  setLang: (l: Lang) => void
  currency: Currency
  setCurrency: (c: Currency) => void
  locale: string
  t: (k: Key) => string
}

const Ctx = createContext<I18nCtx>(null!)

function readInitialLang(): Lang {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY) as Lang | null
    if (saved && saved in LANGUAGE_CONFIG) return saved
  } catch {
    // ignore storage errors
  }
  return 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => readInitialLang())
  const [currency, setCurrency] = useState<Currency>(() => LANGUAGE_CONFIG[readInitialLang()].defaultCurrency)

  const setLang = (next: Lang) => {
    const meta = LANGUAGE_CONFIG[next] ?? LANGUAGE_CONFIG.en
    setLangState(meta.code)
    // Automatically switch currency to match the selected language
    setCurrency(meta.defaultCurrency)
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, meta.code)
    } catch {
      // ignore storage errors
    }
  }

  useEffect(() => {
    document.documentElement.lang = LANGUAGE_CONFIG[lang].htmlLang
  }, [lang])

  return (
    <Ctx.Provider
      value={{
        lang,
        setLang,
        currency,
        setCurrency,
        locale: LANGUAGE_CONFIG[lang].locale,
        t: k => dict[lang]?.[k] ?? dict.en[k],
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export const useI18n = () => useContext(Ctx)
