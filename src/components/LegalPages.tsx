import { FormEvent, useState } from 'react'
import { SITE } from '../config'
import { getAdAttribution } from '../lib/analytics'
import { createBooking } from '../lib/api'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

interface LegalPageProps {
  onBack: () => void
  settings?: Record<string, string>
}

export type PolicyKind = 'privacy' | 'terms' | 'cancellation' | 'payment' | 'refund' | 'booking'

const POLICY_CONTENT: Record<
  PolicyKind,
  {
    titleEn: string
    titleVi: string
    sectionsEn: { heading: string; body: string }[]
    sectionsVi: { heading: string; body: string }[]
  }
> = {
  privacy: {
    titleEn: 'Privacy Policy',
    titleVi: 'Chính sách bảo mật',
    sectionsEn: [
      {
        heading: '1. Who we are',
        body: `${SITE.name} (“DAD Explore”), founded by ${SITE.founder} in ${SITE.location}, provides private tours, airport transfers, and car services across ${SITE.areaServed.join(', ')}.`,
      },
      {
        heading: '2. Information we collect',
        body: 'We collect only details you voluntarily submit when requesting a tour quote, booking a car, or joining our travel notes: name, email, phone/WhatsApp, country, travel date, flight details (for airport transfers), pickup address, and itinerary notes.',
      },
      {
        heading: '3. Clean links & tracking parameters',
        body: 'We remove click-tracking parameters such as fbclid, aem_*, gclid, and utm_* from canonical links and shared URLs. Optional analytics (Google Analytics / Meta Pixel) load only when real IDs are configured by the owner and with visitor consent.',
      },
      {
        heading: '4. Your rights',
        body: `Request correction, export, or deletion of your inquiry data or newsletter subscription anytime by emailing ${SITE.email}.`,
      },
    ],
    sectionsVi: [
      {
        heading: '1. Đơn vị vận hành',
        body: `${SITE.name} (“DAD Explore”), sáng lập bởi ${SITE.founder} tại Đà Nẵng, Việt Nam, cung cấp tour riêng, đón tiễn sân bay và xe du lịch tại Đà Nẵng, Hội An, Huế và miền Trung Việt Nam.`,
      },
      {
        heading: '2. Thông tin thu thập',
        body: 'Chúng tôi chỉ thu thập thông tin bạn chủ động gửi khi hỏi tour, đặt xe hoặc đăng ký bản tin: họ tên, email, số điện thoại/WhatsApp, quốc gia, ngày đi, thông tin chuyến bay (nếu đón sân bay), điểm đón và ghi chú.',
      },
      {
        heading: '3. Link sạch & theo dõi',
        body: 'Website tự động loại bỏ tham số theo dõi như fbclid, aem_*, gclid, utm_* khỏi thẻ canonical và liên kết chia sẻ. Công cụ thống kê (GA4 / Meta Pixel) chỉ kích hoạt khi có mã thật và có sự đồng ý của khách.',
      },
      {
        heading: '4. Quyền của bạn',
        body: `Liên hệ ${SITE.email} bất kỳ lúc nào để yêu cầu chỉnh sửa, xuất hoặc xóa thông tin đặt dịch vụ hay hủy nhận bản tin.`,
      },
    ],
  },
  terms: {
    titleEn: 'Terms & Conditions',
    titleVi: 'Điều khoản & Điều kiện',
    sectionsEn: [
      {
        heading: '1. Starting prices & Contact quotes',
        body: 'Some services show transparent starting prices (with original & discounted rates when active). Others are marked "Contact" with no preset numeric price. Final confirmed totals are agreed in writing before service begins.',
      },
      {
        heading: '2. Confirmations',
        body: 'A booking inquiry becomes a confirmed reservation once both parties confirm the itinerary, pickup details, vehicle size, and total price.',
      },
      {
        heading: '3. Safety & travel insurance',
        body: 'Guests are advised to carry personal travel insurance covering medical and trip changes. Itineraries may be adjusted during severe weather or official advisories for passenger safety.',
      },
    ],
    sectionsVi: [
      {
        heading: '1. Giá khởi điểm & Báo giá liên hệ',
        body: 'Một số dịch vụ hiển thị giá khởi điểm minh bạch (có thể kèm giá gốc và giá giảm). Các dịch vụ khác hiển thị "Liên hệ" khi phụ thuộc vào cung đường/yêu cầu riêng. Chi phí chốt luôn được xác nhận bằng văn bản trước khi khởi hành.',
      },
      {
        heading: '2. Xác nhận dịch vụ',
        body: 'Yêu cầu đặt dịch vụ chỉ trở thành booking chính thức sau khi hai bên thống nhất lịch trình, điểm đón, loại xe và tổng chi phí.',
      },
      {
        heading: '3. An toàn & bảo hiểm',
        body: 'Du khách nên chủ động trang bị bảo hiểm du lịch cá nhân. Lịch trình có thể được điều chỉnh linh hoạt trong trường hợp thời tiết xấu để đảm bảo an toàn.',
      },
    ],
  },
  cancellation: {
    titleEn: 'Cancellation Policy',
    titleVi: 'Chính sách hủy chuyến',
    sectionsEn: [
      {
        heading: 'Schedule changes & cancellations',
        body: 'Final cancellation windows are confirmed in your written quote before booking. As a general guideline for private cars, please notify us at least 24 hours prior to departure whenever possible. Issued third-party tickets (e.g., Sun World Ba Na Hills) follow the attraction operator’s rules.',
      },
    ],
    sectionsVi: [
      {
        heading: 'Thay đổi & hủy lịch',
        body: 'Thời hạn hủy miễn phí cụ thể sẽ được xác nhận rõ trong báo giá bằng văn bản trước khi chốt. Với xe riêng, vui lòng thông báo trước ít nhất 24 giờ khi có thay đổi. Các vé đã xuất trước (như Sun World Bà Nà Hills) tuân theo quy định của khu du lịch.',
      },
    ],
  },
  payment: {
    titleEn: 'Payment Policy',
    titleVi: 'Chính sách thanh toán',
    sectionsEn: [
      {
        heading: 'Flexible confirmation - pending owner policy details',
        body: 'We do not automatically charge cards through this website. Accepted payment methods (cash, bank transfer, etc.), USD/VND conversion rate, and any required deposit for prepaid tickets or peak-season vehicles are confirmed directly in your written quotation.',
      },
    ],
    sectionsVi: [
      {
        heading: 'Xác nhận linh hoạt theo từng báo giá',
        body: 'Website không tự động trừ thẻ trực tuyến. Phương thức thanh toán (tiền mặt, chuyển khoản...), tỷ giá USD/VND và khoản đặt cọc (nếu cần mua trước vé tham quan hoặc xe mùa cao điểm) sẽ được xác nhận rõ trong báo giá.',
      },
    ],
  },
  refund: {
    titleEn: 'Refund Policy',
    titleVi: 'Chính sách hoàn tiền',
    sectionsEn: [
      {
        heading: 'Refund review',
        body: 'Eligibility for refunds on deposits or prepaid packages depends on the written terms confirmed for your specific booking and whether third-party tickets have already been issued. Reach us on WhatsApp or email so Hoang Ngo’s team can review any disruption fairly.',
      },
    ],
    sectionsVi: [
      {
        heading: 'Xem xét hoàn tiền',
        body: 'Điều kiện hoàn tiền cho khoản đặt cọc hoặc gói trả trước phụ thuộc vào thỏa thuận bằng văn bản của từng booking và tình trạng xuất vé bên thứ ba. Vui lòng liên hệ trực tiếp qua WhatsApp hoặc email để đội ngũ hỗ trợ xử lý công bằng.',
      },
    ],
  },
  booking: {
    titleEn: 'Booking Policy',
    titleVi: 'Chính sách đặt dịch vụ',
    sectionsEn: [
      {
        heading: 'How booking works',
        body: 'Submitting our booking form creates an inquiry reference (and stores it in Cloudflare D1 once connected). Nothing is billed until our team reviews vehicle availability, confirms pickup timing, and sends your final quotation.',
      },
    ],
    sectionsVi: [
      {
        heading: 'Quy trình đặt dịch vụ',
        body: 'Khi gửi biểu mẫu đặt tour, hệ thống tạo mã tham chiếu yêu cầu (và lưu vào Cloudflare D1 khi đã kết nối). Chúng tôi không thu phí trước khi kiểm tra xe trống, thống nhất giờ đón và gửi báo giá chốt.',
      },
    ],
  },
}

