import { createContext, useContext, useState, ReactNode } from 'react'
export type Lang = 'en' | 'vi'
const dict = {
  en: { about: 'About Us', tours: 'Tours', reviews: 'Reviews', contact: 'Contact', customize: 'Customize Trip',
    heroTitle: 'Travel as a Local', heroSub: 'Born and raised in Da Nang, we run private tours and cars (4, 7, 9 or 16 seats) with English-speaking guides, from a single city day to the Da Nang – Hoi An – Hue combo.',
    viewTours: 'View tours', bookWa: 'Book via WhatsApp', chat: 'Chat on WhatsApp', private: 'Private Cars', guides: 'English Guides', prices: 'Transparent Starting Prices',
    viewItin: 'View Itinerary', all: 'All', duration: 'Duration', stops: 'Main stops', send: 'Send via WhatsApp', email: 'Send by email',
    subscribe: 'Subscribe', yourEmail: 'Your email', readFeel: 'Read, Feel, Book', quote: 'Get a quote' },
  vi: { about: 'Về chúng tôi', tours: 'Tour', reviews: 'Đánh giá', contact: 'Liên hệ', customize: 'Thiết kế chuyến đi',
    heroTitle: 'Du lịch như người bản địa', heroSub: 'Lớn lên tại Đà Nẵng, chúng tôi tổ chức tour và xe riêng (4, 7, 9, 16 chỗ) với hướng dẫn viên tiếng Anh, từ một ngày quanh thành phố đến combo Đà Nẵng – Hội An – Huế.',
    viewTours: 'Xem tour', bookWa: 'Đặt qua WhatsApp', chat: 'Nhắn WhatsApp', private: 'Xe riêng', guides: 'HDV tiếng Anh', prices: 'Giá khởi điểm minh bạch',
    viewItin: 'Xem lịch trình', all: 'Tất cả', duration: 'Thời lượng', stops: 'Điểm đến chính', send: 'Gửi qua WhatsApp', email: 'Gửi email',
    subscribe: 'Đăng ký', yourEmail: 'Email của bạn', readFeel: 'Đọc, cảm nhận, đặt tour', quote: 'Nhận báo giá' }
}
type Key = keyof typeof dict.en
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }>(null!)
export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('en')
  return <Ctx.Provider value={{ lang, setLang, t: k => dict[lang][k] }}>{children}</Ctx.Provider>
}
export const useI18n = () => useContext(Ctx)