export function PolicyPage({ kind, onBack }: { kind: PolicyKind; onBack: () => void }) {
  const { t, lang } = useI18n()
  const doc = POLICY_CONTENT[kind]
  const sections = lang === 'vi' ? doc.sectionsVi : doc.sectionsEn

  return (
    <article className="mx-auto max-w-3xl px-4 py-8 md:py-10">
      <button type="button" onClick={onBack} className="mb-4 text-sm font-semibold text-teal hover:text-teal-dark">
        ← {t('backHome')}
      </button>
      <h1 className="text-4xl font-bold text-teal-dark">{lang === 'vi' ? doc.titleVi : doc.titleEn}</h1>
      <p className="mt-2 text-xs text-ink/60">{t('legalUpdated')}: 2026-12-20</p>
      <div className="mt-5 space-y-5 text-sm leading-relaxed text-ink/90">
        {sections.map(s => (
          <section key={s.heading}>
            <h2 className="text-xl font-bold text-ink">{s.heading}</h2>
            <p className="mt-2 text-justify">{s.body}</p>
          </section>
        ))}
      </div>
    </article>
  )
}

export function ContactPage({ onBack, settings }: LegalPageProps) {
  const { t, lang, currency } = useI18n()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const activeWa = settings?.whatsapp_number || SITE.whatsapp
  const activeWaDisplay = settings?.whatsapp_display || SITE.whatsappDisplay
  const activeEmail = settings?.contact_email || SITE.email
  const activeHours = lang === 'vi' ? settings?.hours_vi || SITE.hours.vi : settings?.hours_en || SITE.hours.en
  const activeSocial = {
    Facebook: settings?.social_facebook || SITE.social.Facebook,
    Instagram: settings?.social_instagram || SITE.social.Instagram,
    TikTok: settings?.social_tiktok || SITE.social.TikTok,
  }
  const activeLocation = lang === 'vi' ? 'Đà Nẵng, Việt Nam' : SITE.location
  const fleetLabel = lang === 'vi' ? '4 chỗ · 7 chỗ · 9 chỗ · 16 chỗ' : SITE.fleet.join(' · ')
  const areaLabel = lang === 'vi' ? 'Đà Nẵng · Hội An · Huế · Miền Trung Việt Nam' : SITE.areaServed.join(' · ')

  const composed =
    lang === 'vi'
      ? [
          'Xin chào DAD Explore,',
          `Họ tên: ${name || '-'}`,
          phone ? `Điện thoại / WhatsApp: ${phone}` : '',
          email ? `Email: ${email}` : '',
          message ? `Nội dung: ${message}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      : [
          'Hi DAD Explore,',
          `Name: ${name || '-'}`,
          phone ? `Phone / WhatsApp: ${phone}` : '',
          email ? `Email: ${email}` : '',
          message ? `Message: ${message}` : '',
        ]
          .filter(Boolean)
          .join('\n')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const idempotencyKey = `cnt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    const res = await createBooking({
      serviceType: 'custom',
      tourName: lang === 'vi' ? 'Liên hệ tư vấn chung' : 'General Contact Inquiry',
      adults: 1,
      children: 0,
      vehicleType: lang === 'vi' ? '4 chỗ' : SITE.fleet[0],
      optionalServices: [],
      customerName: name.trim(),
      customerEmail: email.trim() || undefined,
      customerPhone: phone.trim() || email.trim() || '-',
      notes: message.trim(),
      currency,
      priceMode: 'contact',
      lang,
      attribution: getAdAttribution(),
      idempotencyKey,
    })
    setSubmitting(false)
    if (res.ok && res.data) {
      setStatus(
        lang === 'vi'
          ? `Đã lưu yêu cầu (${res.data.bookingCode}). Chúng tôi sẽ liên hệ sớm!`
          : `Saved inquiry (${res.data.bookingCode}). Our team will reply soon!`
      )
      setName('')
      setPhone('')
      setEmail('')
      setMessage('')
      return
    }
    setStatus(
      lang === 'vi'
        ? 'Máy chủ đặt tour chưa kết nối ở bản xem trước — hãy dùng nút WhatsApp hoặc Email bên cạnh để gửi trực tiếp.'
        : 'API backend is not attached in this static preview — please use the WhatsApp or Email buttons below to reach us directly.'
    )
  }

  const inputCls = 'mt-1 w-full rounded-lg border border-sand bg-white px-3 py-2 text-sm'

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 md:py-10">
      <button type="button" onClick={onBack} className="mb-4 text-sm font-semibold text-teal hover:text-teal-dark">
        ← {t('backHome')}
      </button>

      <h1 className="text-4xl font-bold text-teal-dark">{t('contact')}</h1>
      <p className="mt-3 max-w-2xl text-justify text-ink/80">
        {lang === 'vi'
          ? 'Đội ngũ gia đình DAD Explore tại Đà Nẵng sẵn sàng tư vấn lịch trình và báo giá xe riêng (4-7-9-16 chỗ).'
          : 'Our family-run team in Da Nang replies quickly with honest starting prices and private itinerary advice.'}
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-6 rounded-2xl border border-sand bg-white p-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-ink">{t('directChannels')}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <span className="font-semibold">WhatsApp: </span>
                <a
                  className="text-teal underline"
                  href={wa(lang === 'vi' ? 'Xin chào DAD Explore, tôi có câu hỏi.' : 'Hi DAD Explore, I have a question.', activeWa)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {activeWaDisplay}
                </a>
              </li>
              <li>
                <span className="font-semibold">Email: </span>
                <a className="text-teal underline" href={`mailto:${activeEmail}`}>
                  {activeEmail}
                </a>
              </li>
              <li>
                <span className="font-semibold">{t('locationLabel')}: </span>
                {activeLocation}
              </li>
              <li>
                <span className="font-semibold">{t('hoursLabel')}: </span>
                {activeHours}
              </li>
            </ul>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink/70">{t('fleetLabel')}</h3>
            <p className="mt-1 text-sm text-ink/85">{fleetLabel}</p>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink/70">{t('serviceAreaLabel')}</h3>
            <p className="mt-1 text-sm text-ink/85">{areaLabel}</p>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink/70">{t('socialLabel')}</h3>
            <div className="mt-2 flex flex-wrap gap-3 text-sm font-medium">
              {Object.entries(activeSocial).map(([platform, href]) => (
                <a
                  key={platform}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-sand px-3.5 py-1.5 hover:border-teal hover:text-teal"
                >
                  {platform}
                </a>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-sand bg-sand/60 p-6">
          <h2 className="font-serif text-xl font-bold text-ink">{t('quickMessage')}</h2>
          <div className="mt-4 space-y-4">
            <label className="block text-sm font-medium">
              {t('yourName')}
              <input required className={inputCls} value={name} placeholder={t('namePlaceholder')} onChange={e => setName(e.target.value)} />
            </label>
            <label className="block text-sm font-medium">
              {t('phoneLabel')}
              <input className={inputCls} value={phone} placeholder="+84 ..." onChange={e => setPhone(e.target.value)} />
            </label>
            <label className="block text-sm font-medium">
              {t('contactEmail')}
              <input type="email" className={inputCls} value={email} placeholder={t('emailPlaceholder')} onChange={e => setEmail(e.target.value)} />
            </label>
            <label className="block text-sm font-medium">
              {t('messageLabel')}
              <textarea required rows={4} className={inputCls} value={message} placeholder={t('messagePlaceholder')} onChange={e => setMessage(e.target.value)} />
            </label>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-dark disabled:opacity-60"
            >
              {submitting ? t('sending') : t('sendMessage')}
            </button>
            <a
              href={wa(composed, activeWa)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-amber px-5 py-2.5 text-sm font-bold text-ink hover:brightness-95"
            >
              {t('send')}
            </a>
            <a
              href={`mailto:${activeEmail}?subject=${encodeURIComponent(lang === 'vi' ? 'Liên hệ từ DAD Explore' : 'DAD Explore Inquiry')}&body=${encodeURIComponent(composed)}`}
              className="rounded-full border border-teal bg-white px-5 py-2.5 text-sm font-semibold text-teal hover:bg-teal hover:text-white"
            >
              {t('email')}
            </a>
          </div>
          {status && <p role="status" className="mt-3 text-sm text-teal-dark">{status}</p>}
        </form>
      </div>
    </section>
  )
}
